import { diffCalendarDays } from './dates';

export interface HourlyBucket {
  hour: number; // 0..23
  minutes: number;
  ratio: number; // 0..1 relative to peak hour
}

export interface HourlyProductivityMatrix {
  buckets: HourlyBucket[];
  peakHour: number | null;
  peakMinutes: number;
}

export function buildHourlyProductivityMatrix(
  logs: readonly { createdAt: string; durationMinutes: number }[]
): HourlyProductivityMatrix {
  const totals = new Array<number>(24).fill(0);

  for (const log of logs) {
    if (log.durationMinutes <= 0) {
      continue;
    }
    const date = new Date(log.createdAt);
    if (Number.isNaN(date.getTime())) {
      continue;
    }
    const hour = date.getHours();
    totals[hour] = (totals[hour] ?? 0) + log.durationMinutes;
  }

  let peakHour: number | null = null;
  let peakMinutes = 0;

  for (let h = 0; h < 24; h += 1) {
    const mins = totals[h] ?? 0;
    if (mins > peakMinutes) {
      peakMinutes = mins;
      peakHour = h;
    }
  }

  const buckets: HourlyBucket[] = totals.map((minutes, hour) => ({
    hour,
    minutes,
    ratio: peakMinutes > 0 ? minutes / peakMinutes : 0,
  }));

  return {
    buckets,
    peakHour,
    peakMinutes,
  };
}

export interface WeeklySummary {
  totalMinutes: number;
  totalXp: number;
  totalCoins: number;
  activeDays: number;
  avgMinutesPerActiveDay: number;
}

export function buildWeeklySummary(input: {
  todayKey: string;
  logs: readonly {
    dateKey: string;
    durationMinutes: number;
    xpEarned: number;
    coinsEarned: number;
  }[];
}): WeeklySummary {
  let totalMinutes = 0;
  let totalXp = 0;
  let totalCoins = 0;
  const activeDates = new Set<string>();

  for (const log of input.logs) {
    const diff = diffCalendarDays(log.dateKey, input.todayKey);
    if (diff < 0 || diff > 6) {
      continue;
    }
    totalMinutes += log.durationMinutes;
    totalXp += log.xpEarned;
    totalCoins += log.coinsEarned;
    if (log.durationMinutes > 0) {
      activeDates.add(log.dateKey);
    }
  }

  const activeDays = activeDates.size;
  return {
    totalMinutes,
    totalXp,
    totalCoins,
    activeDays,
    avgMinutesPerActiveDay: activeDays > 0 ? Math.round(totalMinutes / activeDays) : 0,
  };
}

export interface ExportLogRow {
  dateKey: string;
  habitName: string;
  durationMinutes: number;
  xpEarned: number;
  coinsEarned: number;
  source: string;
}

function escapeCsvField(value: string): string {
  if (value.includes(',') || value.includes('"') || value.includes('\n')) {
    return `"${value.replaceAll('"', '""')}"`;
  }
  return value;
}

export function serializeExportCsv(rows: readonly ExportLogRow[]): string {
  const header = 'date_key,habit_name,duration_minutes,xp_earned,coins_earned,source';
  const lines = rows.map((row) =>
    [
      row.dateKey,
      escapeCsvField(row.habitName),
      String(row.durationMinutes),
      String(row.xpEarned),
      String(row.coinsEarned),
      row.source,
    ].join(',')
  );
  return [header, ...lines].join('\n');
}

export function serializeExportJson(payload: {
  exportedAt: string;
  habits: readonly unknown[];
  logs: readonly unknown[];
}): string {
  return JSON.stringify(
    {
      version: 1,
      exportedAt: payload.exportedAt,
      habits: payload.habits,
      logs: payload.logs,
    },
    null,
    2
  );
}
