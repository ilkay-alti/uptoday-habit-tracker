import { describe, expect, it } from 'vitest';
import type { Habit, HabitLog } from '@/data/types';
import { addDaysKey } from '../dateUtils';
import {
  computeConsistencyReport,
  computeCrossHabitCorrelations,
  computeFrictionBreakdown,
} from '../correlationEngine';

function habit(id: string, title: string): Habit {
  return {
    id,
    title,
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
    streakGoal: null,
    autoFreeze: false,
    quietReminderWhenDone: true,
    archived: false,
    sortOrder: 0,
    createdAt: '2026-11-01T00:00:00.000Z',
  };
}

describe('correlationEngine', () => {
  it('computes varied weekly bar heights, friction breakdown, and positive correlations', () => {
    const today = '2026-12-26';
    const hA = habit('a', 'Sleep 7h+');
    const hB = habit('b', 'Deep Coding');

    const logs: HabitLog[] = [];
    for (let i = 0; i < 35; i += 1) {
      const dk = addDaysKey(today, -i);
      const aDone = i % 3 !== 0; // miss every 3rd day
      const bDone = aDone; // perfectly correlated!
      logs.push({
        id: `a-${i}`,
        habitId: 'a',
        date: dk,
        value: aDone ? 45 : 0,
        status: aDone ? 'DONE' : 'MISSED',
        missReason: aDone ? null : 'SCHEDULE_SHIFT',
        note: null,
        updatedAt: today,
      });
      logs.push({
        id: `b-${i}`,
        habitId: 'b',
        date: dk,
        value: bDone && i >= 7 && i < 14 ? 0 : bDone ? 45 : 0,
        status: bDone && i >= 7 && i < 14 ? 'MISSED' : bDone ? 'DONE' : 'MISSED',
        missReason: bDone && i >= 7 && i < 14 ? 'TIRED' : bDone ? null : 'TIRED',
        note: null,
        updatedAt: today,
      });
    }

    const report = computeConsistencyReport([hA, hB], logs, 30, today);
    expect(report.weeklyBars).toHaveLength(5);
    const distinctHeights = new Set(report.weeklyBars.map((b) => b.percent));
    expect(distinctHeights.size).toBeGreaterThanOrEqual(2);

    const friction = computeFrictionBreakdown([hA, hB], logs, 30, today);
    expect(friction.totalTagged).toBeGreaterThan(0);
    expect(friction.reasons[0]?.reason).toBe('TIRED');
    expect(friction.topSuggestion).not.toBeNull();

    const corrs = computeCrossHabitCorrelations([hA, hB], logs, 30, today);
    expect(corrs.length).toBeGreaterThanOrEqual(1);
    expect(corrs[0]?.deltaPercent).toBeGreaterThan(40);
  });
});
