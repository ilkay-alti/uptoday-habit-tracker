import { describe, expect, it } from 'vitest';
import type { Habit } from '@/data/types';
import { formatHabitSubtitle, formatPresetLabel, formatTimerClock } from '../formatters';

function baseHabit(overrides: Partial<Habit>): Habit {
  return {
    id: 'h',
    title: 'Test',
    description: null,
    iconKind: 'ICON',
    iconValue: 'terminal',
    color: '#2EE59D',
    type: 'BUILD',
    quitSubmode: null,
    trackingMode: 'BINARY',
    targetValue: 1,
    unit: null,
    decimalPrecision: 1,
    quickStep: 1,
    presets: [],
    minViableGoal: null,
    graceLimit: null,
    timerStyle: 'COUNTDOWN',
    autoLogTimer: true,
    keepScreenAwake: true,
    moneySavedPerDay: null,
    triggerNote: null,
    scheduleType: 'DAILY',
    scheduleConfig: {},
    streakGoal: null,
    autoFreeze: false,
    quietReminderWhenDone: true,
    archived: false,
    sortOrder: 0,
    createdAt: '2026-12-01',
    ...overrides,
  };
}

describe('habit card formatters', () => {
  it('formats timer clock cleanly for MM:SS and HH:MM:SS', () => {
    expect(formatTimerClock(753)).toBe('12:33');
    expect(formatTimerClock(0)).toBe('00:00');
    expect(formatTimerClock(3665)).toBe('01:01:05');
  });

  it('formats quick preset chips with precision and unit suffix', () => {
    expect(formatPresetLabel(0.25, 'L', 0.25)).toBe('+0.25L');
    expect(formatPresetLabel(0.5, 'L', 0.1)).toBe('+0.5L');
    expect(formatPresetLabel(15, 'min', 1)).toBe('+15m');
  });

  it('formats subtitles for all 4 tracking modes and QUIT MAX_LIMIT', () => {
    const labels = { left: 'left', clean: 'clean', daySuffix: 'D' };
    expect(
      formatHabitSubtitle(
        baseHabit({ trackingMode: 'DURATION', targetValue: 45, unit: 'min' }),
        undefined,
        12,
        labels
      )
    ).toBe('45 MIN · 12D');

    expect(
      formatHabitSubtitle(
        baseHabit({
          trackingMode: 'MEASURE',
          targetValue: 2.5,
          unit: 'L',
          decimalPrecision: 0.25,
        }),
        { id: 'l', habitId: 'h', date: '2026-12-26', value: 1.75, status: 'PARTIAL', missReason: null, note: null, updatedAt: '' },
        6,
        labels
      )
    ).toBe('1.75 / 2.50 L · 6D');

    expect(
      formatHabitSubtitle(
        baseHabit({
          type: 'QUIT',
          quitSubmode: 'MAX_LIMIT',
          trackingMode: 'DURATION',
          targetValue: 30,
          unit: 'min',
        }),
        { id: 'l', habitId: 'h', date: '2026-12-26', value: 12, status: 'DONE', missReason: null, note: null, updatedAt: '' },
        14,
        labels
      )
    ).toBe('18/30m left · 14D clean');
  });
});
