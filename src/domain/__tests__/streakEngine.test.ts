import { describe, expect, it } from 'vitest';
import type { Habit, HabitLog } from '@/data/types';
import {
  calculateHabitTelemetry,
  computeLedCellState,
  evaluateLogStatus,
  isScheduledDay,
} from '../streakEngine';

function makeHabit(overrides: Partial<Habit> = {}): Habit {
  return {
    id: 'h1',
    title: 'Deep Coding',
    description: null,
    iconKind: 'ICON',
    iconValue: 'terminal',
    color: '#2EE59D',
    type: 'BUILD',
    quitSubmode: null,
    trackingMode: 'DURATION',
    targetValue: 45,
    unit: 'min',
    decimalPrecision: 1,
    quickStep: 5,
    presets: [],
    minViableGoal: 15,
    graceLimit: null,
    timerStyle: 'POMODORO',
    autoLogTimer: true,
    keepScreenAwake: true,
    moneySavedPerDay: null,
    triggerNote: null,
    scheduleType: 'DAILY',
    scheduleConfig: {},
    streakGoal: 21,
    autoFreeze: false,
    quietReminderWhenDone: true,
    archived: false,
    sortOrder: 0,
    createdAt: '2026-12-01T00:00:00.000Z',
    ...overrides,
  };
}

function makeLog(date: string, value: number, status: HabitLog['status'], missReason: HabitLog['missReason'] = null): HabitLog {
  return {
    id: `l-${date}`,
    habitId: 'h1',
    date,
    value,
    status,
    missReason,
    note: null,
    updatedAt: '2026-12-26T00:00:00.000Z',
  };
}

describe('streakEngine', () => {
  it('handles EVERY_X_DAYS schedules without breaking streaks on rest days', () => {
    const h = makeHabit({
      scheduleType: 'EVERY_X_DAYS',
      scheduleConfig: { intervalDays: 2, anchorDate: '2026-12-20' },
    });
    expect(isScheduledDay(h, '2026-12-20')).toBe(true);
    expect(isScheduledDay(h, '2026-12-21')).toBe(false);
    expect(isScheduledDay(h, '2026-12-22')).toBe(true);

    const logs = [
      makeLog('2026-12-20', 45, 'DONE'),
      makeLog('2026-12-22', 45, 'DONE'),
      makeLog('2026-12-24', 45, 'DONE'),
      makeLog('2026-12-26', 45, 'DONE'),
    ];
    const tel = calculateHabitTelemetry(h, logs, '2026-12-26');
    expect(tel.currentStreak).toBe(4);
    expect(tel.bestStreak).toBe(4);
  });

  it('bridges streaks cleanly over FROZEN days and respects partial credit flag', () => {
    const h = makeHabit();
    const logs = [
      makeLog('2026-12-22', 45, 'DONE'),
      makeLog('2026-12-23', 0, 'FROZEN'),
      makeLog('2026-12-24', 20, 'PARTIAL'),
      makeLog('2026-12-25', 45, 'DONE'),
      makeLog('2026-12-26', 45, 'DONE'),
    ];
    const strict = calculateHabitTelemetry(h, logs, '2026-12-26', {
      partialCountsForStreak: false,
    });
    expect(strict.currentStreak).toBe(2);
    expect(strict.frozenCount).toBe(1);

    const forgiving = calculateHabitTelemetry(h, logs, '2026-12-26', {
      partialCountsForStreak: true,
    });
    expect(forgiving.currentStreak).toBe(4);
  });

  it('evaluates QUIT ABSTAIN and MAX_LIMIT + Grace zone accurately', () => {
    const abstain = makeHabit({ type: 'QUIT', quitSubmode: 'ABSTAIN', trackingMode: 'BINARY', targetValue: 0 });
    expect(evaluateLogStatus(abstain, 0)).toBe('DONE');
    expect(evaluateLogStatus(abstain, 1)).toBe('MISSED');

    const limit = makeHabit({
      type: 'QUIT',
      quitSubmode: 'MAX_LIMIT',
      trackingMode: 'COUNT',
      targetValue: 2,
      graceLimit: 1,
    });
    expect(evaluateLogStatus(limit, 2)).toBe('DONE');
    expect(evaluateLogStatus(limit, 3)).toBe('GRACE');
    expect(evaluateLogStatus(limit, 4)).toBe('MISSED');
  });

  it('computes 4-level LED cell intensities, FROZEN outline, and MISSED_REASON dot', () => {
    const h = makeHabit({ targetValue: 100, minViableGoal: 50 });
    expect(computeLedCellState(h, null)).toEqual({ level: 0, kind: 'EMPTY', opacity: 0 });
    expect(computeLedCellState(h, makeLog('2026-12-20', 25, 'PARTIAL')).opacity).toBe(0.3);
    expect(computeLedCellState(h, makeLog('2026-12-21', 50, 'PARTIAL')).opacity).toBe(0.65);
    expect(computeLedCellState(h, makeLog('2026-12-22', 100, 'DONE')).opacity).toBe(1);
    expect(computeLedCellState(h, makeLog('2026-12-23', 0, 'FROZEN')).kind).toBe('FROZEN');
    expect(
      computeLedCellState(h, makeLog('2026-12-24', 0, 'MISSED', 'TIRED')).kind
    ).toBe('MISSED_REASON');
  });
});
