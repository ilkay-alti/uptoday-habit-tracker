export type PomodoroPhase = 'work' | 'break';

export const DEFAULT_WORK_MINUTES = 25;
export const DEFAULT_BREAK_MINUTES = 5;

export function getNextPomodoroPhase(current: PomodoroPhase): PomodoroPhase {
  return current === 'work' ? 'break' : 'work';
}

export function getPhaseTargetSeconds(
  mode: 'pomodoro' | 'stopwatch',
  phase: PomodoroPhase,
  workMinutes: number,
  breakMinutes: number
): number | null {
  if (mode === 'stopwatch') {
    return null;
  }
  const minutes = phase === 'work' ? workMinutes : breakMinutes;
  return Math.max(1, Math.floor(minutes)) * 60;
}

export function isPhaseComplete(
  elapsedSeconds: number,
  targetSeconds: number | null
): boolean {
  if (targetSeconds === null) {
    return false;
  }
  return elapsedSeconds >= targetSeconds;
}
