import { describe, expect, it } from 'vitest';
import {
  calculateLevelProgress,
  calculateReward,
  CRITICAL_FOCUS_CHANCE,
  getDailyComboMultiplier,
  getHabitRank,
  MANUAL_ENTRY_XP_MINUTE_CAP,
  rollDailyChestCoins,
  xpRequiredForLevel,
} from '../gamification';

describe('gamification & dopamine engine', () => {
  it('computes exact XP curve Math.floor(100 * Math.pow(level, 1.45))', () => {
    expect(xpRequiredForLevel(1)).toBe(100);
    expect(xpRequiredForLevel(2)).toBe(Math.floor(100 * Math.pow(2, 1.45)));
    expect(xpRequiredForLevel(10)).toBe(Math.floor(100 * Math.pow(10, 1.45)));
  });

  it('resolves habit level progression and all 5 rank tiers accurately', () => {
    expect(getHabitRank(1)).toBe('Apprentice');
    expect(getHabitRank(4)).toBe('Apprentice');
    expect(getHabitRank(5)).toBe('Practitioner');
    expect(getHabitRank(9)).toBe('Practitioner');
    expect(getHabitRank(10)).toBe('Artisan');
    expect(getHabitRank(19)).toBe('Artisan');
    expect(getHabitRank(20)).toBe('Master');
    expect(getHabitRank(34)).toBe('Master');
    expect(getHabitRank(35)).toBe('Legend');
    expect(getHabitRank(60)).toBe('Legend');

    expect(calculateLevelProgress(0)).toMatchObject({ level: 1, currentLevelXp: 0, nextLevelXp: 100 });
    expect(calculateLevelProgress(100)).toMatchObject({ level: 2, currentLevelXp: 0 });
    const lv2Req = xpRequiredForLevel(2);
    expect(calculateLevelProgress(100 + lv2Req + 25)).toMatchObject({
      level: 3,
      currentLevelXp: 25,
    });
  });

  it('calculates base XP/Coins, caps manual entries, applies combo & 2x boost, and evaluates 15% Critical Focus', () => {
    expect(CRITICAL_FOCUS_CHANCE).toBe(0.15);

    // 45m task: Base XP = 10 + 90 = 100; Base Coins = 5 + 9 = 14
    const normalTask = calculateReward({
      durationMinutes: 45,
      source: 'task',
      completedTasksToday: 1,
      sessionXpMultiplier: 1,
      rngRoll: 0.5, // >= 0.15 => no crit
    });
    expect(normalTask.xp).toBe(100);
    expect(normalTask.coins).toBe(14);
    expect(normalTask.wasCritical).toBe(false);
    expect(normalTask.comboMultiplier).toBe(1);

    // Critical Focus trigger on rngRoll < 0.15 with >= 10m
    const critTask = calculateReward({
      durationMinutes: 45,
      source: 'task',
      completedTasksToday: 3, // 1.25x combo
      sessionXpMultiplier: 1,
      rngRoll: 0.1,
    });
    expect(critTask.wasCritical).toBe(true);
    expect(critTask.comboMultiplier).toBe(1.25);
    expect(critTask.xp).toBe(Math.round(100 * 1.25 * 2));

    // Unverified manual entry caps XP minutes to prevent abuse
    const hugeManual = calculateReward({
      durationMinutes: 600,
      source: 'manual',
      completedTasksToday: 0,
      sessionXpMultiplier: 1,
      rngRoll: 0.9,
    });
    expect(hugeManual.xp).toBe(10 + MANUAL_ENTRY_XP_MINUTE_CAP * 2);

    // Short manual check-in (<10 min) cannot crit
    const shortManual = calculateReward({
      durationMinutes: 5,
      source: 'manual',
      completedTasksToday: 0,
      sessionXpMultiplier: 1,
      rngRoll: 0.01,
    });
    expect(shortManual.wasCritical).toBe(false);
  });

  it('computes Daily Combo multipliers and Daily Chest 25–75 coin roll', () => {
    expect(getDailyComboMultiplier(0)).toBe(1);
    expect(getDailyComboMultiplier(2)).toBe(1);
    expect(getDailyComboMultiplier(3)).toBe(1.25);
    expect(getDailyComboMultiplier(4)).toBe(1.25);
    expect(getDailyComboMultiplier(5)).toBe(1.5);
    expect(getDailyComboMultiplier(9)).toBe(1.5);

    expect(rollDailyChestCoins(0)).toBe(25);
    expect(rollDailyChestCoins(0.9999)).toBe(75);
    const mid = rollDailyChestCoins(0.5);
    expect(mid).toBeGreaterThanOrEqual(25);
    expect(mid).toBeLessThanOrEqual(75);
  });
});
