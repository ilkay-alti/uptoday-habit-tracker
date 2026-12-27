import type { Habit, HabitLog } from '@/data/types';
import { addDaysKey, getIsoWeekday } from './dateUtils';
import { isScheduledDay } from './streakEngine';

export interface MonthlyCompletionPoint {
  monthIndex: number; // 0..11
  count: number;
}

export function computeMonthlyCompletions(
  logs: readonly HabitLog[],
  year: number,
  habitId?: string
): MonthlyCompletionPoint[] {
  const counts = Array.from({ length: 12 }, () => 0);
  const yearPrefix = `${year}-`;

  for (const log of logs) {
    if (habitId && log.habitId !== habitId) continue;
    if (!log.date.startsWith(yearPrefix)) continue;
    if (log.status !== 'DONE') continue;
    const monthNum = Number.parseInt(log.date.slice(5, 7), 10);
    if (monthNum >= 1 && monthNum <= 12) {
      counts[monthNum - 1] = (counts[monthNum - 1] ?? 0) + 1;
    }
  }

  return counts.map((count, monthIndex) => ({ monthIndex, count }));
}

export interface WeekdayStatPoint {
  isoWeekday: number; // 1=Mon..7=Sun
  done: number;
  scheduled: number;
  percent: number;
}

export function computeWeekdayConsistency(
  habits: readonly Habit[],
  logs: readonly HabitLog[],
  periodDays: number,
  todayKey: string
): WeekdayStatPoint[] {
  const active = habits.filter((h) => !h.archived);
  const doneByHabitDate = new Set<string>();

  for (const log of logs) {
    if (log.status === 'DONE' || log.status === 'FROZEN') {
      doneByHabitDate.add(`${log.habitId}|${log.date}`);
    }
  }

  const buckets = Array.from({ length: 7 }, (_, i) => ({
    isoWeekday: i + 1,
    done: 0,
    scheduled: 0,
  }));

  for (let i = 0; i < periodDays; i += 1) {
    const dk = addDaysKey(todayKey, -i);
    const idx = getIsoWeekday(dk) - 1;
    const bucket = buckets[idx];
    if (!bucket) continue;

    for (const h of active) {
      if (isScheduledDay(h, dk)) {
        bucket.scheduled += 1;
        if (doneByHabitDate.has(`${h.id}|${dk}`)) {
          bucket.done += 1;
        }
      }
    }
  }

  return buckets.map((b) => ({
    ...b,
    percent: b.scheduled > 0 ? Math.round((b.done / b.scheduled) * 100) : 0,
  }));
}

export type TimeOfDayKey = 'morning' | 'afternoon' | 'evening' | 'night';

export interface TimeOfDayPoint {
  key: TimeOfDayKey;
  count: number;
  percent: number;
}

export function computeTimeOfDayDistribution(
  logs: readonly HabitLog[],
  periodDays: number,
  todayKey: string
): TimeOfDayPoint[] {
  const startKey = addDaysKey(todayKey, -(periodDays - 1));
  const counts: Record<TimeOfDayKey, number> = {
    morning: 0,
    afternoon: 0,
    evening: 0,
    night: 0,
  };
  let total = 0;

  for (const log of logs) {
    if (log.date < startKey || log.date > todayKey) continue;
    if (log.status !== 'DONE' && log.status !== 'PARTIAL') continue;
    const dt = new Date(log.updatedAt);
    if (Number.isNaN(dt.getTime())) continue;
    const hr = dt.getHours();
    if (hr >= 5 && hr <= 11) {
      counts.morning += 1;
    } else if (hr >= 12 && hr <= 16) {
      counts.afternoon += 1;
    } else if (hr >= 17 && hr <= 21) {
      counts.evening += 1;
    } else {
      counts.night += 1;
    }
    total += 1;
  }

  const order: TimeOfDayKey[] = ['morning', 'afternoon', 'evening', 'night'];
  return order.map((key) => ({
    key,
    count: counts[key],
    percent: total > 0 ? Math.round((counts[key] / total) * 100) : 0,
  }));
}
