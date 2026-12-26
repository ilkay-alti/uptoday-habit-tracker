import { create } from 'zustand';

export type FocusMode = 'pomodoro' | 'stopwatch';
export type TimerStatus = 'idle' | 'running' | 'paused';

export interface StartSessionInput {
  sessionId: string;
  habitId: string;
  taskId: string | null;
  mode: FocusMode;
  targetMinutes: number | null;
  xpMultiplier: number;
  startedAtMs?: number;
}

interface TimerState {
  sessionId: string | null;
  habitId: string | null;
  taskId: string | null;
  mode: FocusMode;
  targetMinutes: number | null;
  xpMultiplier: number;
  status: TimerStatus;
  startedAtMs: number | null;
  pausedAtMs: number | null;
  accumulatedPauseMs: number;
  startSession: (input: StartSessionInput) => void;
  pauseSession: (nowMs?: number) => void;
  resumeSession: (nowMs?: number) => void;
  getElapsedSeconds: (nowMs?: number) => number;
  resetSession: () => void;
}

const initialTimerState = {
  sessionId: null,
  habitId: null,
  taskId: null,
  mode: 'pomodoro' as FocusMode,
  targetMinutes: 25,
  xpMultiplier: 1,
  status: 'idle' as TimerStatus,
  startedAtMs: null,
  pausedAtMs: null,
  accumulatedPauseMs: 0,
};

export const useTimerStore = create<TimerState>((set, get) => ({
  ...initialTimerState,
  startSession: (input) =>
    set({
      sessionId: input.sessionId,
      habitId: input.habitId,
      taskId: input.taskId,
      mode: input.mode,
      targetMinutes: input.targetMinutes,
      xpMultiplier: input.xpMultiplier,
      status: 'running',
      startedAtMs: input.startedAtMs ?? Date.now(),
      pausedAtMs: null,
      accumulatedPauseMs: 0,
    }),
  pauseSession: (nowMs = Date.now()) => {
    const state = get();
    if (state.status !== 'running') {
      return;
    }
    set({
      status: 'paused',
      pausedAtMs: nowMs,
    });
  },
  resumeSession: (nowMs = Date.now()) => {
    const state = get();
    if (state.status !== 'paused' || state.pausedAtMs === null) {
      return;
    }
    const pauseDelta = Math.max(0, nowMs - state.pausedAtMs);
    set({
      status: 'running',
      pausedAtMs: null,
      accumulatedPauseMs: state.accumulatedPauseMs + pauseDelta,
    });
  },
  getElapsedSeconds: (nowMs = Date.now()) => {
    const state = get();
    if (state.startedAtMs === null) {
      return 0;
    }
    const effectiveEndMs =
      state.status === 'paused' && state.pausedAtMs !== null ? state.pausedAtMs : nowMs;
    const elapsedMs = Math.max(0, effectiveEndMs - state.startedAtMs - state.accumulatedPauseMs);
    return Math.floor(elapsedMs / 1000);
  },
  resetSession: () => set({ ...initialTimerState }),
}));
