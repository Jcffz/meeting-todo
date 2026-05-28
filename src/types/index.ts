export interface ExtractedTodo {
  title: string;
  description?: string;
  priority: 'high' | 'medium' | 'low';
}

export interface Meeting {
  id: string;
  title: string;
  audioUri: string;
  transcription: string;
  summary: string;
  extractedTodos: ExtractedTodo[];
  duration: number;
  createdAt: string;
}

export interface Todo {
  id: string;
  title: string;
  description?: string;
  completed: boolean;
  priority: 'high' | 'medium' | 'low';
  source?: string;
  dueDate?: string;
  createdAt: string;
}

export type FilterTab = 'all' | 'active' | 'completed';
