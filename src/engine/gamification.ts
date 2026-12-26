import type { HabitRankName } from '@/theme/tokens';

export const BASE_CHECKIN_XP = 10;
export const XP_PER_FOCUSED_MINUTE = 2;
export const MANUAL_ENTRY_XP_MINUTE_CAP = 60;
export const BASE_CHECKIN_COINS = 5;
export const MINUTES_PER_BONUS_COIN = 5;
export const CRITICAL_FOCUS_CHANCE = 0.15;
export const CRITICAL_FOCUS_MIN_MINUTES = 10;
export const DAILY_CHEST_MIN_COINS = 25;
export const DAILY_CHEST_MAX_COINS = 75;
export const STREAK_RESCUE_COIN_COST = 100;
export const PHOENIX_COMEBACK_BONUS_XP = 75;
export const PHOENIX_COMEBACK_BONUS_COINS = 30;

export function xpRequiredForLevel(level: number): number {
  const safeLevel = Math.max(1, Math.floor(level));
  return Math.floor(100 * Math.pow(safeLevel, 1.45));
}

export function getHabitRank(level: number): HabitRankName {
  if (level >= 35) {
    return 'Legend';
  }
  if (level >= 20) {
    return 'Master';
  }
  if (level >= 10) {
    return 'Artisan';
  }
  if (level >= 5) {
    return 'Practitioner';
  }
  return 'Apprentice';
}

export interface LevelProgress {
  level: number;
  rank: HabitRankName;
  currentLevelXp: number;
  nextLevelXp: number;
  progressRatio: number;
}

export function calculateLevelProgress(totalXp: number): LevelProgress {
  let remaining = Math.max(0, Math.floor(totalXp));
  let level = 1;
  let required = xpRequiredForLevel(level);

  while (remaining >= required && level < 999) {
    remaining -= required;
    level += 1;
    required = xpRequiredForLevel(level);
  }

  return {
    level,
    rank: getHabitRank(level),
    currentLevelXp: remaining,
    nextLevelXp: required,
    progressRatio: required > 0 ? Math.min(1, remaining / required) : 1,
  };
}

export function getDailyComboMultiplier(completedTasksToday: number): number {
  if (completedTasksToday >= 5) {
    return 1.5;
  }
  if (completedTasksToday >= 3) {
    return 1.25;
  }
  return 1;
}

export interface RewardCalculationInput {
  durationMinutes: number;
  source: 'manual' | 'timer' | 'task';
  completedTasksToday: number;
  sessionXpMultiplier?: number;
  rngRoll?: number; // [0, 1) injectable for deterministic tests
}

export interface RewardCalculationResult {
  xp: number;
  coins: number;
  wasCritical: boolean;
  comboMultiplier: number;
  appliedMultiplier: number;
}

export function calculateReward(input: RewardCalculationInput): RewardCalculationResult {
  const safeMinutes = Math.max(0, Math.floor(input.durationMinutes));
  const effectiveMinutes =
    input.source === 'manual'
      ? Math.min(safeMinutes, MANUAL_ENTRY_XP_MINUTE_CAP)
      : safeMinutes;

  const baseXp = BASE_CHECKIN_XP + effectiveMinutes * XP_PER_FOCUSED_MINUTE;
  const baseCoins =
    BASE_CHECKIN_COINS + Math.floor(effectiveMinutes / MINUTES_PER_BONUS_COIN);

  const comboMultiplier = getDailyComboMultiplier(input.completedTasksToday);
  const sessionMultiplier = Math.max(1, input.sessionXpMultiplier ?? 1);

  const canCrit =
    input.source === 'task' || safeMinutes >= CRITICAL_FOCUS_MIN_MINUTES;
  const roll = input.rngRoll ?? Math.random();
  const wasCritical = canCrit && roll < CRITICAL_FOCUS_CHANCE;
  const critMultiplier = wasCritical ? 2 : 1;

  const appliedMultiplier = comboMultiplier * sessionMultiplier * critMultiplier;
  const xp = Math.round(baseXp * appliedMultiplier);

  return {
    xp,
    coins: baseCoins,
    wasCritical,
    comboMultiplier,
    appliedMultiplier,
  };
}

export function rollDailyChestCoins(rngRoll: number = Math.random()): number {
  const clamped = Math.min(0.999999, Math.max(0, rngRoll));
  const span = DAILY_CHEST_MAX_COINS - DAILY_CHEST_MIN_COINS + 1;
  return DAILY_CHEST_MIN_COINS + Math.floor(clamped * span);
}
