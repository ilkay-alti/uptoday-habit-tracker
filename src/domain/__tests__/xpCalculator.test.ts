import { describe, expect, it } from 'vitest';
import type { Habit, HabitLog } from '@/data/types';
import {
  calculateLogRewards,
  evaluateUnlockedBadges,
  getLevelProgress,
  SHOP_ITEMS,
  xpRequiredForLevel,
} from '../xpCalculator';

describe('xpCalculator', () => {
  it('follows the exact level XP curve 100 * level^1.35', () => {
    expect(xpRequiredForLevel(1)).toBe(100);
    expect(xpRequiredForLevel(2)).toBe(Math.round(100 * Math.pow(2, 1.35)));
    expect(getLevelProgress(0).level).toBe(1);
    expect(getLevelProgress(120).level).toBe(2);
    expect(getLevelProgress(120).xpInLevel).toBe(20);
  });

  it('awards complete/partial XP, 7-day milestones, daily sweep, and level-up coins', () => {
    const res = calculateLogRewards({
      previousStatus: null,
      nextStatus: 'DONE',
      previousXp: 90,
      currentStreakAfter: 7,
      allActiveCompletedToday: true,
      dailySweepAlreadyAwarded: false,
    });
    expect(res.xpDelta).toBe(65); // 15 + 50
    expect(res.hitMilestone7).toBe(true);
    expect(res.hitDailySweep).toBe(true);
    expect(res.leveledUp).toBe(true);
    expect(res.coinsDelta).toBe(105); // 35 + 20 + 50

    // Partial progress must NOT award XP or coins until fully DONE
    const partialRes = calculateLogRewards({
      previousStatus: null,
      nextStatus: 'PARTIAL',
      previousXp: 0,
      currentStreakAfter: 0,
      allActiveCompletedToday: false,
      dailySweepAlreadyAwarded: false,
    });
    expect(partialRes.xpDelta).toBe(0);
    expect(partialRes.coinsDelta).toBe(0);

    // Completing after PARTIAL still awards full completeXp (15)
    const afterPartial = calculateLogRewards({
      previousStatus: 'PARTIAL',
      nextStatus: 'DONE',
      previousXp: 0,
      currentStreakAfter: 1,
      allActiveCompletedToday: false,
      dailySweepAlreadyAwarded: false,
    });
    expect(afterPartial.xpDelta).toBe(15);
  });

  it('contains exact Vault shop catalog prices and unlocks geometric badges', () => {
    const freeze = SHOP_ITEMS.find((i) => i.id === 'streak_freeze');
    const dot = SHOP_ITEMS.find((i) => i.id === 'shape_dot');
    const amber = SHOP_ITEMS.find((i) => i.id === 'theme_phosphor_amber');
    expect(freeze?.cost).toBe(60);
    expect(dot?.cost).toBe(120);
    expect(amber?.cost).toBe(180);

    const h: Habit = {
      id: 'h1',
      title: 'Deep Coding',
      description: null,
      iconKind: 'ICON',
      iconValue: 'terminal',
      color: '#2EE59D',
      type: 'BUILD',
      quitSubmode: null,
      trackingMode: 'DURATION',
      targetValue: 60,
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
      createdAt: '2026-12-01T00:00:00.000Z',
    };

    const logs: HabitLog[] = Array.from({ length: 10 }, (_, idx) => ({
      id: `l-${idx}`,
      habitId: 'h1',
      date: `2026-12-${String(17 + idx).padStart(2, '0')}`,
      value: 60,
      status: 'DONE',
      missReason: null,
      note: null,
      updatedAt: '2026-12-26T00:00:00.000Z',
    }));

    const unlocked = evaluateUnlockedBadges({
      habits: [h],
      logs,
      alreadyUnlocked: [],
      todayKey: '2026-12-26',
    });
    expect(unlocked).toContain('FIRST_CHAIN');
    expect(unlocked).toContain('7_DAY_CHAIN');
    expect(unlocked).toContain('10H_DEEP_FOCUS');
    expect(unlocked).toContain('PERFECT_WEEK');
  });
});
