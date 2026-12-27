import type { Habit, HabitLog, LogStatus } from '@/data/types';
import {
  addDaysKey,
  diffCalendarDays,
  getIsoWeekday,
  getIsoWeekKey,
  getMonthKey,
} from './dateUtils';

export interface LedCellState {
  level: 0 | 1 | 2 | 3;
  kind: 'EMPTY' | 'LIT' | 'FROZEN' | 'MISSED_REASON' | 'GRACE';
  opacity: number;
}

export interface HabitTelemetry {
  currentStreak: number;
  bestStreak: number;
  rate30d: number;
  totalValue: number;
  activeDays: number;
  frozenCount: number;
  completedDays: number;
}

export function isScheduledDay(habit: Habit, dateKey: string): boolean {
  const { scheduleType, scheduleConfig } = habit;
  switch (scheduleType) {
    case 'WEEKDAYS': {
      const days = scheduleConfig.weekdays ?? [1, 2, 3, 4, 5];
      return days.includes(getIsoWeekday(dateKey));
    }
    case 'EVERY_X_DAYS': {
      const interval = Math.max(2, Math.round(scheduleConfig.intervalDays ?? 2));
      const anchor = scheduleConfig.anchorDate ?? habit.createdAt.slice(0, 10);
      const diff = diffCalendarDays(anchor, dateKey);
      return diff >= 0 ? diff % interval === 0 : ((diff % interval) + interval) % interval === 0;
    }
    case 'DAILY':
    case 'WEEKLY_QUOTA':
    case 'MONTHLY_QUOTA':
    default:
      return true;
  }
}

export function evaluateLogStatus(habit: Habit, value: number): LogStatus {
  const safeVal = Math.max(0, value);

  if (habit.type === 'QUIT') {
    if (habit.quitSubmode === 'ABSTAIN') {
      return safeVal === 0 ? 'DONE' : 'MISSED';
    }
    // MAX_LIMIT: <= targetValue is DONE, <= targetValue + graceLimit is GRACE, else MISSED
    if (safeVal <= habit.targetValue) {
      return 'DONE';
    }
    const grace = habit.graceLimit ?? 0;
    if (grace > 0 && safeVal <= habit.targetValue + grace) {
      return 'GRACE';
    }
    return 'MISSED';
  }

  // BUILD modes
  const target = Math.max(0.0001, habit.targetValue);
  if (safeVal <= 0) {
    return 'MISSED';
  }
  if (habit.trackingMode === 'BINARY') {
    return safeVal >= 1 ? 'DONE' : 'MISSED';
  }
  if (safeVal >= target) {
    return 'DONE';
  }
  if (habit.minViableGoal !== null && habit.minViableGoal > 0 && safeVal >= habit.minViableGoal) {
    return 'PARTIAL';
  }
  return 'PARTIAL';
}

export function computeLedCellState(
  habit: Habit,
  log: HabitLog | null | undefined
): LedCellState {
  if (!log) {
    return { level: 0, kind: 'EMPTY', opacity: 0 };
  }
  if (log.status === 'FROZEN') {
    return { level: 0, kind: 'FROZEN', opacity: 0 };
  }
  if (log.status === 'GRACE') {
    return { level: 2, kind: 'GRACE', opacity: 0.72 };
  }
  if (log.status === 'MISSED') {
    if (log.missReason || (log.note && log.note.trim().length > 0)) {
      return { level: 0, kind: 'MISSED_REASON', opacity: 0 };
    }
    return { level: 0, kind: 'EMPTY', opacity: 0 };
  }

  if (habit.type === 'QUIT') {
    if (log.status === 'DONE') {
      if (habit.quitSubmode === 'MAX_LIMIT' && habit.targetValue > 0 && log.value > 0) {
        const usageRatio = log.value / habit.targetValue;
        // More quota consumed = slightly dimmer intensity; clean = bright
        if (usageRatio <= 0.35) {
          return { level: 3, kind: 'LIT', opacity: 1 };
        }
        if (usageRatio <= 0.75) {
          return { level: 2, kind: 'LIT', opacity: 0.75 };
        }
        return { level: 1, kind: 'LIT', opacity: 0.48 };
      }
      return { level: 3, kind: 'LIT', opacity: 1 };
    }
  }

  const target = Math.max(0.0001, habit.targetValue);
  const ratio = log.value / target;
  const badDayMet =
    habit.minViableGoal !== null && habit.minViableGoal > 0 && log.value >= habit.minViableGoal;

  if (log.status === 'DONE' || ratio >= 1) {
    return { level: 3, kind: 'LIT', opacity: 1 };
  }
  if (ratio >= 0.5 || badDayMet) {
    return { level: 2, kind: 'LIT', opacity: 0.65 };
  }
  if (log.value > 0) {
    return { level: 1, kind: 'LIT', opacity: 0.3 };
  }
  return { level: 0, kind: 'EMPTY', opacity: 0 };
}

function isQualifyingLog(log: HabitLog | undefined, partialCountsForStreak: boolean): boolean {
  if (!log) {
    return false;
  }
  if (log.status === 'DONE' || log.status === 'FROZEN') {
    return true;
  }
  if (partialCountsForStreak && (log.status === 'PARTIAL' || log.status === 'GRACE')) {
    return true;
  }
  return false;
}

export function calculateHabitTelemetry(
  habit: Habit,
  logs: readonly HabitLog[],
  todayKey: string,
  options: { partialCountsForStreak?: boolean } = {}
): HabitTelemetry {
  const partialCounts = options.partialCountsForStreak ?? false;
  const byDate = new Map<string, HabitLog>();
  let totalValue = 0;
  let activeDays = 0;
  let frozenCount = 0;
  let completedDays = 0;

  for (const log of logs) {
    if (log.date > todayKey) {
      continue;
    }
    byDate.set(log.date, log);
    if (log.status === 'FROZEN') {
      frozenCount += 1;
    } else if (log.status === 'DONE') {
      completedDays += 1;
      activeDays += 1;
      totalValue += log.value;
    } else if (log.status === 'PARTIAL' || log.status === 'GRACE') {
      activeDays += 1;
      totalValue += log.value;
    }
  }

  // 30-day completion rate on scheduled days
  let scheduled30 = 0;
  let done30 = 0;
  for (let i = 0; i < 30; i += 1) {
    const dk = addDaysKey(todayKey, -i);
    if (isScheduledDay(habit, dk)) {
      scheduled30 += 1;
      if (isQualifyingLog(byDate.get(dk), partialCounts)) {
        done30 += 1;
      }
    }
  }
  const rate30d = scheduled30 > 0 ? Math.min(100, Math.round((done30 / scheduled30) * 100)) : 0;

  // Quota schedules (WEEKLY_QUOTA / MONTHLY_QUOTA) evaluate period buckets
  if (habit.scheduleType === 'WEEKLY_QUOTA' || habit.scheduleType === 'MONTHLY_QUOTA') {
    const isWeekly = habit.scheduleType === 'WEEKLY_QUOTA';
    const quota = Math.max(
      1,
      isWeekly ? (habit.scheduleConfig.weeklyQuota ?? 3) : (habit.scheduleConfig.monthlyQuota ?? 12)
    );
    const bucketCounts = new Map<string, number>();
    for (const log of byDate.values()) {
      if (log.status === 'DONE' || (partialCounts && log.status === 'PARTIAL')) {
        const key = isWeekly ? getIsoWeekKey(log.date) : getMonthKey(log.date);
        bucketCounts.set(key, (bucketCounts.get(key) ?? 0) + 1);
      }
    }

    const sortedKeys = [...bucketCounts.keys()].sort();
    let best = 0;
    let run = 0;
    for (const key of sortedKeys) {
      const c = bucketCounts.get(key) ?? 0;
      if (c >= quota) {
        run += c;
        if (run > best) {
          best = run;
        }
      } else {
        if (run + c > best) {
          best = run + c;
        }
        run = 0;
      }
    }

    const currentBucket = isWeekly ? getIsoWeekKey(todayKey) : getMonthKey(todayKey);
    let current = bucketCounts.get(currentBucket) ?? 0;
    let cursorDate = addDaysKey(todayKey, isWeekly ? -7 : -31);
    const visited = new Set<string>([currentBucket]);
    for (let i = 0; i < 60; i += 1) {
      const bk = isWeekly ? getIsoWeekKey(cursorDate) : getMonthKey(cursorDate);
      if (visited.has(bk)) {
        cursorDate = addDaysKey(cursorDate, isWeekly ? -7 : -15);
        continue;
      }
      visited.add(bk);
      const count = bucketCounts.get(bk) ?? 0;
      if (count >= quota) {
        current += count;
        cursorDate = addDaysKey(cursorDate, isWeekly ? -7 : -28);
      } else {
        break;
      }
    }

    return {
      currentStreak: current,
      bestStreak: Math.max(best, current),
      rate30d,
      totalValue,
      activeDays,
      frozenCount,
      completedDays,
    };
  }

  // Day-by-day scheduled streak (handles DAILY, WEEKDAYS, EVERY_X_DAYS cleanly)
  const oldestDate =
    logs.length > 0
      ? [...logs].map((l) => l.date).sort()[0] ?? todayKey
      : todayKey;
  const maxSpan = Math.min(400, Math.max(30, diffCalendarDays(oldestDate, todayKey) + 1));

  // Best streak forward scan over scheduled days only (rest days never break streak)
  let bestStreak = 0;
  let run = 0;
  for (let offset = maxSpan - 1; offset >= 0; offset -= 1) {
    const dk = addDaysKey(todayKey, -offset);
    if (!isScheduledDay(habit, dk)) {
      continue;
    }
    const log = byDate.get(dk);
    if (isQualifyingLog(log, partialCounts)) {
      run += log?.status === 'FROZEN' ? 0 : 1;
      if (run > bestStreak) {
        bestStreak = run;
      }
    } else if (offset > 0) {
      run = 0;
    }
  }

  // Current streak backward scan (if today is scheduled and not logged yet, start from previous scheduled day)
  let currentStreak = 0;
  let startedFromTodayOrPast = false;
  for (let offset = 0; offset < maxSpan; offset += 1) {
    const dk = addDaysKey(todayKey, -offset);
    if (!isScheduledDay(habit, dk)) {
      continue;
    }
    const log = byDate.get(dk);
    if (isQualifyingLog(log, partialCounts)) {
      startedFromTodayOrPast = true;
      if (log?.status !== 'FROZEN') {
        currentStreak += 1;
      }
    } else if (offset === 0 && !startedFromTodayOrPast) {
      // Allow today to still be open without wiping yesterday's streak
      continue;
    } else {
      break;
    }
  }

  return {
    currentStreak,
    bestStreak: Math.max(bestStreak, currentStreak),
    rate30d,
    totalValue,
    activeDays,
    frozenCount,
    completedDays,
  };
}
