import AsyncStorage from '@react-native-async-storage/async-storage';
import { Todo, Meeting } from '../types';

const TODOS_KEY = '@meeting_todo/todos';
const MEETINGS_KEY = '@meeting_todo/meetings';
const KEYS_KEY = '@meeting_todo/api_keys';

export interface ApiKeys {
  xfAppId: string;
  xfApiKey: string;
  xfApiSecret: string;
  xfLfasrSecret: string; // 语音转写(LFASR) 专用 SecretKey，与语音听写的 APISecret 不同
  deepseekKey: string;
}

export async function loadTodos(): Promise<Todo[]> {
  const raw = await AsyncStorage.getItem(TODOS_KEY);
  return raw ? JSON.parse(raw) : [];
}

export async function saveTodos(todos: Todo[]): Promise<void> {
  await AsyncStorage.setItem(TODOS_KEY, JSON.stringify(todos));
}

export async function loadMeetings(): Promise<Meeting[]> {
  const raw = await AsyncStorage.getItem(MEETINGS_KEY);
  return raw ? JSON.parse(raw) : [];
}

export async function saveMeetings(meetings: Meeting[]): Promise<void> {
  await AsyncStorage.setItem(MEETINGS_KEY, JSON.stringify(meetings));
}

export async function getApiKeys(): Promise<ApiKeys> {
  const raw = await AsyncStorage.getItem(KEYS_KEY);
  return raw
    ? JSON.parse(raw)
    : { xfAppId: '', xfApiKey: '', xfApiSecret: '', xfLfasrSecret: '', deepseekKey: '' };
}

export async function saveApiKeys(keys: ApiKeys): Promise<void> {
  await AsyncStorage.setItem(KEYS_KEY, JSON.stringify(keys));
}
