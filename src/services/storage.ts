import AsyncStorage from '@react-native-async-storage/async-storage';
import { Todo, Meeting } from '../types';

const TODOS_KEY = '@meeting_todo/todos';
const MEETINGS_KEY = '@meeting_todo/meetings';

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

export async function getApiKeys(): Promise<{ whisperKey: string; deepseekKey: string }> {
  const raw = await AsyncStorage.getItem('@meeting_todo/api_keys');
  return raw ? JSON.parse(raw) : { whisperKey: '', deepseekKey: '' };
}

export async function saveApiKeys(keys: { whisperKey: string; deepseekKey: string }): Promise<void> {
  await AsyncStorage.setItem('@meeting_todo/api_keys', JSON.stringify(keys));
}
