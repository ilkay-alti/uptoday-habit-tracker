import { asc, eq } from 'drizzle-orm';
import type { SoundPackId } from '@/catalog/shopItems';
import { db } from '@/db/client';
import { dailyTasks, economyLedger, userProfile, type DailyTask } from '@/db/schema';
import { LOCAL_USER_ID } from '@/db/seedData';
import { toLocalDateKey } from '@/engine/dates';
import { calculateLevelProgress, calculateReward } from '@/engine/gamification';
import { feedbackService } from '@/services/feedback';
import { useAppStore } from '@/store/useAppStore';
import { getUserProfileRow, logHabitActivity } from './habitsRepo';
import { generateId } from './id';

export async function listTasksForDate(dateKey: string = toLocalDateKey()): Promise<DailyTask[]> {
  return db
    .select()
    .from(dailyTasks)
    .where(eq(dailyTasks.dateKey, dateKey))
    .orderBy(asc(dailyTasks.isCompleted), asc(dailyTasks.startTime), asc(dailyTasks.createdAt));
}

export interface CreateTaskInput {
  title: string;
  dateKey?: string;
  habitId?: string | null;
  startTime?: string | null;
  endTime?: string | null;
  estimatedMinutes: number;
  priority: 'low' | 'medium' | 'high';
}

export async function createDailyTask(input: CreateTaskInput): Promise<DailyTask> {
  const nowIso = new Date().toISOString();
  const task: DailyTask = {
    id: generateId(),
    habitId: input.habitId ?? null,
    title: input.title.trim(),
    dateKey: input.dateKey ?? toLocalDateKey(),
    startTime: input.startTime?.trim() || null,
    endTime: input.endTime?.trim() || null,
    estimatedMinutes: Math.max(5, Math.min(480, input.estimatedMinutes)),
    isCompleted: false,
    completedAt: null,
    priority: input.priority,
    createdAt: nowIso,
  };

  await db.insert(dailyTasks).values(task);
  useAppStore.getState().bumpDataRevision();
  return task;
}

export async function deleteDailyTask(taskId: string): Promise<void> {
  await db.delete(dailyTasks).where(eq(dailyTasks.id, taskId));
  useAppStore.getState().bumpDataRevision();
}

export async function toggleDailyTaskCompletion(taskId: string): Promise<{
  completed: boolean;
  xpAwarded: number;
  coinsAwarded: number;
  wasCritical: boolean;
}> {
  const rows = await db.select().from(dailyTasks).where(eq(dailyTasks.id, taskId)).limit(1);
  const task = rows[0];
  if (!task) {
    throw new Error(`Task not found: ${taskId}`);
  }

  // Unchecking simply toggles completion off without clawing back historical logs
  if (task.isCompleted) {
    await db
      .update(dailyTasks)
      .set({ isCompleted: false, completedAt: null })
      .where(eq(dailyTasks.id, taskId));
    useAppStore.getState().bumpDataRevision();
    return { completed: false, xpAwarded: 0, coinsAwarded: 0, wasCritical: false };
  }

  const nowIso = new Date().toISOString();
  await db
    .update(dailyTasks)
    .set({ isCompleted: true, completedAt: nowIso })
    .where(eq(dailyTasks.id, taskId));

  // Module A Core Loop: Planned task linked to a habit auto-logs minutes + updates heatmap + awards XP/Coins/Streaks/Badges!
  if (task.habitId) {
    const result = await logHabitActivity({
      habitId: task.habitId,
      durationMinutes: task.estimatedMinutes,
      source: 'task',
      dateKey: task.dateKey,
    });
    return {
      completed: true,
      xpAwarded: result.xpEarned,
      coinsAwarded: result.coinsEarned,
      wasCritical: result.wasCritical,
    };
  }

  // Unlinked task still awards Global XP + Coins + Combo
  const [profile, todayTasks] = await Promise.all([
    getUserProfileRow(),
    db.select().from(dailyTasks).where(eq(dailyTasks.dateKey, task.dateKey)),
  ]);
  const completedToday = todayTasks.filter((t) => t.isCompleted).length;
  const reward = calculateReward({
    durationMinutes: task.estimatedMinutes,
    source: 'task',
    completedTasksToday: completedToday,
  });

  const newTotalXp = profile.totalXp + reward.xp;
  const newGlobalLevel = calculateLevelProgress(newTotalXp).level;
  const newCoins = profile.coins + reward.coins;

  await db
    .update(userProfile)
    .set({
      totalXp: newTotalXp,
      globalLevel: newGlobalLevel,
      coins: newCoins,
      lastActiveDate: task.dateKey,
      updatedAt: nowIso,
    })
    .where(eq(userProfile.id, LOCAL_USER_ID));

  await db.insert(economyLedger).values({
    id: generateId(),
    deltaCoins: reward.coins,
    reason: 'task_complete',
    referenceId: task.id,
    createdAt: nowIso,
  });

  const store = useAppStore.getState();
  store.applyRewardDelta({
    xpDelta: reward.xp,
    coinsDelta: reward.coins,
    newGlobalLevel,
  });
  store.pushToast({
    id: `task_${task.id}`,
    xp: reward.xp,
    coins: reward.coins,
    wasCritical: reward.wasCritical,
  });
  store.bumpDataRevision();
  void feedbackService.trigger(
    reward.wasCritical ? 'critical_focus' : 'task_complete',
    profile.activeSoundPack as SoundPackId
  );

  return {
    completed: true,
    xpAwarded: reward.xp,
    coinsAwarded: reward.coins,
    wasCritical: reward.wasCritical,
  };
}
