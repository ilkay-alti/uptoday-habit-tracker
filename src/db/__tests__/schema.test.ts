import { getTableColumns, getTableName } from 'drizzle-orm';
import { describe, expect, it } from 'vitest';
import {
  badgesUnlocked,
  dailyTasks,
  economyLedger,
  focusSessions,
  habitLogs,
  habits,
  inventoryItems,
  streakShields,
  syncOutbox,
  userProfile,
} from '../schema';
import { buildInitialSeedData, LOCAL_USER_ID } from '../seedData';

describe('SQLite Drizzle schema', () => {
  it('declares all normalized tables with exact SQL names', () => {
    expect(getTableName(userProfile)).toBe('user_profile');
    expect(getTableName(habits)).toBe('habits');
    expect(getTableName(habitLogs)).toBe('habit_logs');
    expect(getTableName(streakShields)).toBe('streak_shields');
    expect(getTableName(dailyTasks)).toBe('daily_tasks');
    expect(getTableName(focusSessions)).toBe('focus_sessions');
    expect(getTableName(badgesUnlocked)).toBe('badges_unlocked');
    expect(getTableName(inventoryItems)).toBe('inventory_items');
    expect(getTableName(economyLedger)).toBe('economy_ledger');
    expect(getTableName(syncOutbox)).toBe('sync_outbox');
  });

  it('exposes all required columns on core tables', () => {
    expect(Object.keys(getTableColumns(userProfile))).toEqual(
      expect.arrayContaining([
        'id',
        'totalXp',
        'globalLevel',
        'coins',
        'streakFreezes',
        'isPro',
        'proExpiresAt',
        'activeSoundPack',
        'locale',
        'lastDailyChestDate',
        'rewardedTopupDate',
        'rewardedTopupCount',
        'lastActiveDate',
        'createdAt',
        'updatedAt',
      ])
    );

    expect(Object.keys(getTableColumns(habits))).toEqual(
      expect.arrayContaining([
        'id',
        'name',
        'icon',
        'colorPaletteId',
        'cardFrameId',
        'targetMinutesPerDay',
        'targetDaysPerWeek',
        'habitXp',
        'habitLevel',
        'currentStreak',
        'longestStreak',
        'isArchived',
        'sortOrder',
        'createdAt',
      ])
    );

    expect(Object.keys(getTableColumns(habitLogs))).toEqual(
      expect.arrayContaining([
        'id',
        'habitId',
        'dateKey',
        'durationMinutes',
        'xpEarned',
        'coinsEarned',
        'wasCritical',
        'source',
        'createdAt',
      ])
    );

    expect(Object.keys(getTableColumns(dailyTasks))).toEqual(
      expect.arrayContaining([
        'id',
        'habitId',
        'title',
        'dateKey',
        'startTime',
        'endTime',
        'estimatedMinutes',
        'isCompleted',
        'completedAt',
        'priority',
      ])
    );

    expect(Object.keys(getTableColumns(focusSessions))).toEqual(
      expect.arrayContaining([
        'id',
        'habitId',
        'taskId',
        'mode',
        'startedAt',
        'endedAt',
        'durationSeconds',
        'xpMultiplier',
        'status',
      ])
    );
  });

  it('builds deterministic initial local-first seed data', () => {
    const nowIso = '2026-12-25T04:00:00.000Z';
    const seed = buildInitialSeedData(nowIso, 'en');

    expect(seed.profile.id).toBe(LOCAL_USER_ID);
    expect(seed.profile.totalXp).toBe(0);
    expect(seed.profile.globalLevel).toBe(1);
    expect(seed.profile.coins).toBe(0);
    expect(seed.profile.isPro).toBe(false);
    expect(seed.profile.activeSoundPack).toBe('default');
    expect(seed.profile.locale).toBe('en');

    // Free defaults: 2 palettes + 1 frame + 1 sound pack
    expect(seed.inventory).toHaveLength(4);
    expect(seed.inventory.map((i) => i.itemId)).toEqual(
      expect.arrayContaining(['emerald_core', 'electric_indigo', 'default'])
    );
  });
});
