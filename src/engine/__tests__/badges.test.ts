import { describe, expect, it } from 'vitest';
import { evaluateBadgeUnlocks } from '../badges';

describe('achievement badges evaluator (15 MVP badges)', () => {
  it('unlocks consistency, deep work, planner, mastery, and special badges without duplicating already unlocked ones', () => {
    const unlocked = evaluateBadgeUnlocks({
      alreadyUnlockedIds: new Set(['first_spark']),
      maxStreak: 32,
      totalMinutesLogged: 3100, // > 50h
      totalCompletedTasks: 12,
      maxCompletedTasksInSingleDay: 5,
      consecutivePerfectTargetDays: 7,
      totalCheckIns: 40,
      maxHabitLevel: 11,
      totalCriticalHits: 5,
      eventLocalHour: 2, // 02:00 => Night Owl
      eventLocalMinute: 15,
      triggeredPhoenixComeback: true,
    });

    const ids = unlocked.map((b) => b.badgeId);
    expect(ids).not.toContain('first_spark'); // already unlocked
    expect(ids).toEqual(
      expect.arrayContaining([
        'streak_7',
        'streak_30',
        'deep_work_10h',
        'deep_work_50h',
        'first_task',
        'combo_master_5',
        'perfect_week',
        'rank_artisan',
        'night_owl',
        'phoenix_comeback',
        'critical_striker',
      ])
    );
    expect(ids).not.toContain('streak_100');
    expect(ids).not.toContain('deep_work_100h');
    expect(ids).not.toContain('early_bird');
  });

  it('unlocks early_bird between 05:00 and 07:30 local time', () => {
    const unlocked = evaluateBadgeUnlocks({
      alreadyUnlockedIds: new Set(),
      maxStreak: 1,
      totalMinutesLogged: 25,
      totalCompletedTasks: 0,
      maxCompletedTasksInSingleDay: 0,
      consecutivePerfectTargetDays: 1,
      totalCheckIns: 1,
      maxHabitLevel: 1,
      totalCriticalHits: 0,
      eventLocalHour: 6,
      eventLocalMinute: 45,
      triggeredPhoenixComeback: false,
    });

    const ids = unlocked.map((b) => b.badgeId);
    expect(ids).toContain('early_bird');
    expect(ids).toContain('first_spark');
    expect(ids).not.toContain('night_owl');
  });
});
