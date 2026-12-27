import type { Habit, HabitLog, MissReasonTag } from '@/data/types';
import { addDaysKey, getIsoWeekday } from './dateUtils';
import { isScheduledDay } from './streakEngine';

export interface WeeklyBar {
  label: string;
  percent: number;
  done: number;
  scheduled: number;
}

export interface ConsistencyReport {
  scorePercent: number;
  deltaPercent: number;
  activeDays: number;
  totalMinutesLogged: number;
  weeklyBars: WeeklyBar[];
}

export function computeConsistencyReport(
  habits: readonly Habit[],
  logs: readonly HabitLog[],
  periodDays: number,
  todayKey: string
): ConsistencyReport {
  const activeHabits = habits.filter((h) => !h.archived);
  const byHabitDate = new Map<string, HabitLog>();
  const activeDaySet = new Set<string>();
  let totalMinutesLogged = 0;

  const habitMap = new Map(activeHabits.map((h) => [h.id, h]));

  for (const log of logs) {
    if (log.date > todayKey) continue;
    byHabitDate.set(`${log.habitId}|${log.date}`, log);

    const h = habitMap.get(log.habitId);
    if (!h) continue;

    if (log.date >= addDaysKey(todayKey, -(periodDays - 1))) {
      if (log.status === 'DONE' || log.status === 'PARTIAL' || log.status === 'GRACE') {
        activeDaySet.add(log.date);
        if (h.trackingMode === 'DURATION' && h.type === 'BUILD') {
          totalMinutesLogged += log.value;
        }
      }
    }
  }

  const calcWindowRate = (endOffset: number, days: number) => {
    let sched = 0;
    let done = 0;
    for (let i = 0; i < days; i += 1) {
      const dk = addDaysKey(todayKey, -(endOffset + i));
      for (const h of activeHabits) {
        if (isScheduledDay(h, dk)) {
          sched += 1;
          const l = byHabitDate.get(`${h.id}|${dk}`);
          if (l && (l.status === 'DONE' || l.status === 'FROZEN')) {
            done += 1;
          }
        }
      }
    }
    return {
      done,
      sched,
      percent: sched > 0 ? Math.round((done / sched) * 100) : 0,
    };
  };

  const current = calcWindowRate(0, periodDays);
  const previous = calcWindowRate(periodDays, periodDays);

  // 5-week varied bar chart (W1 oldest .. W5 newest) computed directly from real logs
  const bucketSpanDays = periodDays >= 365 ? 70 : periodDays >= 90 ? 18 : 7;
  const weeklyBars: WeeklyBar[] = [];
  for (let w = 0; w < 5; w += 1) {
    const endOffset = (4 - w) * bucketSpanDays;
    const stats = calcWindowRate(endOffset, bucketSpanDays);
    weeklyBars.push({
      label: `W${w + 1}`,
      percent: stats.percent,
      done: stats.done,
      scheduled: stats.sched,
    });
  }

  return {
    scorePercent: current.percent,
    deltaPercent: current.percent - previous.percent,
    activeDays: activeDaySet.size,
    totalMinutesLogged: Math.round(totalMinutesLogged),
    weeklyBars,
  };
}

export interface FrictionReasonStat {
  reason: MissReasonTag;
  count: number;
  percent: number;
}

export interface FrictionSuggestion {
  habitId: string;
  habitTitle: string;
  isoWeekday: number;
  reason: MissReasonTag;
  dropPercent: number;
  suggestedTimeHhmm: string;
}

export interface FrictionBreakdown {
  totalTagged: number;
  reasons: FrictionReasonStat[];
  topSuggestion: FrictionSuggestion | null;
}

export function computeFrictionBreakdown(
  habits: readonly Habit[],
  logs: readonly HabitLog[],
  periodDays: number,
  todayKey: string
): FrictionBreakdown {
  const startKey = addDaysKey(todayKey, -(periodDays - 1));
  const habitMap = new Map(habits.filter((h) => !h.archived).map((h) => [h.id, h]));

  const reasonCounts = new Map<MissReasonTag, number>();
  let totalTagged = 0;

  // Group misses by habit|weekday|reason
  const cluster = new Map<string, { habitId: string; weekday: number; reason: MissReasonTag; count: number }>();

  for (const log of logs) {
    if (log.date < startKey || log.date > todayKey) continue;
    if (!habitMap.has(log.habitId)) continue;
    if (log.status === 'MISSED' && log.missReason) {
      totalTagged += 1;
      reasonCounts.set(log.missReason, (reasonCounts.get(log.missReason) ?? 0) + 1);

      const weekday = getIsoWeekday(log.date);
      const ck = `${log.habitId}|${weekday}|${log.missReason}`;
      const prev = cluster.get(ck);
      if (prev) {
        prev.count += 1;
      } else {
        cluster.set(ck, {
          habitId: log.habitId,
          weekday,
          reason: log.missReason,
          count: 1,
        });
      }
    }
  }

  const reasons: FrictionReasonStat[] = [...reasonCounts.entries()]
    .map(([reason, count]) => ({
      reason,
      count,
      percent: totalTagged > 0 ? Math.round((count / totalTagged) * 100) : 0,
    }))
    .sort((a, b) => b.count - a.count);

  let topSuggestion: FrictionSuggestion | null = null;
  const topCluster = [...cluster.values()].sort((a, b) => b.count - a.count)[0];
  if (topCluster) {
    const habit = habitMap.get(topCluster.habitId);
    if (habit) {
      const sameWeekdayLogs = logs.filter(
        (l) =>
          l.habitId === habit.id &&
          l.date >= startKey &&
          l.date <= todayKey &&
          getIsoWeekday(l.date) === topCluster.weekday
      );
      const missedOnWeekday = sameWeekdayLogs.filter((l) => l.status === 'MISSED').length;
      const dropPercent =
        sameWeekdayLogs.length > 0
          ? Math.round((missedOnWeekday / sameWeekdayLogs.length) * 100)
          : 50;
      const suggestedTimeHhmm =
        topCluster.reason === 'TIRED' || topCluster.reason === 'LOW_ENERGY'
          ? '09:00'
          : topCluster.reason === 'FORGOT'
            ? '12:30'
            : '18:00';

      topSuggestion = {
        habitId: habit.id,
        habitTitle: habit.title,
        isoWeekday: topCluster.weekday,
        reason: topCluster.reason,
        dropPercent,
        suggestedTimeHhmm,
      };
    }
  }

  return { totalTagged, reasons, topSuggestion };
}

export interface CrossHabitCorrelation {
  sourceHabitId: string;
  sourceTitle: string;
  targetHabitId: string;
  targetTitle: string;
  deltaPercent: number;
  sampleDays: number;
}

export function computeCrossHabitCorrelations(
  habits: readonly Habit[],
  logs: readonly HabitLog[],
  periodDays: number,
  todayKey: string,
  minSamples = 6
): CrossHabitCorrelation[] {
  const active = habits.filter((h) => !h.archived);
  if (active.length < 2) return [];

  const doneByHabit = new Map<string, Set<string>>();
  const startKey = addDaysKey(todayKey, -(periodDays - 1));

  for (const h of active) {
    doneByHabit.set(h.id, new Set());
  }
  for (const log of logs) {
    if (log.date < startKey || log.date > todayKey) continue;
    if (log.status === 'DONE' || log.status === 'FROZEN') {
      doneByHabit.get(log.habitId)?.add(log.date);
    }
  }

  const dates: string[] = [];
  for (let i = 0; i < periodDays; i += 1) {
    dates.push(addDaysKey(todayKey, -i));
  }

  const pairs: CrossHabitCorrelation[] = [];

  for (let i = 0; i < active.length; i += 1) {
    for (let j = 0; j < active.length; j += 1) {
      if (i === j) continue;
      const a = active[i]!;
      const b = active[j]!;
      const aDoneSet = doneByHabit.get(a.id)!;
      const bDoneSet = doneByHabit.get(b.id)!;

      let aDoneDays = 0;
      let aNotDoneDays = 0;
      let bWhenADone = 0;
      let bWhenANot = 0;

      for (const dk of dates) {
        if (!isScheduledDay(a, dk) || !isScheduledDay(b, dk)) continue;
        const aDone = aDoneSet.has(dk);
        const bDone = bDoneSet.has(dk);
        if (aDone) {
          aDoneDays += 1;
          if (bDone) bWhenADone += 1;
        } else {
          aNotDoneDays += 1;
          if (bDone) bWhenANot += 1;
        }
      }

      if (aDoneDays < 2 || aNotDoneDays < 2 || aDoneDays + aNotDoneDays < minSamples) {
        continue;
      }

      const pGiven = bWhenADone / aDoneDays;
      const pNot = bWhenANot / aNotDoneDays;
      const deltaPercent = Math.round((pGiven - pNot) * 100);

      if (deltaPercent >= 15) {
        pairs.push({
          sourceHabitId: a.id,
          sourceTitle: a.title,
          targetHabitId: b.id,
          targetTitle: b.title,
          deltaPercent,
          sampleDays: aDoneDays + aNotDoneDays,
        });
      }
    }
  }

  return pairs.sort((x, y) => y.deltaPercent - x.deltaPercent).slice(0, 4);
}
