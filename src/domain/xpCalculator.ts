import type { BadgeCode, Habit, HabitLog, LogStatus } from '@/data/types';
import { addDaysKey } from './dateUtils';
import { calculateHabitTelemetry } from './streakEngine';

export function xpRequiredForLevel(level: number): number {
  const safe = Math.max(1, Math.floor(level));
  return Math.round(100 * Math.pow(safe, 1.35));
}

export interface LevelProgress {
  level: number;
  xpInLevel: number;
  xpForNextLevel: number;
  ratio: number;
  titleKey: string;
}

export function getLevelTitleKey(level: number): string {
  if (level >= 25) return 'vault.rankPrime';
  if (level >= 15) return 'vault.rankOperator';
  if (level >= 8) return 'vault.rankDirector';
  if (level >= 4) return 'vault.rankArchitect';
  if (level >= 2) return 'vault.rankBuilder';
  return 'vault.rankInitiate';
}

export function getLevelProgress(totalXp: number): LevelProgress {
  let remaining = Math.max(0, Math.floor(totalXp));
  let level = 1;
  while (remaining >= xpRequiredForLevel(level) && level < 99) {
    remaining -= xpRequiredForLevel(level);
    level += 1;
  }
  const xpForNextLevel = xpRequiredForLevel(level);
  const ratio = xpForNextLevel > 0 ? Math.min(1, remaining / xpForNextLevel) : 0;
  return {
    level,
    xpInLevel: remaining,
    xpForNextLevel,
    ratio,
    titleKey: getLevelTitleKey(level),
  };
}

export const REWARD_CONSTANTS = {
  completeXp: 15,
  partialXp: 5,
  milestone7Xp: 50,
  milestone7Coins: 35,
  dailySweepCoins: 20,
  levelUpCoins: 50,
  rewardedAdCoins: 25,
} as const;

export interface LogRewardResult {
  xpDelta: number;
  coinsDelta: number;
  hitMilestone7: boolean;
  hitDailySweep: boolean;
  leveledUp: boolean;
  newLevel: number;
}

export function calculateLogRewards(input: {
  previousStatus: LogStatus | null;
  nextStatus: LogStatus;
  previousXp: number;
  currentStreakAfter: number;
  allActiveCompletedToday: boolean;
  dailySweepAlreadyAwarded: boolean;
}): LogRewardResult {
  let xpDelta = 0;
  let coinsDelta = 0;

  if (input.nextStatus === 'DONE' && input.previousStatus !== 'DONE') {
    xpDelta += input.previousStatus === 'PARTIAL'
      ? REWARD_CONSTANTS.completeXp - REWARD_CONSTANTS.partialXp
      : REWARD_CONSTANTS.completeXp;
  } else if (
    input.nextStatus === 'PARTIAL' &&
    input.previousStatus !== 'PARTIAL' &&
    input.previousStatus !== 'DONE'
  ) {
    xpDelta += REWARD_CONSTANTS.partialXp;
  }

  const hitMilestone7 =
    input.nextStatus === 'DONE' &&
    input.previousStatus !== 'DONE' &&
    input.currentStreakAfter > 0 &&
    input.currentStreakAfter % 7 === 0;

  if (hitMilestone7) {
    xpDelta += REWARD_CONSTANTS.milestone7Xp;
    coinsDelta += REWARD_CONSTANTS.milestone7Coins;
  }

  const hitDailySweep =
    input.nextStatus === 'DONE' &&
    input.allActiveCompletedToday &&
    !input.dailySweepAlreadyAwarded;

  if (hitDailySweep) {
    coinsDelta += REWARD_CONSTANTS.dailySweepCoins;
  }

  const beforeLevel = getLevelProgress(input.previousXp).level;
  const afterLevel = getLevelProgress(input.previousXp + xpDelta).level;
  const leveledUp = afterLevel > beforeLevel;

  if (leveledUp) {
    coinsDelta += REWARD_CONSTANTS.levelUpCoins * (afterLevel - beforeLevel);
  }

  return {
    xpDelta,
    coinsDelta,
    hitMilestone7,
    hitDailySweep,
    leveledUp,
    newLevel: afterLevel,
  };
}

export type ShopItemKind = 'CONSUMABLE' | 'SHAPE' | 'THEME';

export interface ShopItem {
  id: string;
  kind: ShopItemKind;
  cost: number;
  titleKey: string;
  value: string;
  accentHex: string;
}

export const SHOP_ITEMS: readonly ShopItem[] = [
  {
    id: 'streak_freeze',
    kind: 'CONSUMABLE',
    cost: 60,
    titleKey: 'vault.itemFreeze',
    value: 'streak_freeze',
    accentHex: '#FFB020',
  },
  {
    id: 'shape_dot',
    kind: 'SHAPE',
    cost: 120,
    titleKey: 'vault.itemDotShape',
    value: 'dot',
    accentHex: '#2EE59D',
  },
  {
    id: 'theme_phosphor_amber',
    kind: 'THEME',
    cost: 180,
    titleKey: 'vault.itemAmberTheme',
    value: 'phosphor_amber',
    accentHex: '#FFB020',
  },
  {
    id: 'shape_capsule',
    kind: 'SHAPE',
    cost: 120,
    titleKey: 'vault.itemCapsuleShape',
    value: 'capsule',
    accentHex: '#22D3EE',
  },
  {
    id: 'theme_nordic_ice',
    kind: 'THEME',
    cost: 180,
    titleKey: 'vault.itemNordicTheme',
    value: 'nordic_ice',
    accentHex: '#22D3EE',
  },
  {
    id: 'theme_monochrome_terminal',
    kind: 'THEME',
    cost: 180,
    titleKey: 'vault.itemMonoTheme',
    value: 'monochrome_terminal',
    accentHex: '#EFEFE9',
  },
] as const;

export const BADGE_DEFINITIONS: readonly {
  code: BadgeCode;
  titleKey: string;
  descKey: string;
  accentHex: string;
}[] = [
  {
    code: '7_DAY_CHAIN',
    titleKey: 'badges.7_DAY_CHAIN.title',
    descKey: 'badges.7_DAY_CHAIN.desc',
    accentHex: '#2EE59D',
  },
  {
    code: 'BAD_DAY_SAVER',
    titleKey: 'badges.BAD_DAY_SAVER.title',
    descKey: 'badges.BAD_DAY_SAVER.desc',
    accentHex: '#FFB020',
  },
  {
    code: '10H_DEEP_FOCUS',
    titleKey: 'badges.10H_DEEP_FOCUS.title',
    descKey: 'badges.10H_DEEP_FOCUS.desc',
    accentHex: '#22D3EE',
  },
  {
    code: '30_DAY_IRON',
    titleKey: 'badges.30_DAY_IRON.title',
    descKey: 'badges.30_DAY_IRON.desc',
    accentHex: '#EFEFE9',
  },
  {
    code: 'FIRST_CHAIN',
    titleKey: 'badges.FIRST_CHAIN.title',
    descKey: 'badges.FIRST_CHAIN.desc',
    accentHex: '#2EE59D',
  },
  {
    code: 'PERFECT_WEEK',
    titleKey: 'badges.PERFECT_WEEK.title',
    descKey: 'badges.PERFECT_WEEK.desc',
    accentHex: '#22D3EE',
  },
  {
    code: 'FREEZE_GUARDIAN',
    titleKey: 'badges.FREEZE_GUARDIAN.title',
    descKey: 'badges.FREEZE_GUARDIAN.desc',
    accentHex: '#FFB020',
  },
  {
    code: 'HUNDRED_LOGS',
    titleKey: 'badges.HUNDRED_LOGS.title',
    descKey: 'badges.HUNDRED_LOGS.desc',
    accentHex: '#EFEFE9',
  },
] as const;

export function evaluateUnlockedBadges(input: {
  habits: readonly Habit[];
  logs: readonly HabitLog[];
  alreadyUnlocked: readonly BadgeCode[];
  todayKey: string;
}): BadgeCode[] {
  const existing = new Set<BadgeCode>(input.alreadyUnlocked);
  const newlyUnlocked: BadgeCode[] = [];

  const grant = (code: BadgeCode) => {
    if (!existing.has(code)) {
      existing.add(code);
      newlyUnlocked.push(code);
    }
  };

  const logsByHabit = new Map<string, HabitLog[]>();
  let totalDone = 0;
  let partialCount = 0;
  let freezeCount = 0;
  let focusMinutes = 0;

  const habitMap = new Map(input.habits.map((h) => [h.id, h]));

  for (const log of input.logs) {
    const list = logsByHabit.get(log.habitId) ?? [];
    list.push(log);
    logsByHabit.set(log.habitId, list);

    if (log.status === 'DONE') totalDone += 1;
    if (log.status === 'PARTIAL') partialCount += 1;
    if (log.status === 'FROZEN') freezeCount += 1;

    const h = habitMap.get(log.habitId);
    if (h && h.trackingMode === 'DURATION' && h.type === 'BUILD') {
      focusMinutes += log.value;
    }
  }

  if (totalDone >= 1) grant('FIRST_CHAIN');
  if (partialCount >= 3) grant('BAD_DAY_SAVER');
  if (freezeCount >= 1) grant('FREEZE_GUARDIAN');
  if (focusMinutes >= 600) grant('10H_DEEP_FOCUS');
  if (totalDone >= 100) grant('HUNDRED_LOGS');

  let bestStreakOverall = 0;
  for (const habit of input.habits) {
    const hLogs = logsByHabit.get(habit.id) ?? [];
    const tel = calculateHabitTelemetry(habit, hLogs, input.todayKey);
    if (tel.bestStreak > bestStreakOverall) {
      bestStreakOverall = tel.bestStreak;
    }
  }
  if (bestStreakOverall >= 7) grant('7_DAY_CHAIN');
  if (bestStreakOverall >= 30) grant('30_DAY_IRON');

  // Perfect week: at least 1 active habit and every day of last 7 days has all active habits done
  const active = input.habits.filter((h) => !h.archived);
  if (active.length > 0) {
    let allPerfect = true;
    for (let i = 0; i < 7; i += 1) {
      const dk = addDaysKey(input.todayKey, -i);
      for (const h of active) {
        const found = (logsByHabit.get(h.id) ?? []).find((l) => l.date === dk);
        if (!found || (found.status !== 'DONE' && found.status !== 'FROZEN')) {
          allPerfect = false;
          break;
        }
      }
      if (!allPerfect) break;
    }
    if (allPerfect) grant('PERFECT_WEEK');
  }

  return newlyUnlocked;
}
