import { addDays, startOfISOWeek, subDays, subWeeks } from 'date-fns';
import { diffCalendarDays, getIsoWeekKey, parseDateKey, toLocalDateKey } from './dates';

export interface StreakEvaluationInput {
  completedDateKeys: readonly string[];
  shieldedDateKeys: readonly string[];
  targetDaysPerWeek: number; // 1..7
  todayKey: string;
}

export interface StreakEvaluationResult {
  currentStreak: number;
  longestStreak: number;
  isAtRiskToday: boolean;
  completedToday: boolean;
}

function evaluateDailyStreak(
  activeSet: ReadonlySet<string>,
  todayKey: string
): StreakEvaluationResult {
  const todayDate = parseDateKey(todayKey);
  const completedToday = activeSet.has(todayKey);
  const yesterdayKey = toLocalDateKey(subDays(todayDate, 1));

  let currentStreak = 0;
  let cursor = completedToday ? todayDate : parseDateKey(yesterdayKey);

  if (completedToday || activeSet.has(yesterdayKey)) {
    while (activeSet.has(toLocalDateKey(cursor))) {
      currentStreak += 1;
      cursor = subDays(cursor, 1);
    }
  }

  const sorted = [...activeSet].sort();
  let longestStreak = currentStreak;
  let run = 0;
  let prevKey: string | null = null;

  for (const key of sorted) {
    if (prevKey && diffCalendarDays(prevKey, key) === 1) {
      run += 1;
    } else {
      run = 1;
    }
    if (run > longestStreak) {
      longestStreak = run;
    }
    prevKey = key;
  }

  return {
    currentStreak,
    longestStreak,
    isAtRiskToday: !completedToday && currentStreak > 0,
    completedToday,
  };
}

function evaluateWeeklyStreak(
  activeSet: ReadonlySet<string>,
  targetDaysPerWeek: number,
  todayKey: string
): StreakEvaluationResult {
  const safeTarget = Math.max(1, Math.min(6, targetDaysPerWeek));
  const countsByWeek = new Map<string, number>();

  for (const key of activeSet) {
    if (key > todayKey) {
      continue;
    }
    const wk = getIsoWeekKey(key);
    countsByWeek.set(wk, (countsByWeek.get(wk) ?? 0) + 1);
  }

  const todayDate = parseDateKey(todayKey);
  const currentWeekStart = startOfISOWeek(todayDate);
  const currentWeekKey = getIsoWeekKey(todayKey);
  const currentWeekCount = countsByWeek.get(currentWeekKey) ?? 0;

  let currentStreak = currentWeekCount;
  let cursorWeekStart = subWeeks(currentWeekStart, 1);

  for (let i = 0; i < 260; i += 1) {
    const wk = getIsoWeekKey(toLocalDateKey(cursorWeekStart));
    const count = countsByWeek.get(wk) ?? 0;
    if (count >= safeTarget) {
      currentStreak += count;
      cursorWeekStart = subWeeks(cursorWeekStart, 1);
    } else {
      break;
    }
  }

  // Compute longest streak across all recorded weeks
  const allDates = [...activeSet].sort();
  let longestStreak = currentStreak;
  if (allDates.length > 0) {
    const firstDate = parseDateKey(allDates[0]!);
    const lastDate = parseDateKey(allDates[allDates.length - 1]!);
    let wkCursor = startOfISOWeek(firstDate);
    const endWk = startOfISOWeek(lastDate);
    let rolling = 0;

    while (wkCursor <= endWk) {
      const wkKey = getIsoWeekKey(toLocalDateKey(wkCursor));
      const count = countsByWeek.get(wkKey) ?? 0;
      if (count >= safeTarget) {
        rolling += count;
        if (rolling > longestStreak) {
          longestStreak = rolling;
        }
      } else {
        if (rolling + count > longestStreak) {
          longestStreak = rolling + count;
        }
        rolling = 0;
      }
      wkCursor = addDays(wkCursor, 7);
    }
  }

  const completedToday = activeSet.has(todayKey);
  return {
    currentStreak,
    longestStreak,
    isAtRiskToday: !completedToday && currentWeekCount < safeTarget,
    completedToday,
  };
}

export function evaluateHabitStreak(input: StreakEvaluationInput): StreakEvaluationResult {
  const activeSet = new Set<string>([
    ...input.completedDateKeys,
    ...input.shieldedDateKeys,
  ]);

  if (input.targetDaysPerWeek >= 7) {
    return evaluateDailyStreak(activeSet, input.todayKey);
  }
  return evaluateWeeklyStreak(activeSet, input.targetDaysPerWeek, input.todayKey);
}

export interface StreakRescueEligibility {
  eligible: boolean;
  missedDateKey: string | null;
  rescuableStreak: number;
}

export function isEligibleForStreakRescue(
  input: StreakEvaluationInput
): StreakRescueEligibility {
  const activeSet = new Set<string>([
    ...input.completedDateKeys,
    ...input.shieldedDateKeys,
  ]);

  const todayDate = parseDateKey(input.todayKey);
  const yesterdayKey = toLocalDateKey(subDays(todayDate, 1));
  const twoDaysAgoKey = toLocalDateKey(subDays(todayDate, 2));

  if (activeSet.has(yesterdayKey)) {
    return { eligible: false, missedDateKey: null, rescuableStreak: 0 };
  }

  if (!activeSet.has(twoDaysAgoKey)) {
    return { eligible: false, missedDateKey: null, rescuableStreak: 0 };
  }

  const priorEval = evaluateHabitStreak({
    completedDateKeys: input.completedDateKeys,
    shieldedDateKeys: input.shieldedDateKeys,
    targetDaysPerWeek: input.targetDaysPerWeek,
    todayKey: twoDaysAgoKey,
  });

  if (priorEval.currentStreak <= 0) {
    return { eligible: false, missedDateKey: null, rescuableStreak: 0 };
  }

  return {
    eligible: true,
    missedDateKey: yesterdayKey,
    rescuableStreak: priorEval.currentStreak,
  };
}

export function isEligibleForPhoenixComeback(
  lastActiveDateKey: string | null,
  todayKey: string
): boolean {
  if (!lastActiveDateKey) {
    return false;
  }
  // 3+ missed days means gap between last active day and today is >= 4 calendar days
  return diffCalendarDays(lastActiveDateKey, todayKey) >= 4;
}
