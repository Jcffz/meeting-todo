import { create } from 'zustand';

export interface RecordingState {
  /** 是否正在录音（全局） */
  isRecording: boolean;
  /** 当前已录制秒数 */
  elapsed: number;
  /** 录音开始时刻 (Date.now)，用于恢复时计算 */
  startedAt: number | null;

  // actions
  _start: (opts?: { resumeDur?: number }) => void;
  _tick: (elapsed: number) => void;
  _stop: () => void;
}

export const useRecordingStore = create<RecordingState>((set) => ({
  isRecording: false,
  elapsed: 0,
  startedAt: null,

  _start: (opts) =>
    set({
      isRecording: true,
      elapsed: opts?.resumeDur ?? 0,
      startedAt: Date.now(),
    }),

  _tick: (elapsed) => set({ elapsed }),

  _stop: () =>
    set({
      isRecording: false,
      elapsed: 0,
      startedAt: null,
    }),
}));
