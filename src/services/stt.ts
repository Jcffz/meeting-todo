import * as FileSystem from 'expo-file-system';
import CryptoJS from 'crypto-js';
import { getApiKeys } from './storage';

const XFYUN_IAT_URL = 'https://api.xfyun.cn/v1/service/v1/iat';

function base64ToBytes(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function extractPcmFromWav(wavBytes: Uint8Array): Uint8Array {
  const view = new DataView(wavBytes.buffer);

  // Find "data" chunk in WAV file
  let offset = 12; // skip RIFF header + WAVE ID
  while (offset < wavBytes.length - 8) {
    const chunkId = String.fromCharCode(
      wavBytes[offset],
      wavBytes[offset + 1],
      wavBytes[offset + 2],
      wavBytes[offset + 3],
    );
    const chunkSize = view.getUint32(offset + 4, true);
    if (chunkId === 'data') {
      return wavBytes.slice(offset + 8, offset + 8 + chunkSize);
    }
    offset += 8 + chunkSize;
  }

  throw new Error('无效的 WAV 文件：未找到 data chunk');
}

/**
 * 短语音听写：用于「按住说话 → 转 Todo」。
 * 走讯飞 IAT 单次接口，适合 60 秒内的短音频。
 */
export async function transcribeAudio(audioUri: string): Promise<string> {
  const { xfAppId, xfApiKey, xfApiSecret } = await getApiKeys();

  if (!xfAppId || !xfApiKey || !xfApiSecret) {
    throw new Error('请先在设置页配置讯飞语音识别凭证（AppID、APIKey、APISecret）');
  }

  // Read WAV file and extract raw PCM
  const wavBase64 = await FileSystem.readAsStringAsync(audioUri, {
    encoding: FileSystem.EncodingType.Base64,
  });
  const wavBytes = base64ToBytes(wavBase64);
  const pcmBytes = extractPcmFromWav(wavBytes);

  // Build X-Param
  const param = {
    engine_type: 'sms16k',
    aue: 'raw',
    language: 'zh_cn',
    accent: 'mandarin',
    punctuation: '1',
  };
  const paramBase64 = CryptoJS.enc.Base64.stringify(
    CryptoJS.enc.Utf8.parse(JSON.stringify(param)),
  );

  // Build X-CheckSum: HMAC-SHA256(apiKey + curTime + paramBase64, apiSecret) → Base64
  const curTime = Math.floor(Date.now() / 1000).toString();
  const signRaw = xfApiKey + curTime + paramBase64;
  const signature = CryptoJS.HmacSHA256(signRaw, xfApiSecret);
  const checkSum = CryptoJS.enc.Base64.stringify(signature);

  const response = await fetch(XFYUN_IAT_URL, {
    method: 'POST',
    headers: {
      'X-Appid': xfAppId,
      'X-CurTime': curTime,
      'X-Param': paramBase64,
      'X-CheckSum': checkSum,
      'Content-Type': 'application/octet-stream',
    },
    body: pcmBytes,
  });

  if (!response.ok) {
    const err = await response.text();
    throw new Error(`讯飞语音识别错误: ${err}`);
  }

  const data = await response.json();
  if (data.code !== 0) {
    throw new Error(`讯飞语音识别错误 (${data.code}): ${data.message || '未知错误'}`);
  }

  return data.data?.result?.text || data.data?.result || '';
}
