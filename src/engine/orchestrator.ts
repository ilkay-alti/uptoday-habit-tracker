import { SHOP_ITEMS, type ShopItemEntry } from '@/catalog/shopItems';
import type { HabitRankName } from '@/theme/tokens';
import { evaluateBadgeUnlocks, type NewlyUnlockedBadge } from './badges';
import {
  calculateLevelProgress,
  calculateReward,
  PHOENIX_COMEBACK_BONUS_COINS,
  PHOENIX_COMEBACK_BONUS_XP,
  rollDailyChestCoins,
  STREAK_RESCUE_COIN_COST,
} from './gamification';
import {
  evaluateHabitStreak,
  isEligibleForPhoenixComeback,
  isEligibleForStreakRescue,
} from './streaks';

export interface HabitActivityTransitionInput {
  durationMinutes: number;
  source: 'manual' | 'timer' | 'task';
  todayKey: string;
  eventLocalHour: number;
  eventLocalMinute: number;
  completedTasksToday: number;
  sessionXpMultiplier?: number;
  rngRoll?: number;
  habit: {
    habitXp: number;
    habitLevel: number;
    targetDaysPerWeek: number;
  };
  profile: {
    totalXp: number;
    globalLevel: number;
    coins: number;
    lastActiveDate: string | null;
  };
  habitCompletedDatesBefore: readonly string[];
  habitShieldedDates: readonly string[];
  statsSnapshot: {
    alreadyUnlockedIds: ReadonlySet<string>;
    maxOtherHabitStreak: number;
    totalMinutesBefore: number;
    totalCompletedTasksBefore: number;
    maxCompletedTasksInSingleDayBefore: number;
    consecutivePerfectTargetDays: number;
    totalCheckInsBefore: number;
    maxOtherHabitLevel: number;
    totalCriticalHitsBefore: number;
  };
}

export interface HabitActivityTransitionResult {
  xpEarned: number;
  coinsEarned: number;
  wasCritical: boolean;
  comboMultiplier: number;
  phoenixComebackTriggered: boolean;
  totalXpAwarded: number;
  totalCoinsAwarded: number;
  newHabitXp: number;
  newHabitLevel: number;
  newHabitRank: HabitRankName;
  habitLevelUp: boolean;
  newGlobalXp: number;
  newGlobalLevel: number;
  globalLevelUp: boolean;
  newCoins: number;
  newCurrentStreak: number;
  newLongestStreak: number;
  newlyUnlockedBadges: NewlyUnlockedBadge[];
}

export function planHabitActivityTransition(
  input: HabitActivityTransitionInput
): HabitActivityTransitionResult {
  const reward = calculateReward({
    durationMinutes: input.durationMinutes,
    source: input.source,
    completedTasksToday: input.completedTasksToday,
    sessionXpMultiplier: input.sessionXpMultiplier,
    rngRoll: input.rngRoll,
  });

  const phoenixComebackTriggered = isEligibleForPhoenixComeback(
    input.profile.lastActiveDate,
    input.todayKey
  );

  const bonusXp = phoenixComebackTriggered ? PHOENIX_COMEBACK_BONUS_XP : 0;
  const bonusCoins = phoenixComebackTriggered ? PHOENIX_COMEBACK_BONUS_COINS : 0;

  const totalXpAwarded = reward.xp + bonusXp;
  const totalCoinsAwarded = reward.coins + bonusCoins;

  const newHabitXp = input.habit.habitXp + reward.xp;
  const habitProgress = calculateLevelProgress(newHabitXp);
  const habitLevelUp = habitProgress.level > input.habit.habitLevel;

  const newGlobalXp = input.profile.totalXp + totalXpAwarded;
  const globalProgress = calculateLevelProgress(newGlobalXp);
  const globalLevelUp = globalProgress.level > input.profile.globalLevel;

  const updatedDates = [...input.habitCompletedDatesBefore, input.todayKey];
  const streakEval = evaluateHabitStreak({
    completedDateKeys: updatedDates,
    shieldedDateKeys: input.habitShieldedDates,
    targetDaysPerWeek: input.habit.targetDaysPerWeek,
    todayKey: input.todayKey,
  });

  const isTaskSource = input.source === 'task';
  const newlyUnlockedBadges = evaluateBadgeUnlocks({
    alreadyUnlockedIds: input.statsSnapshot.alreadyUnlockedIds,
    maxStreak: Math.max(input.statsSnapshot.maxOtherHabitStreak, streakEval.longestStreak),
    totalMinutesLogged: input.statsSnapshot.totalMinutesBefore + Math.max(0, input.durationMinutes),
    totalCompletedTasks:
      input.statsSnapshot.totalCompletedTasksBefore + (isTaskSource ? 1 : 0),
    maxCompletedTasksInSingleDay: Math.max(
      input.statsSnapshot.maxCompletedTasksInSingleDayBefore,
      input.completedTasksToday
    ),
    consecutivePerfectTargetDays: input.statsSnapshot.consecutivePerfectTargetDays,
    totalCheckIns: input.statsSnapshot.totalCheckInsBefore + 1,
    maxHabitLevel: Math.max(input.statsSnapshot.maxOtherHabitLevel, habitProgress.level),
    totalCriticalHits:
      input.statsSnapshot.totalCriticalHitsBefore + (reward.wasCritical ? 1 : 0),
    eventLocalHour: input.eventLocalHour,
    eventLocalMinute: input.eventLocalMinute,
    triggeredPhoenixComeback: phoenixComebackTriggered,
  });

  return {
    xpEarned: reward.xp,
    coinsEarned: reward.coins,
    wasCritical: reward.wasCritical,
    comboMultiplier: reward.comboMultiplier,
    phoenixComebackTriggered,
    totalXpAwarded,
    totalCoinsAwarded,
    newHabitXp,
    newHabitLevel: habitProgress.level,
    newHabitRank: habitProgress.rank,
    habitLevelUp,
    newGlobalXp,
    newGlobalLevel: globalProgress.level,
    globalLevelUp,
    newCoins: input.profile.coins + totalCoinsAwarded,
    newCurrentStreak: streakEval.currentStreak,
    newLongestStreak: streakEval.longestStreak,
    newlyUnlockedBadges,
  };
}

export interface ShopPurchaseResult {
  ok: boolean;
  reason?: 'item_not_found' | 'insufficient_coins' | 'already_owned';
  item?: ShopItemEntry;
  remainingCoins: number;
  expiresAt: string | null;
  streakFreezeDelta: number;
}

export function planShopPurchase(input: {
  itemId: string;
  currentCoins: number;
  ownedKeys: ReadonlySet<string>;
  nowIso?: string;
}): ShopPurchaseResult {
  const item = SHOP_ITEMS.find((entry) => entry.id === input.itemId);
  if (!item) {
    return {
      ok: false,
      reason: 'item_not_found',
      remainingCoins: input.currentCoins,
      expiresAt: null,
      streakFreezeDelta: 0,
    };
  }

  const isPermanent =
    item.itemType === 'palette' || item.itemType === 'frame' || item.itemType === 'sound';
  if (isPermanent && input.ownedKeys.has(`${item.itemType}:${item.id}`)) {
    return {
      ok: false,
      reason: 'already_owned',
      item,
      remainingCoins: input.currentCoins,
      expiresAt: null,
      streakFreezeDelta: 0,
    };
  }

  if (input.currentCoins < item.priceCoins) {
    return {
      ok: false,
      reason: 'insufficient_coins',
      item,
      remainingCoins: input.currentCoins,
      expiresAt: null,
      streakFreezeDelta: 0,
    };
  }

  const nowMs = Date.parse(input.nowIso ?? new Date().toISOString());
  const expiresAt = item.durationDays
    ? new Date(nowMs + item.durationDays * 24 * 60 * 60 * 1000).toISOString()
    : null;

  return {
    ok: true,
    item,
    remainingCoins: input.currentCoins - item.priceCoins,
    expiresAt,
    streakFreezeDelta: item.id === 'streak_freeze_shield' ? 1 : 0,
  };
}

export interface DailyChestClaimResult {
  ok: boolean;
  reason?: 'targets_incomplete' | 'already_claimed';
  baseCoins: number;
  finalCoins: number;
}

export function planDailyChestClaim(input: {
  todayKey: string;
  lastDailyChestDate: string | null;
  allDailyTargetsMet: boolean;
  doubleViaAd: boolean;
  rngRoll?: number;
}): DailyChestClaimResult {
  if (!input.allDailyTargetsMet) {
    return { ok: false, reason: 'targets_incomplete', baseCoins: 0, finalCoins: 0 };
  }
  if (input.lastDailyChestDate === input.todayKey) {
    return { ok: false, reason: 'already_claimed', baseCoins: 0, finalCoins: 0 };
  }

  const baseCoins = rollDailyChestCoins(input.rngRoll);
  return {
    ok: true,
    baseCoins,
    finalCoins: input.doubleViaAd ? baseCoins * 2 : baseCoins,
  };
}

export interface StreakRescuePlanResult {
  ok: boolean;
  reason?: 'not_eligible' | 'insufficient_coins' | 'no_freezes';
  shieldDateKey: string | null;
  coinCost: number;
  freezeCost: number;
  restoredStreak: number;
}

export function planStreakRescue(input: {
  method: 'freeze' | 'rescue_coins' | 'rescue_ad';
  currentCoins: number;
  streakFreezes: number;
  completedDateKeys: readonly string[];
  shieldedDateKeys: readonly string[];
  targetDaysPerWeek: number;
  todayKey: string;
}): StreakRescuePlanResult {
  const eligibility = isEligibleForStreakRescue({
    completedDateKeys: input.completedDateKeys,
    shieldedDateKeys: input.shieldedDateKeys,
    targetDaysPerWeek: input.targetDaysPerWeek,
    todayKey: input.todayKey,
  });

  if (!eligibility.eligible || !eligibility.missedDateKey) {
    return {
      ok: false,
      reason: 'not_eligible',
      shieldDateKey: null,
      coinCost: 0,
      freezeCost: 0,
      restoredStreak: 0,
    };
  }

  if (input.method === 'rescue_coins' && input.currentCoins < STREAK_RESCUE_COIN_COST) {
    return {
      ok: false,
      reason: 'insufficient_coins',
      shieldDateKey: null,
      coinCost: 0,
      freezeCost: 0,
      restoredStreak: 0,
    };
  }

  if (input.method === 'freeze' && input.streakFreezes < 1) {
    return {
      ok: false,
      reason: 'no_freezes',
      shieldDateKey: null,
      coinCost: 0,
      freezeCost: 0,
      restoredStreak: 0,
    };
  }

  const updatedEval = evaluateHabitStreak({
    completedDateKeys: input.completedDateKeys,
    shieldedDateKeys: [...input.shieldedDateKeys, eligibility.missedDateKey],
    targetDaysPerWeek: input.targetDaysPerWeek,
    todayKey: input.todayKey,
  });

  return {
    ok: true,
    shieldDateKey: eligibility.missedDateKey,
    coinCost: input.method === 'rescue_coins' ? STREAK_RESCUE_COIN_COST : 0,
    freezeCost: input.method === 'freeze' ? 1 : 0,
    restoredStreak: updatedEval.currentStreak,
  };
}
