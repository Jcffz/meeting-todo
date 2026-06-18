import { create } from 'zustand';
import { Todo, FilterTab } from '../types';
import { loadTodos, saveTodos } from '../services/storage';

interface TodoStore {
  todos: Todo[];
  filter: FilterTab;
  initialized: boolean;
  load: () => Promise<void>;
  add: (todo: Omit<Todo, 'id' | 'createdAt'>) => Promise<void>;
  addMany: (todos: Omit<Todo, 'id' | 'createdAt'>[]) => Promise<void>;
  update: (id: string, patch: Partial<Omit<Todo, 'id' | 'createdAt'>>) => Promise<void>;
  toggle: (id: string) => Promise<void>;
  remove: (id: string) => Promise<void>;
  setFilter: (filter: FilterTab) => void;
}

let idCounter = Date.now();
const genId = () => `todo_${++idCounter}`;

export const useTodoStore = create<TodoStore>((set, get) => ({
  todos: [],
  filter: 'active',
  initialized: false,

  load: async () => {
    const todos = await loadTodos();
    set({ todos, initialized: true });
  },

  add: async (input) => {
    const todo: Todo = {
      ...input,
      id: genId(),
      createdAt: new Date().toISOString(),
    };
    const todos = [todo, ...get().todos];
    set({ todos });
    await saveTodos(todos);
  },

  addMany: async (inputs) => {
    const newTodos: Todo[] = inputs.map((input) => ({
      ...input,
      id: genId(),
      createdAt: new Date().toISOString(),
    }));
    const todos = [...newTodos, ...get().todos];
    set({ todos });
    await saveTodos(todos);
  },

  update: async (id, patch) => {
    const todos = get().todos.map((t) =>
      t.id === id ? { ...t, ...patch } : t,
    );
    set({ todos });
    await saveTodos(todos);
  },

  toggle: async (id) => {
    const todos = get().todos.map((t) =>
      t.id === id ? { ...t, completed: !t.completed } : t,
    );
    set({ todos });
    await saveTodos(todos);
  },

  remove: async (id) => {
    const todos = get().todos.filter((t) => t.id !== id);
    set({ todos });
    await saveTodos(todos);
  },

  setFilter: (filter) => set({ filter }),
}));
