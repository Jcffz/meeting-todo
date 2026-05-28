import * as FileSystem from 'expo-file-system';
import { getApiKeys } from './storage';

const WHISPER_URL = 'https://api.openai.com/v1/audio/transcriptions';

export async function transcribeAudio(audioUri: string): Promise<string> {
  const { whisperKey } = await getApiKeys();

  if (!whisperKey) {
    throw new Error('请先在设置页配置 Whisper API Key');
  }

  const formData = new FormData();
  formData.append('file', {
    uri: audioUri,
    type: 'audio/m4a',
    name: 'recording.m4a',
  } as any);
  formData.append('model', 'whisper-1');
  formData.append('language', 'zh');

  const response = await fetch(WHISPER_URL, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${whisperKey}`,
    },
    body: formData,
  });

  if (!response.ok) {
    const err = await response.text();
    throw new Error(`Whisper API 错误: ${err}`);
  }

  const data = await response.json();
  return data.text;
}
