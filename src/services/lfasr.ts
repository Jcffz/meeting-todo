import * as FileSystem from 'expo-file-system';
import CryptoJS from 'crypto-js';
import { getApiKeys } from './storage';
import { TranscriptSegment } from '../types';

/**
 * 讯飞 LFASR 长语音转写（v2）—— 用于会议长录音的整体转写 + 讲话人区分。
 *
 * 与短语音 IAT 不同，LFASR 是「异步上传 → 轮询取结果」流程：
 *   1. upload：上传整段音频，开启 roleType=1（角色分离）
 *   2. getResult：轮询，直到转写完成，返回带讲话人(rl)与时间(bg/ed)的分句
 *
 * 鉴权：signa = Base64(HmacSHA1(MD5(appId + ts), secretKey))
 *
 * ⚠️ 此模块按讯飞 LFASR v2 文档结构实现，但尚未用真实凭证联调，
 *    上线前需用讯飞控制台开通「语音转写」服务并验证返回字段。
 */

const LFASR_HOST = 'https://raasr.xfyun.cn/v2/api';

/** 脱敏展示密钥：露出长度与首尾各 3 位，中间打码，便于核对而不泄露全量 */
function mask(s: string): string {
  if (!s) return '(空)';
  if (s.length <= 6) return `len=${s.length}`;
  return `len=${s.length} ${s.slice(0, 3)}…${s.slice(-3)}`;
}

function buildAuth(appId: string, secretKey: string) {
  const ts = Math.floor(Date.now() / 1000).toString();
  const md5 = CryptoJS.MD5(appId + ts).toString(); // 32 位小写
  const signa = CryptoJS.enc.Base64.stringify(
    CryptoJS.HmacSHA1(md5, secretKey),
  );
  return { ts, signa };
}

function qs(params: Record<string, string | number>): string {
  return Object.entries(params)
    .map(([k, v]) => `${k}=${encodeURIComponent(String(v))}`)
    .join('&');
}

/** 上传音频，返回 orderId。roleType=1 开启讲话人分离，=0 关闭。 */
async function upload(
  appId: string,
  secretKey: string,
  audioUri: string,
  durationSec: number,
  roleType: 0 | 1 = 1,
): Promise<string> {
  const info = await FileSystem.getInfoAsync(audioUri);
  if (!info.exists) throw new Error('录音文件不存在');
  const fileSize = (info as any).size ?? 0;
  const fileName = audioUri.split('/').pop() || 'audio.m4a';

  const { ts, signa } = buildAuth(appId, secretKey);
  const params = {
    appId,
    signa,
    ts,
    fileSize,
    fileName,
    duration: Math.max(1, Math.round(durationSec)),
    roleType, // 1=开启角色分离（讲话人区分）；0=短语音不分离
  };

  const audioBase64 = await FileSystem.readAsStringAsync(audioUri, {
    encoding: FileSystem.EncodingType.Base64,
  });
  const body = Uint8Array.from(atob(audioBase64), (c) => c.charCodeAt(0));

  const res = await fetch(`${LFASR_HOST}/upload?${qs(params)}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/octet-stream' },
    body,
  });
  const json = await res.json();
  if (json.code !== '000000') {
    // 把实际用到的凭证摘要带出来，便于排查（只露头尾，不泄全量）
    const dbg = `appId=${appId} secret=${mask(secretKey)}`;
    throw new Error(`LFASR 上传失败 (${json.code}): ${json.descInfo || ''}｜${dbg}`);
  }
  return json.content.orderId;
}

/** 轮询取结果，返回结构化分句 */
async function getResult(
  appId: string,
  secretKey: string,
  orderId: string,
): Promise<TranscriptSegment[]> {
  for (let attempt = 0; attempt < 60; attempt++) {
    const { ts, signa } = buildAuth(appId, secretKey);
    const res = await fetch(
      `${LFASR_HOST}/getResult?${qs({ appId, signa, ts, orderId })}`,
    );
    const json = await res.json();
    if (json.code !== '000000') {
      throw new Error(`LFASR 取结果失败 (${json.code}): ${json.descInfo || ''}`);
    }

    const status = json.content.orderInfo.status;
    // 4 = 转写完成；-1 = 失败
    if (status === 4) {
      return parseOrderResult(json.content.orderResult);
    }
    if (status === -1) {
      // 多为空录音/静音/时长过短导致。带上讯飞返回的失败原因便于区分。
      const reason = json.content.orderInfo.failType ?? '';
      throw new Error(
        `LFASR 转写失败（可能是没录到声音或录音太短，请按住按钮说一句完整的话再松手）${
          reason ? `［failType=${reason}］` : ''
        }`,
      );
    }
    // 处理中，等待后重试
    await new Promise((r) => setTimeout(r, 3000));
  }
  throw new Error('LFASR 转写超时，请稍后在会议详情重试');
}

/** 解析 orderResult JSON 为 {讲话人, 起止时间, 文本} 列表 */
function parseOrderResult(orderResultStr: string): TranscriptSegment[] {
  const segments: TranscriptSegment[] = [];
  if (!orderResultStr) return segments;

  const parsed = JSON.parse(orderResultStr);
  const lattice: any[] = parsed.lattice || [];

  for (const item of lattice) {
    const best = JSON.parse(item.json_1best);
    const st = best.st;
    const role = st.rl || '0';
    const startMs = parseInt(st.bg, 10) || 0;
    const endMs = parseInt(st.ed, 10) || 0;

    // ws[].cw[].w 拼成整句
    let text = '';
    for (const ws of st.rt?.[0]?.ws || []) {
      for (const cw of ws.cw || []) {
        text += cw.w;
      }
    }
    if (!text.trim()) continue;

    segments.push({
      speaker: `说话人${role}`,
      startMs,
      endMs,
      text: text.trim(),
    });
  }
  return mergeSameSpeaker(segments);
}

/** 合并相邻同讲话人片段，减少碎片 */
function mergeSameSpeaker(segs: TranscriptSegment[]): TranscriptSegment[] {
  const out: TranscriptSegment[] = [];
  for (const seg of segs) {
    const last = out[out.length - 1];
    if (last && last.speaker === seg.speaker) {
      last.text += seg.text;
      last.endMs = seg.endMs;
    } else {
      out.push({ ...seg });
    }
  }
  return out;
}

/** 会议长录音整体转写入口（开启讲话人区分） */
export async function transcribeMeeting(
  audioUri: string,
  durationSec: number,
): Promise<TranscriptSegment[]> {
  const { xfAppId, xfLfasrSecret, xfApiSecret } = await getApiKeys();
  // 优先用语音转写专用 SecretKey；老用户没填则回退到 APISecret
  const secret = xfLfasrSecret || xfApiSecret;
  if (!xfAppId || !secret) {
    throw new Error('请先在设置页配置讯飞凭证（会议转写需 AppID 与 语音转写 SecretKey）');
  }
  const orderId = await upload(xfAppId, secret, audioUri, durationSec, 1);
  return getResult(xfAppId, secret, orderId);
}

/**
 * 短语音转写入口（不分讲话人）——「按住说话 → 转 Todo」用。
 * Android 上 expo-av 录不出 IAT 要的原始 PCM，所以短语音同样走 LFASR，
 * 接受 m4a，把分句拼成整段纯文本返回。
 */
export async function transcribeShort(
  audioUri: string,
  durationSec: number,
): Promise<string> {
  const { xfAppId, xfLfasrSecret, xfApiSecret } = await getApiKeys();
  const secret = xfLfasrSecret || xfApiSecret;
  if (!xfAppId || !secret) {
    throw new Error('请先在设置页配置讯飞凭证（AppID 与 语音转写 SecretKey）');
  }
  const orderId = await upload(xfAppId, secret, audioUri, durationSec, 0);
  const segments = await getResult(xfAppId, secret, orderId);
  return segments.map((s) => s.text).join('').trim();
}
