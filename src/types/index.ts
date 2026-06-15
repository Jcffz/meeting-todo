export interface ExtractedTodo {
  title: string;
  description?: string;
  priority: 'high' | 'medium' | 'low';
}

// 会议转写片段：含讲话人与时间区分
export interface TranscriptSegment {
  speaker: string; // 讲话人标识，如「说话人1」
  startMs: number; // 相对录音开始的毫秒
  endMs: number;
  text: string;
}

export interface Meeting {
  id: string;
  title: string;
  audioUri: string;
  transcription: string; // 整段纯文本（兼容旧数据）
  segments: TranscriptSegment[]; // 带讲话人/时间的结构化转写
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
  source?: string; // 'voice' | 'meeting' | undefined(手动)
  dueDate?: string;
  createdAt: string;
}

export type FilterTab = 'all' | 'active' | 'completed';
