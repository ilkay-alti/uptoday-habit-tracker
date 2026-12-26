import {
  differenceInCalendarDays,
  eachDayOfInterval,
  format,
  getISODay,
  getISOWeek,
  getISOWeekYear,
  parse,
} from 'date-fns';

const DATE_KEY_FORMAT = 'yyyy-MM-dd';

export function toLocalDateKey(date: Date = new Date()): string {
  return format(date, DATE_KEY_FORMAT);
}

export function parseDateKey(dateKey: string): Date {
  return parse(dateKey, DATE_KEY_FORMAT, new Date(2000, 0, 1));
}

export function diffCalendarDays(fromKey: string, toKey: string): number {
  return differenceInCalendarDays(parseDateKey(toKey), parseDateKey(fromKey));
}

export function getIsoWeekKey(dateKey: string): string {
  const date = parseDateKey(dateKey);
  const weekYear = getISOWeekYear(date);
  const week = String(getISOWeek(date)).padStart(2, '0');
  return `${weekYear}-W${week}`;
}

export function getCalendarYearDates(year: number): string[] {
  const start = new Date(year, 0, 1);
  const end = new Date(year, 11, 31);
  return eachDayOfInterval({ start, end }).map((day) => toLocalDateKey(day));
}

export interface CalendarGridCell {
  col: number;
  row: number; // 0 = Mon .. 6 = Sun
  dateKey: string | null;
  monthIndex: number | null; // 0 = Jan .. 11 = Dec
  isPadding: boolean;
}

export interface CalendarMonthHeader {
  monthIndex: number; // 0..11
  col: number;
}

export interface CalendarYearGrid {
  year: number;
  columns: number;
  cells: CalendarGridCell[];
  monthHeaders: CalendarMonthHeader[];
}

export function buildCalendarYearGrid(year: number): CalendarYearGrid {
  const jan1 = new Date(year, 0, 1);
  const dec31 = new Date(year, 11, 31);
  const days = eachDayOfInterval({ start: jan1, end: dec31 });

  // getISODay: Mon=1 .. Sun=7 => rowIndex: Mon=0 .. Sun=6
  const leadingPadding = getISODay(jan1) - 1;
  const totalSlots = leadingPadding + days.length;
  const columns = Math.ceil(totalSlots / 7);
  const paddedTotal = columns * 7;

  const cells: CalendarGridCell[] = [];
  const seenMonths = new Set<number>();
  const monthHeaders: CalendarMonthHeader[] = [];

  for (let slot = 0; slot < paddedTotal; slot += 1) {
    const col = Math.floor(slot / 7);
    const row = slot % 7;
    const dayIndex = slot - leadingPadding;

    if (dayIndex < 0 || dayIndex >= days.length) {
      cells.push({
        col,
        row,
        dateKey: null,
        monthIndex: null,
        isPadding: true,
      });
      continue;
    }

    const day = days[dayIndex];
    if (!day) {
      continue;
    }
    const monthIndex = day.getMonth();
    const dateKey = toLocalDateKey(day);

    if (!seenMonths.has(monthIndex)) {
      seenMonths.add(monthIndex);
      monthHeaders.push({ monthIndex, col });
    }

    cells.push({
      col,
      row,
      dateKey,
      monthIndex,
      isPadding: false,
    });
  }

  return {
    year,
    columns,
    cells,
    monthHeaders,
  };
}
