import { describe, expect, it } from 'vitest';
import {
  addDaysKey,
  diffCalendarDays,
  getIsoWeekKey,
  getIsoWeekday,
  getMatrixCells,
  getMonthKey,
  getMonthMatrix,
  getStartOfWeekKey,
  parseDateKey,
  toDateKey,
} from '../dateUtils';

describe('dateUtils', () => {
  it('round-trips local calendar date keys without UTC drift', () => {
    const dt = parseDateKey('2026-03-15');
    expect(toDateKey(dt)).toBe('2026-03-15');
    expect(getMonthKey('2026-03-15')).toBe('2026-03');
  });

  it('adds days across month/year boundaries and handles leap years', () => {
    expect(addDaysKey('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDaysKey('2024-02-28', 1)).toBe('2024-02-29');
    expect(addDaysKey('2026-02-28', 1)).toBe('2026-03-01');
    expect(diffCalendarDays('2026-03-01', '2026-03-15')).toBe(14);
    expect(diffCalendarDays('2026-03-15', '2026-03-01')).toBe(-14);
  });

  it('computes ISO weekday, ISO week key, and start of ISO week', () => {
    // 2026-03-15 is Sunday (7); 2026-03-16 is Monday (1)
    expect(getIsoWeekday('2026-03-15')).toBe(7);
    expect(getIsoWeekday('2026-03-16')).toBe(1);
    expect(getStartOfWeekKey('2026-03-15')).toBe('2026-03-09');
    expect(getIsoWeekKey('2026-03-15')).toBe('2026-W11');
  });

  it('builds matrix grids for 14w/52w with today/future flags and weekStartsOn modes', () => {
    const g14 = getMatrixCells('2026-03-18', 14, 1); // Wed
    expect(g14.columns).toBe(14);
    expect(g14.cells).toHaveLength(14 * 7);
    const todayCells = g14.cells.filter((c) => c.isToday);
    expect(todayCells).toHaveLength(1);
    expect(todayCells[0]?.date).toBe('2026-03-18');
    expect(todayCells[0]?.row).toBe(2); // Mon=0, Tue=1, Wed=2
    expect(g14.cells.filter((c) => c.isFuture).map((c) => c.date)).toEqual([
      '2026-03-19',
      '2026-03-20',
      '2026-03-21',
      '2026-03-22',
    ]);
    expect(g14.monthLabels.length).toBeGreaterThanOrEqual(3);

    const gSun = getMatrixCells('2026-03-18', 2, 0);
    expect(gSun.cells.find((c) => c.isToday)?.row).toBe(3); // Sun=0..Wed=3

    const g52 = getMatrixCells('2026-03-18', 52, 1);
    expect(g52.cells).toHaveLength(52 * 7);
  });

  it('builds complete month calendar matrix rows padded to 7 days', () => {
    const weeks = getMonthMatrix(2026, 2, '2026-03-15', 1); // March 2026 (starts Sunday)
    expect(weeks.length).toBeGreaterThanOrEqual(5);
    for (const row of weeks) {
      expect(row).toHaveLength(7);
    }
    const flat = weeks.flat();
    expect(flat.find((d) => d.date === '2026-03-15')?.isToday).toBe(true);
    expect(flat.filter((d) => d.inCurrentMonth)).toHaveLength(31);
    expect(flat.find((d) => d.date === '2026-03-16')?.isFuture).toBe(true);
    expect(flat.find((d) => d.date === '2026-02-28')?.inCurrentMonth).toBe(false);
  });
});
