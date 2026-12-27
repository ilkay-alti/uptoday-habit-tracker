import {
  addDays,
  differenceInCalendarDays,
  endOfMonth,
  format,
  getISODay,
  getISOWeek,
  getISOWeekYear,
  parse,
  startOfISOWeek,
  startOfMonth,
  subWeeks,
} from 'date-fns';

const DATE_FORMAT = 'yyyy-MM-dd';

export function toDateKey(date: Date = new Date()): string {
  return format(date, DATE_FORMAT);
}

export function parseDateKey(dateKey: string): Date {
  return parse(dateKey, DATE_FORMAT, new Date(2026, 0, 1));
}

export function addDaysKey(dateKey: string, delta: number): string {
  return toDateKey(addDays(parseDateKey(dateKey), delta));
}

export function diffCalendarDays(fromKey: string, toKey: string): number {
  return differenceInCalendarDays(parseDateKey(toKey), parseDateKey(fromKey));
}

/** ISO weekday: 1 = Monday .. 7 = Sunday */
export function getIsoWeekday(dateKey: string): number {
  return getISODay(parseDateKey(dateKey));
}

export function getIsoWeekKey(dateKey: string): string {
  const date = parseDateKey(dateKey);
  const year = getISOWeekYear(date);
  const week = String(getISOWeek(date)).padStart(2, '0');
  return `${year}-W${week}`;
}

export function getMonthKey(dateKey: string): string {
  return dateKey.slice(0, 7);
}

export interface MatrixCell {
  col: number;
  row: number; // 0 = Mon..6 = Sun (or Sun..Sat if weekStartsOn=0)
  date: string;
  isToday: boolean;
  isFuture: boolean;
}

export interface MatrixMonthLabel {
  monthIndex: number; // 0..11
  col: number;
}

export interface MatrixGridData {
  columns: number;
  cells: MatrixCell[];
  monthLabels: MatrixMonthLabel[];
}

export function getMatrixCells(
  todayKey: string,
  weekCount: number,
  weekStartsOn: 0 | 1 = 1
): MatrixGridData {
  const safeWeeks = Math.max(1, weekCount);
  const todayDate = parseDateKey(todayKey);
  const dayOffset =
    weekStartsOn === 1 ? getISODay(todayDate) - 1 : todayDate.getDay();
  const currentWeekStart = addDays(todayDate, -dayOffset);
  const firstWeekStart = subWeeks(currentWeekStart, safeWeeks - 1);

  const cells: MatrixCell[] = [];
  const monthLabels: MatrixMonthLabel[] = [];
  let lastMonth = -1;

  for (let col = 0; col < safeWeeks; col += 1) {
    for (let row = 0; row < 7; row += 1) {
      const d = addDays(firstWeekStart, col * 7 + row);
      const date = toDateKey(d);
      const monthIndex = d.getMonth();

      if (monthIndex !== lastMonth) {
        if (lastMonth !== -1 || d.getDate() <= 14) {
          monthLabels.push({ monthIndex, col });
        }
        lastMonth = monthIndex;
      }

      cells.push({
        col,
        row,
        date,
        isToday: date === todayKey,
        isFuture: date > todayKey,
      });
    }
  }

  return { columns: safeWeeks, cells, monthLabels };
}

export interface CalendarDayCell {
  date: string;
  dayNumber: number;
  inCurrentMonth: boolean;
  isToday: boolean;
  isFuture: boolean;
}

export function getMonthMatrix(
  year: number,
  monthIndex: number,
  todayKey: string,
  weekStartsOn: 0 | 1 = 1
): CalendarDayCell[][] {
  const first = startOfMonth(new Date(year, monthIndex, 1));
  const last = endOfMonth(first);
  const leading =
    weekStartsOn === 1 ? getISODay(first) - 1 : first.getDay();
  const trailing =
    weekStartsOn === 1 ? 7 - getISODay(last) : 6 - last.getDay();
  const total = leading + last.getDate() + trailing;
  const start = addDays(first, -leading);

  const weeks: CalendarDayCell[][] = [];
  for (let i = 0; i < total; i += 7) {
    const row: CalendarDayCell[] = [];
    for (let d = 0; d < 7; d += 1) {
      const dt = addDays(start, i + d);
      const key = toDateKey(dt);
      row.push({
        date: key,
        dayNumber: dt.getDate(),
        inCurrentMonth: dt.getMonth() === monthIndex,
        isToday: key === todayKey,
        isFuture: key > todayKey,
      });
    }
    weeks.push(row);
  }
  return weeks;
}

export function getStartOfWeekKey(dateKey: string): string {
  return toDateKey(startOfISOWeek(parseDateKey(dateKey)));
}
