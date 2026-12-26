import { buildCalendarYearGrid, type CalendarMonthHeader } from './dates';

export type HeatmapIntensityLevel = 0 | 1 | 2 | 3 | 4;

export interface HabitLogSummary {
  dateKey: string;
  durationMinutes: number;
}

export interface HeatmapCellData {
  col: number;
  row: number;
  dateKey: string | null;
  minutes: number;
  level: HeatmapIntensityLevel;
  isPadding: boolean;
  isToday: boolean;
}

export interface HabitHeatmapData {
  year: number;
  columns: number;
  cells: HeatmapCellData[];
  monthHeaders: CalendarMonthHeader[];
  totalMinutesInYear: number;
  todayMinutes: number;
}

export function computeIntensityLevel(
  durationMinutes: number,
  targetMinutesPerDay: number
): HeatmapIntensityLevel {
  if (durationMinutes <= 0) {
    return 0;
  }
  const safeTarget = Math.max(1, targetMinutesPerDay);
  const ratio = durationMinutes / safeTarget;
  if (ratio >= 1) {
    return 4;
  }
  if (ratio >= 0.7) {
    return 3;
  }
  if (ratio >= 0.4) {
    return 2;
  }
  return 1;
}

export function buildHabitHeatmapData(input: {
  year: number;
  todayKey: string;
  targetMinutesPerDay: number;
  logs: readonly HabitLogSummary[];
}): HabitHeatmapData {
  const yearPrefix = `${input.year}-`;
  const minutesByDate = new Map<string, number>();
  let totalMinutesInYear = 0;

  for (const log of input.logs) {
    if (!log.dateKey.startsWith(yearPrefix) || log.durationMinutes <= 0) {
      continue;
    }
    const prev = minutesByDate.get(log.dateKey) ?? 0;
    minutesByDate.set(log.dateKey, prev + log.durationMinutes);
    totalMinutesInYear += log.durationMinutes;
  }

  const grid = buildCalendarYearGrid(input.year);
  const cells: HeatmapCellData[] = grid.cells.map((cell) => {
    if (cell.isPadding || !cell.dateKey) {
      return {
        col: cell.col,
        row: cell.row,
        dateKey: null,
        minutes: 0,
        level: 0,
        isPadding: true,
        isToday: false,
      };
    }

    const minutes = minutesByDate.get(cell.dateKey) ?? 0;
    return {
      col: cell.col,
      row: cell.row,
      dateKey: cell.dateKey,
      minutes,
      level: computeIntensityLevel(minutes, input.targetMinutesPerDay),
      isPadding: false,
      isToday: cell.dateKey === input.todayKey,
    };
  });

  return {
    year: input.year,
    columns: grid.columns,
    cells,
    monthHeaders: grid.monthHeaders,
    totalMinutesInYear,
    todayMinutes: minutesByDate.get(input.todayKey) ?? 0,
  };
}

export function formatTotalDuration(totalMinutes: number): string {
  const safeMinutes = Math.max(0, Math.floor(totalMinutes));
  if (safeMinutes < 60) {
    return `${safeMinutes}m`;
  }
  const hours = Math.floor(safeMinutes / 60);
  const mins = safeMinutes % 60;
  return `${hours}h ${mins}m`;
}
