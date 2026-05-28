import { create } from 'zustand';
import { Meeting, ExtractedTodo } from '../types';
import { loadMeetings, saveMeetings } from '../services/storage';

interface MeetingStore {
  meetings: Meeting[];
  initialized: boolean;
  load: () => Promise<void>;
  add: (meeting: Omit<Meeting, 'id' | 'createdAt'>) => Promise<Meeting>;
  updateTodos: (meetingId: string, todos: ExtractedTodo[]) => Promise<void>;
  remove: (id: string) => Promise<void>;
}

let idCounter = Date.now();
const genId = () => `meeting_${++idCounter}`;

export const useMeetingStore = create<MeetingStore>((set, get) => ({
  meetings: [],
  initialized: false,

  load: async () => {
    const meetings = await loadMeetings();
    set({ meetings, initialized: true });
  },

  add: async (input) => {
    const meeting: Meeting = {
      ...input,
      id: genId(),
      createdAt: new Date().toISOString(),
    };
    const meetings = [meeting, ...get().meetings];
    set({ meetings });
    await saveMeetings(meetings);
    return meeting;
  },

  updateTodos: async (meetingId, todos) => {
    const meetings = get().meetings.map((m) =>
      m.id === meetingId ? { ...m, extractedTodos: todos } : m,
    );
    set({ meetings });
    await saveMeetings(meetings);
  },

  remove: async (id) => {
    const meetings = get().meetings.filter((m) => m.id !== id);
    set({ meetings });
    await saveMeetings(meetings);
  },
}));
