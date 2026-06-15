import { transcribeShort } from './lfasr';

/**
 * 短语音听写：用于「按住说话 → 转 Todo」。
 *
 * 历史上这里走讯飞 IAT（单次 HTTP，要原始 PCM）。但 Android 上 expo-av
 * 录不出真正的 WAV/PCM（DEFAULT 实际是 MPEG-4/AAC），IAT 无法使用。
 * 现统一改走 LFASR（接受 m4a），不开讲话人分离，返回整段文本。
 */
export async function transcribeAudio(
  audioUri: string,
  durationSec: number,
): Promise<string> {
  return transcribeShort(audioUri, durationSec);
}
