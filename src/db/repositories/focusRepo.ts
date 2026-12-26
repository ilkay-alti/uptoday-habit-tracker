import { eq, inArray } from 'drizzle-orm';
import { db } from '@/db/client';
import { dailyTasks, focusSessions, type FocusSession } from '@/db/schema';
import { toLocalDateKey } from '@/engine/dates';
import { useAppStore } from '@/store/useAppStore';
import { useTimerStore } from '@/store/useTimerStore';
import { logHabitActivity } from './habitsRepo';
import { generateId } from './id';

export async function getActiveFocusSession(): Promise<FocusSession | null> {
  const rows = await db
    .select()
    .from(focusSessions)
    .where(inArray(focusSessions.status, ['running', 'paused']))
    .limit(1);
  return rows[0] ?? null;
}

export async function startPersistedFocusSession(input: {
  habitId: string;
  taskId?: string | null;
  mode: 'pomodoro' | 'stopwatch';
  targetMinutes: number | null;
  xpMultiplier: number;
}): Promise<FocusSession> {
  const nowMs = Date.now();
  const startedAt = new Date(nowMs).toISOString();
  const session: FocusSession = {
    id: generateId(),
    habitId: input.habitId,
    taskId: input.taskId ?? null,
    mode: input.mode,
    targetMinutes: input.targetMinutes,
    startedAt,
    pausedAt: null,
    accumulatedPauseSeconds: 0,
    endedAt: null,
    durationSeconds: 0,
    xpMultiplier: input.xpMultiplier,
    status: 'running',
  };

  await db.insert(focusSessions).values(session);

  useTimerStore.getState().startSession({
    sessionId: session.id,
    habitId: session.habitId,
    taskId: session.taskId,
    mode: session.mode,
    targetMinutes: session.targetMinutes,
    xpMultiplier: session.xpMultiplier,
    startedAtMs: nowMs,
  });

  return session;
}

export async function syncPauseState(sessionId: string, pause: boolean): Promise<void> {
  const timer = useTimerStore.getState();
  const nowMs = Date.now();

  if (pause) {
    timer.pauseSession(nowMs);
    await db
      .update(focusSessions)
      .set({
        status: 'paused',
        pausedAt: new Date(nowMs).toISOString(),
      })
      .where(eq(focusSessions.id, sessionId));
  } else {
    timer.resumeSession(nowMs);
    const updated = useTimerStore.getState();
    await db
      .update(focusSessions)
      .set({
        status: 'running',
        pausedAt: null,
        accumulatedPauseSeconds: Math.floor(updated.accumulatedPauseMs / 1000),
      })
      .where(eq(focusSessions.id, sessionId));
  }
}

export async function finishPersistedFocusSession(sessionId: string) {
  const rows = await db
    .select()
    .from(focusSessions)
    .where(eq(focusSessions.id, sessionId))
    .limit(1);
  const session = rows[0];
  if (!session) {
    throw new Error(`Focus session not found: ${sessionId}`);
  }

  const elapsedSeconds = Math.max(60, useTimerStore.getState().getElapsedSeconds());
  const durationMinutes = Math.max(1, Math.round(elapsedSeconds / 60));
  const endedAt = new Date().toISOString();

  await db
    .update(focusSessions)
    .set({
      endedAt,
      durationSeconds: elapsedSeconds,
      status: 'completed',
    })
    .where(eq(focusSessions.id, sessionId));

  if (session.taskId) {
    await db
      .update(dailyTasks)
      .set({ isCompleted: true, completedAt: endedAt })
      .where(eq(dailyTasks.id, session.taskId));
  }

  const reward = await logHabitActivity({
    habitId: session.habitId,
    durationMinutes,
    source: 'timer',
    sessionXpMultiplier: session.xpMultiplier,
    dateKey: toLocalDateKey(),
  });

  useTimerStore.getState().resetSession();
  return {
    durationMinutes,
    elapsedSeconds,
    reward,
  };
}

export async function abandonPersistedFocusSession(sessionId: string): Promise<void> {
  await db
    .update(focusSessions)
    .set({
      endedAt: new Date().toISOString(),
      status: 'abandoned',
    })
    .where(eq(focusSessions.id, sessionId));

  useTimerStore.getState().resetSession();
  useAppStore.getState().bumpDataRevision();
}
