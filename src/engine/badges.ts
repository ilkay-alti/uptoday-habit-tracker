import { BADGE_CATALOG, type BadgeId } from '@/catalog/badges';

export interface BadgeEvaluationContext {
  alreadyUnlockedIds: ReadonlySet<string>;
  maxStreak: number;
  totalMinutesLogged: number;
  totalCompletedTasks: number;
  maxCompletedTasksInSingleDay: number;
  consecutivePerfectTargetDays: number;
  totalCheckIns: number;
  maxHabitLevel: number;
  totalCriticalHits: number;
  eventLocalHour: number; // 0..23
  eventLocalMinute: number; // 0..59
  triggeredPhoenixComeback: boolean;
}

export interface NewlyUnlockedBadge {
  badgeId: BadgeId;
  progressValue: number;
}

export function getBadgeProgressValue(
  badgeId: BadgeId,
  ctx: BadgeEvaluationContext
): number {
  switch (badgeId) {
    case 'streak_7':
    case 'streak_30':
    case 'streak_100':
      return ctx.maxStreak;
    case 'deep_work_10h':
    case 'deep_work_50h':
    case 'deep_work_100h':
      return ctx.totalMinutesLogged;
    case 'first_task':
      return ctx.totalCompletedTasks;
    case 'combo_master_5':
      return ctx.maxCompletedTasksInSingleDay;
    case 'perfect_week':
      return ctx.consecutivePerfectTargetDays;
    case 'first_spark':
      return ctx.totalCheckIns;
    case 'rank_artisan':
      return ctx.maxHabitLevel;
    case 'night_owl':
      return ctx.eventLocalHour >= 0 && ctx.eventLocalHour < 4 ? 1 : 0;
    case 'early_bird': {
      const totalMins = ctx.eventLocalHour * 60 + ctx.eventLocalMinute;
      return totalMins >= 5 * 60 && totalMins <= 7 * 60 + 30 ? 1 : 0;
    }
    case 'phoenix_comeback':
      return ctx.triggeredPhoenixComeback ? 1 : 0;
    case 'critical_striker':
      return ctx.totalCriticalHits;
  }
}

export function evaluateBadgeUnlocks(
  ctx: BadgeEvaluationContext
): NewlyUnlockedBadge[] {
  const unlocked: NewlyUnlockedBadge[] = [];

  for (const badge of BADGE_CATALOG) {
    if (ctx.alreadyUnlockedIds.has(badge.id)) {
      continue;
    }
    const progressValue = getBadgeProgressValue(badge.id, ctx);
    if (progressValue >= badge.targetValue) {
      unlocked.push({
        badgeId: badge.id,
        progressValue,
      });
    }
  }

  return unlocked;
}
