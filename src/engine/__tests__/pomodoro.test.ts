import { describe, expect, it } from 'vitest';
import {
  DEFAULT_BREAK_MINUTES,
  DEFAULT_WORK_MINUTES,
  getNextPomodoroPhase,
  getPhaseTargetSeconds,
  isPhaseComplete,
} from '../pomodoro';

describe('pomodoro phase engine', () => {
  it('defaults to 25/5 work/break and transitions cleanly between phases', () => {
    expect(DEFAULT_WORK_MINUTES).toBe(25);
    expect(DEFAULT_BREAK_MINUTES).toBe(5);

    expect(getNextPomodoroPhase('work')).toBe('break');
    expect(getNextPomodoroPhase('break')).toBe('work');

    expect(getPhaseTargetSeconds('pomodoro', 'work', 25, 5)).toBe(1500);
    expect(getPhaseTargetSeconds('pomodoro', 'break', 25, 10)).toBe(600);
    expect(getPhaseTargetSeconds('stopwatch', 'work', 25, 5)).toBeNull();

    expect(isPhaseComplete(1499, 1500)).toBe(false);
    expect(isPhaseComplete(1500, 1500)).toBe(true);
    expect(isPhaseComplete(900, null)).toBe(false);
  });
});
