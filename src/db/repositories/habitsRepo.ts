import { asc, desc, eq } from 'drizzle-orm';
import type { SoundPackId } from '@/catalog/shopItems';
import { db } from '@/db/client';
import {
  badgesUnlocked,
  dailyTasks,
  economyLedger,
  habitLogs,
  habits,
  inventoryItems,
  streakShields,
  userProfile,
  type Habit,
  type HabitLog,
} from '@/db/schema';
import { LOCAL_USER_ID } from '@/db/seedData';
import { getIsoWeekKey, toLocalDateKey } from '@/engine/dates';
import { canCreateHabit, getMaxActiveHabits } from '@/engine/entitlements';
import {
  PHOENIX_COMEBACK_BONUS_COINS,
  PHOENIX_COMEBACK_BONUS_XP,
} from '@/engine/gamification';
import {
  buildHabitHeatmapData,
  type HabitHeatmapData,
} from '@/engine/heatmap';
import {
  planHabitActivityTransition,
  planStreakRescue,
  type HabitActivityTransitionResult,
} from '@/engine/orchestrator';
import {
  evaluateHabitStreak,
  isEligibleForStreakRescue,
  type StreakRescueEligibility,
} from '@/engine/streaks';
import { feedbackService } from '@/services/feedback';
import { useAppStore } from '@/store/useAppStore';
import { generateId } from './id';
import { enqueueSyncMutation } from './syncRepo';

export interface HabitDashboardItem {
  habit: Habit;
  heatmap: HabitHeatmapData;
  totalMinutesAllTime: number;
  todayMinutes: number;
  completedToday: boolean;
  completedDaysThisWeek: number;
  rescueEligibility: StreakRescueEligibility;
}

export async function getUserProfileRow() {
  const rows = await db
    .select()
    .from(userProfile)
    .where(eq(userProfile.id, LOCAL_USER_ID))
    .limit(1);
  if (!rows[0]) {
    throw new Error('Local user profile not initialized');
  }
  return rows[0];
}

export async function getActiveHabitsDashboard(
  year: number,
  todayKey: string = toLocalDateKey()
): Promise<{
  items: HabitDashboardItem[];
  maxAllowedHabits: number;
  allDailyTargetsMet: boolean;
  dailyChestAlreadyClaimed: boolean;
}> {
  const [profile, activeHabits, allLogs, allShields, inventory] = await Promise.all([
    getUserProfileRow(),
    db
      .select()
      .from(habits)
      .where(eq(habits.isArchived, false))
      .orderBy(asc(habits.sortOrder), asc(habits.createdAt)),
    db.select().from(habitLogs),
    db.select().from(streakShields),
    db.select().from(inventoryItems),
  ]);

  const logsByHabit = new Map<string, HabitLog[]>();
  for (const log of allLogs) {
    const list = logsByHabit.get(log.habitId) ?? [];
    list.push(log);
    logsByHabit.set(log.habitId, list);
  }

  const shieldsByHabit = new Map<string, string[]>();
  for (const shield of allShields) {
    const list = shieldsByHabit.get(shield.habitId) ?? [];
    list.push(shield.dateKey);
    shieldsByHabit.set(shield.habitId, list);
  }

  const items: HabitDashboardItem[] = activeHabits.map((habit) => {
    const hLogs = logsByHabit.get(habit.id) ?? [];
    const hShields = shieldsByHabit.get(habit.id) ?? [];
    const totalMinutesAllTime = hLogs.reduce((acc, l) => acc + l.durationMinutes, 0);
    const heatmap = buildHabitHeatmapData({
      year,
      todayKey,
      targetMinutesPerDay: habit.targetMinutesPerDay,
      logs: hLogs,
    });
    const completedDates = [...new Set(hLogs.map((l) => l.dateKey))];
    const currentIsoWeek = getIsoWeekKey(todayKey);
    const completedDaysThisWeek = completedDates.filter(
      (dateKey) => getIsoWeekKey(dateKey) === currentIsoWeek
    ).length;
    const streakEval = evaluateHabitStreak({
      completedDateKeys: completedDates,
      shieldedDateKeys: hShields,
      targetDaysPerWeek: habit.targetDaysPerWeek,
      todayKey,
    });
    const rescueEligibility = isEligibleForStreakRescue({
      completedDateKeys: completedDates,
      shieldedDateKeys: hShields,
      targetDaysPerWeek: habit.targetDaysPerWeek,
      todayKey,
    });

    return {
      habit: {
        ...habit,
        currentStreak: streakEval.currentStreak,
        longestStreak: Math.max(habit.longestStreak, streakEval.longestStreak),
      },
      heatmap,
      totalMinutesAllTime,
      todayMinutes: heatmap.todayMinutes,
      completedToday: heatmap.todayMinutes >= habit.targetMinutesPerDay,
      completedDaysThisWeek,
      rescueEligibility,
    };
  });

  const maxAllowedHabits = getMaxActiveHabits({
    isPro: profile.isPro,
    proExpiresAt: profile.proExpiresAt,
    inventory,
  });

  const allDailyTargetsMet =
    items.length > 0 && items.every((item) => item.todayMinutes >= item.habit.targetMinutesPerDay);

  return {
    items,
    maxAllowedHabits,
    allDailyTargetsMet,
    dailyChestAlreadyClaimed: profile.lastDailyChestDate === todayKey,
  };
}

export async function getHabitDetail(habitId: string, year: number) {
  const rows = await db.select().from(habits).where(eq(habits.id, habitId)).limit(1);
  const habit = rows[0];
  if (!habit) {
    return null;
  }

  const [logs, shields] = await Promise.all([
    db
      .select()
      .from(habitLogs)
      .where(eq(habitLogs.habitId, habitId))
      .orderBy(desc(habitLogs.createdAt)),
    db.select().from(streakShields).where(eq(streakShields.habitId, habitId)),
  ]);

  const todayKey = toLocalDateKey();
  const heatmap = buildHabitHeatmapData({
    year,
    todayKey,
    targetMinutesPerDay: habit.targetMinutesPerDay,
    logs,
  });

  const totalMinutesAllTime = logs.reduce((acc, l) => acc + l.durationMinutes, 0);
  const completedDates = [...new Set(logs.map((l) => l.dateKey))];
  const shieldDates = shields.map((s) => s.dateKey);
  const streakEval = evaluateHabitStreak({
    completedDateKeys: completedDates,
    shieldedDateKeys: shieldDates,
    targetDaysPerWeek: habit.targetDaysPerWeek,
    todayKey,
  });

  return {
    habit: {
      ...habit,
      currentStreak: streakEval.currentStreak,
      longestStreak: Math.max(habit.longestStreak, streakEval.longestStreak),
    },
    logs,
    heatmap,
    totalMinutesAllTime,
  };
}

export interface CreateHabitInput {
  name: string;
  icon: string;
  colorPaletteId: string;
  cardFrameId?: string;
  targetMinutesPerDay: number;
  targetDaysPerWeek: number;
}

export async function createHabit(input: CreateHabitInput): Promise<
  | { ok: true; habit: Habit }
  | { ok: false; reason: 'limit_reached' }
> {
  const [profile, activeHabits, inventory] = await Promise.all([
    getUserProfileRow(),
    db.select().from(habits).where(eq(habits.isArchived, false)),
    db.select().from(inventoryItems),
  ]);

  const maxHabits = getMaxActiveHabits({
    isPro: profile.isPro,
    proExpiresAt: profile.proExpiresAt,
    inventory,
  });

  if (!canCreateHabit({ activeHabitCount: activeHabits.length, maxHabits })) {
    return { ok: false, reason: 'limit_reached' };
  }

  const nowIso = new Date().toISOString();
  const newHabit: Habit = {
    id: generateId(),
    name: input.name.trim(),
    icon: input.icon,
    colorPaletteId: input.colorPaletteId,
    cardFrameId: input.cardFrameId ?? 'default',
    targetMinutesPerDay: Math.max(5, Math.min(480, input.targetMinutesPerDay)),
    targetDaysPerWeek: Math.max(1, Math.min(7, input.targetDaysPerWeek)),
    habitXp: 0,
    habitLevel: 1,
    currentStreak: 0,
    longestStreak: 0,
    lastCompletedDate: null,
    isArchived: false,
    sortOrder: activeHabits.length,
    createdAt: nowIso,
  };

  await db.insert(habits).values(newHabit);
  await enqueueSyncMutation({
    entityType: 'habit',
    entityId: newHabit.id,
    operation: 'upsert',
    payload: newHabit,
  });
  useAppStore.getState().bumpDataRevision();
  return { ok: true, habit: newHabit };
}

export async function updateHabit(
  habitId: string,
  patch: Partial<
    Pick<
      Habit,
      | 'name'
      | 'icon'
      | 'colorPaletteId'
      | 'cardFrameId'
      | 'targetMinutesPerDay'
      | 'targetDaysPerWeek'
    >
  >
): Promise<void> {
  await db.update(habits).set(patch).where(eq(habits.id, habitId));
  useAppStore.getState().bumpDataRevision();
}

export async function deleteHabit(habitId: string): Promise<void> {
  await db.delete(habits).where(eq(habits.id, habitId));
  useAppStore.getState().bumpDataRevision();
}

export async function logHabitActivity(input: {
  habitId: string;
  durationMinutes: number;
  source: 'manual' | 'timer' | 'task';
  sessionXpMultiplier?: number;
  dateKey?: string;
}): Promise<HabitActivityTransitionResult> {
  const now = new Date();
  const nowIso = now.toISOString();
  const todayKey = input.dateKey ?? toLocalDateKey(now);

  const [profile, allHabits, allLogs, allShields, allTasks, unlockedRows] = await Promise.all([
    getUserProfileRow(),
    db.select().from(habits),
    db.select().from(habitLogs),
    db.select().from(streakShields),
    db.select().from(dailyTasks),
    db.select().from(badgesUnlocked),
  ]);

  const targetHabit = allHabits.find((h) => h.id === input.habitId);
  if (!targetHabit) {
    throw new Error(`Habit not found: ${input.habitId}`);
  }

  const habitLogsList = allLogs.filter((l) => l.habitId === input.habitId);
  const habitShieldDates = allShields
    .filter((s) => s.habitId === input.habitId)
    .map((s) => s.dateKey);

  const completedTasksToday =
    allTasks.filter((t) => t.dateKey === todayKey && t.isCompleted).length +
    (input.source === 'task' ? 1 : 0);

  const tasksByDate = new Map<string, number>();
  let totalCompletedTasksBefore = 0;
  for (const task of allTasks) {
    if (task.isCompleted) {
      totalCompletedTasksBefore += 1;
      tasksByDate.set(task.dateKey, (tasksByDate.get(task.dateKey) ?? 0) + 1);
    }
  }
  const maxCompletedTasksInSingleDayBefore = Math.max(0, ...tasksByDate.values());

  const otherHabits = allHabits.filter((h) => h.id !== input.habitId);
  const maxOtherHabitStreak = Math.max(0, ...otherHabits.map((h) => h.longestStreak));
  const maxOtherHabitLevel = Math.max(1, ...otherHabits.map((h) => h.habitLevel));

  const totalMinutesBefore = allLogs.reduce((acc, l) => acc + l.durationMinutes, 0);
  const totalCriticalHitsBefore = allLogs.filter((l) => l.wasCritical).length;

  // Approximate consecutive perfect target days up to today
  const distinctActiveDays = new Set(allLogs.map((l) => l.dateKey));
  distinctActiveDays.add(todayKey);
  const consecutivePerfectTargetDays = evaluateHabitStreak({
    completedDateKeys: [...distinctActiveDays],
    shieldedDateKeys: [],
    targetDaysPerWeek: 7,
    todayKey,
  }).currentStreak;

  const transition = planHabitActivityTransition({
    durationMinutes: input.durationMinutes,
    source: input.source,
    todayKey,
    eventLocalHour: now.getHours(),
    eventLocalMinute: now.getMinutes(),
    completedTasksToday,
    sessionXpMultiplier: input.sessionXpMultiplier,
    habit: {
      habitXp: targetHabit.habitXp,
      habitLevel: targetHabit.habitLevel,
      targetDaysPerWeek: targetHabit.targetDaysPerWeek,
    },
    profile: {
      totalXp: profile.totalXp,
      globalLevel: profile.globalLevel,
      coins: profile.coins,
      lastActiveDate: profile.lastActiveDate,
    },
    habitCompletedDatesBefore: [...new Set(habitLogsList.map((l) => l.dateKey))],
    habitShieldedDates: habitShieldDates,
    statsSnapshot: {
      alreadyUnlockedIds: new Set(unlockedRows.map((b) => b.badgeId)),
      maxOtherHabitStreak,
      totalMinutesBefore,
      totalCompletedTasksBefore,
      maxCompletedTasksInSingleDayBefore,
      consecutivePerfectTargetDays,
      totalCheckInsBefore: allLogs.length,
      maxOtherHabitLevel,
      totalCriticalHitsBefore,
    },
  });

  const logId = generateId();

  const logRow = {
    id: logId,
    habitId: targetHabit.id,
    dateKey: todayKey,
    durationMinutes: Math.max(1, Math.round(input.durationMinutes)),
    xpEarned: transition.xpEarned,
    coinsEarned: transition.coinsEarned,
    wasCritical: transition.wasCritical,
    source: input.source,
    createdAt: nowIso,
  };

  await db.insert(habitLogs).values(logRow);
  await enqueueSyncMutation({
    entityType: 'habit_log',
    entityId: logId,
    operation: 'upsert',
    payload: logRow,
  });

  await db
    .update(habits)
    .set({
      habitXp: transition.newHabitXp,
      habitLevel: transition.newHabitLevel,
      currentStreak: transition.newCurrentStreak,
      longestStreak: Math.max(targetHabit.longestStreak, transition.newLongestStreak),
      lastCompletedDate: todayKey,
    })
    .where(eq(habits.id, targetHabit.id));

  await db
    .update(userProfile)
    .set({
      totalXp: transition.newGlobalXp,
      globalLevel: transition.newGlobalLevel,
      coins: transition.newCoins,
      lastActiveDate: todayKey,
      updatedAt: nowIso,
    })
    .where(eq(userProfile.id, LOCAL_USER_ID));

  const ledgerReason =
    input.source === 'task'
      ? 'task_complete'
      : input.source === 'timer'
        ? 'focus_session'
        : 'habit_checkin';

  await db.insert(economyLedger).values({
    id: generateId(),
    deltaCoins: transition.coinsEarned,
    reason: ledgerReason,
    referenceId: logId,
    createdAt: nowIso,
  });

  if (transition.phoenixComebackTriggered) {
    await db.insert(economyLedger).values({
      id: generateId(),
      deltaCoins: PHOENIX_COMEBACK_BONUS_COINS,
      reason: 'comeback_bonus',
      referenceId: logId,
      createdAt: nowIso,
    });
  }

  for (const badge of transition.newlyUnlockedBadges) {
    await db
      .insert(badgesUnlocked)
      .values({
        badgeId: badge.badgeId,
        unlockedAt: nowIso,
        progressValue: badge.progressValue,
      })
      .onConflictDoNothing();
  }

  // Sync Zustand store + push dopamine feedback
  const appStore = useAppStore.getState();
  appStore.applyRewardDelta({
    xpDelta: transition.totalXpAwarded,
    coinsDelta: transition.totalCoinsAwarded,
    newGlobalLevel: transition.newGlobalLevel,
  });
  appStore.pushToast({
    id: logId,
    xp: transition.xpEarned,
    coins: transition.coinsEarned,
    wasCritical: transition.wasCritical,
  });

  if (transition.habitLevelUp) {
    appStore.pushCelebration({
      id: `lvl_${logId}`,
      type: 'level_up',
      habitName: targetHabit.name,
      newLevel: transition.newHabitLevel,
      newRank: transition.newHabitRank,
    });
  }
  if (transition.phoenixComebackTriggered) {
    appStore.pushCelebration({
      id: `phoenix_${logId}`,
      type: 'phoenix_comeback',
      bonusXp: PHOENIX_COMEBACK_BONUS_XP,
      bonusCoins: PHOENIX_COMEBACK_BONUS_COINS,
    });
  }
  for (const badge of transition.newlyUnlockedBadges) {
    appStore.pushCelebration({
      id: `badge_${badge.badgeId}_${logId}`,
      type: 'badge_unlock',
      badgeId: badge.badgeId,
    });
  }

  const soundPack = profile.activeSoundPack as SoundPackId;
  if (transition.habitLevelUp) {
    void feedbackService.trigger('level_up', soundPack);
  } else if (transition.wasCritical) {
    void feedbackService.trigger('critical_focus', soundPack);
  } else if (input.source === 'timer') {
    void feedbackService.trigger('focus_complete', soundPack);
  } else {
    void feedbackService.trigger('habit_checkin', soundPack);
  }

  appStore.bumpDataRevision();
  return transition;
}

export async function rescueHabitStreak(input: {
  habitId: string;
  method: 'freeze' | 'rescue_coins' | 'rescue_ad';
}) {
  const nowIso = new Date().toISOString();
  const todayKey = toLocalDateKey();

  const [profile, habitRows, logs, shields] = await Promise.all([
    getUserProfileRow(),
    db.select().from(habits).where(eq(habits.id, input.habitId)).limit(1),
    db.select().from(habitLogs).where(eq(habitLogs.habitId, input.habitId)),
    db.select().from(streakShields).where(eq(streakShields.habitId, input.habitId)),
  ]);

  const habit = habitRows[0];
  if (!habit) {
    return { ok: false as const, reason: 'not_eligible' as const };
  }

  const plan = planStreakRescue({
    method: input.method,
    currentCoins: profile.coins,
    streakFreezes: profile.streakFreezes,
    completedDateKeys: [...new Set(logs.map((l) => l.dateKey))],
    shieldedDateKeys: shields.map((s) => s.dateKey),
    targetDaysPerWeek: habit.targetDaysPerWeek,
    todayKey,
  });

  if (!plan.ok || !plan.shieldDateKey) {
    return { ok: false as const, reason: plan.reason ?? ('not_eligible' as const) };
  }

  await db
    .insert(streakShields)
    .values({
      id: generateId(),
      habitId: habit.id,
      dateKey: plan.shieldDateKey,
      method: input.method,
      createdAt: nowIso,
    })
    .onConflictDoNothing();

  if (plan.coinCost > 0 || plan.freezeCost > 0) {
    await db
      .update(userProfile)
      .set({
        coins: profile.coins - plan.coinCost,
        streakFreezes: profile.streakFreezes - plan.freezeCost,
        updatedAt: nowIso,
      })
      .where(eq(userProfile.id, LOCAL_USER_ID));
  }

  if (plan.coinCost > 0) {
    await db.insert(economyLedger).values({
      id: generateId(),
      deltaCoins: -plan.coinCost,
      reason: 'streak_rescue',
      referenceId: habit.id,
      createdAt: nowIso,
    });
  }

  await db
    .update(habits)
    .set({
      currentStreak: plan.restoredStreak,
      longestStreak: Math.max(habit.longestStreak, plan.restoredStreak),
    })
    .where(eq(habits.id, habit.id));

  const updatedProfile = await getUserProfileRow();
  useAppStore.getState().hydrateProfile({
    totalXp: updatedProfile.totalXp,
    globalLevel: updatedProfile.globalLevel,
    coins: updatedProfile.coins,
    streakFreezes: updatedProfile.streakFreezes,
    isPro: updatedProfile.isPro,
    proExpiresAt: updatedProfile.proExpiresAt,
    activeSoundPack: updatedProfile.activeSoundPack as SoundPackId,
    locale: updatedProfile.locale,
  });
  useAppStore.getState().bumpDataRevision();
  void feedbackService.trigger('level_up', updatedProfile.activeSoundPack as SoundPackId);

  return { ok: true as const, restoredStreak: plan.restoredStreak };
}
