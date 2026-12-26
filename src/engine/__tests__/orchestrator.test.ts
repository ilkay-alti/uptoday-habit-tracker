import { describe, expect, it } from 'vitest';
import {
  planDailyChestClaim,
  planHabitActivityTransition,
  planShopPurchase,
  planStreakRescue,
} from '../orchestrator';

describe('domain transition orchestrator', () => {
  it('computes habit level-up, global level-up, Phoenix Comeback bonus, and badge unlocks on activity', () => {
    const result = planHabitActivityTransition({
      durationMinutes: 45,
      source: 'task',
      todayKey: '2026-12-25',
      eventLocalHour: 2,
      eventLocalMinute: 30,
      completedTasksToday: 3, // 1.25x combo
      sessionXpMultiplier: 1,
      rngRoll: 0.05, // Critical Focus 2x!
      habit: {
        habitXp: 80,
        habitLevel: 1,
        targetDaysPerWeek: 7,
      },
      profile: {
        totalXp: 90,
        globalLevel: 1,
        coins: 20,
        lastActiveDate: '2026-12-20', // 5-day gap => Phoenix Comeback!
      },
      habitCompletedDatesBefore: [],
      habitShieldedDates: [],
      statsSnapshot: {
        alreadyUnlockedIds: new Set(),
        maxOtherHabitStreak: 0,
        totalMinutesBefore: 0,
        totalCompletedTasksBefore: 0,
        maxCompletedTasksInSingleDayBefore: 0,
        consecutivePerfectTargetDays: 1,
        totalCheckInsBefore: 0,
        maxOtherHabitLevel: 1,
        totalCriticalHitsBefore: 0,
      },
    });

    // Base XP (10 + 90) * 1.25 * 2 = 250 + Phoenix bonus 75 = 325 total XP delta
    expect(result.wasCritical).toBe(true);
    expect(result.phoenixComebackTriggered).toBe(true);
    expect(result.xpEarned).toBe(250);
    expect(result.totalXpAwarded).toBe(325);
    expect(result.totalCoinsAwarded).toBe(14 + 30); // 14 base + 30 comeback bonus
    expect(result.habitLevelUp).toBe(true);
    expect(result.newHabitLevel).toBeGreaterThan(1);
    expect(result.globalLevelUp).toBe(true);
    expect(result.newCurrentStreak).toBe(1);
    expect(result.newlyUnlockedBadges.map((b) => b.badgeId)).toEqual(
      expect.arrayContaining(['first_spark', 'first_task', 'night_owl', 'phoenix_comeback'])
    );
  });

  it('validates shop purchases, deducts coins, and sets 7-day expiry on extra slot pass', () => {
    const nowIso = '2026-12-25T10:00:00.000Z';

    const poor = planShopPurchase({
      itemId: 'cyberpunk_neon',
      currentCoins: 100,
      ownedKeys: new Set(),
      nowIso,
    });
    expect(poor.ok).toBe(false);
    expect(poor.reason).toBe('insufficient_coins');

    const alreadyOwned = planShopPurchase({
      itemId: 'cyberpunk_neon',
      currentCoins: 500,
      ownedKeys: new Set(['palette:cyberpunk_neon']),
      nowIso,
    });
    expect(alreadyOwned.ok).toBe(false);
    expect(alreadyOwned.reason).toBe('already_owned');

    const pass = planShopPurchase({
      itemId: 'extra_habit_slot_7d',
      currentCoins: 300,
      ownedKeys: new Set(),
      nowIso,
    });
    expect(pass.ok).toBe(true);
    expect(pass.remainingCoins).toBe(50);
    expect(pass.expiresAt).toBe('2027-01-01T10:00:00.000Z');

    const freeze = planShopPurchase({
      itemId: 'streak_freeze_shield',
      currentCoins: 200,
      ownedKeys: new Set(),
      nowIso,
    });
    expect(freeze.ok).toBe(true);
    expect(freeze.remainingCoins).toBe(80);
    expect(freeze.streakFreezeDelta).toBe(1);
  });

  it('enforces Daily Chest 100% completion and once-per-day claim with optional 2x video boost', () => {
    const blockedIncomplete = planDailyChestClaim({
      todayKey: '2026-12-25',
      lastDailyChestDate: null,
      allDailyTargetsMet: false,
      doubleViaAd: false,
      rngRoll: 0.5,
    });
    expect(blockedIncomplete.ok).toBe(false);

    const claimed = planDailyChestClaim({
      todayKey: '2026-12-25',
      lastDailyChestDate: null,
      allDailyTargetsMet: true,
      doubleViaAd: true,
      rngRoll: 0.5, // base 50 => doubled 100
    });
    expect(claimed.ok).toBe(true);
    expect(claimed.baseCoins).toBe(50);
    expect(claimed.finalCoins).toBe(100);

    const duplicate = planDailyChestClaim({
      todayKey: '2026-12-25',
      lastDailyChestDate: '2026-12-25',
      allDailyTargetsMet: true,
      doubleViaAd: false,
      rngRoll: 0.5,
    });
    expect(duplicate.ok).toBe(false);
  });

  it('plans Streak Rescue via coins, freeze shield, or rewarded video', () => {
    const coinFail = planStreakRescue({
      method: 'rescue_coins',
      currentCoins: 50,
      streakFreezes: 0,
      completedDateKeys: ['2026-12-22', '2026-12-23'],
      shieldedDateKeys: [],
      targetDaysPerWeek: 7,
      todayKey: '2026-12-25',
    });
    expect(coinFail.ok).toBe(false);
    expect(coinFail.reason).toBe('insufficient_coins');

    const adRescue = planStreakRescue({
      method: 'rescue_ad',
      currentCoins: 0,
      streakFreezes: 0,
      completedDateKeys: ['2026-12-22', '2026-12-23'],
      shieldedDateKeys: [],
      targetDaysPerWeek: 7,
      todayKey: '2026-12-25',
    });
    expect(adRescue.ok).toBe(true);
    expect(adRescue.shieldDateKey).toBe('2026-12-24');
    expect(adRescue.restoredStreak).toBe(3);
  });
});
