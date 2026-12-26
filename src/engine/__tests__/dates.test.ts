import { describe, expect, it } from 'vitest';
import {
  buildCalendarYearGrid,
  diffCalendarDays,
  getCalendarYearDates,
  getIsoWeekKey,
  parseDateKey,
  toLocalDateKey,
} from '../dates';

describe('calendar date engine (Jan 1 – Dec 31)', () => {
  it('formats local dates to YYYY-MM-DD without UTC midnight drift', () => {
    const lateNight = new Date(2026, 0, 1, 0, 15, 0); // Jan 1 00:15 local
    expect(toLocalDateKey(lateNight)).toBe('2026-01-01');

    const dec31 = new Date(2026, 11, 31, 23, 59, 0);
    expect(toLocalDateKey(dec31)).toBe('2026-12-31');
  });

  it('parses YYYY-MM-DD keys back to local calendar dates', () => {
    const parsed = parseDateKey('2026-07-04');
    expect(parsed.getFullYear()).toBe(2026);
    expect(parsed.getMonth()).toBe(6);
    expect(parsed.getDate()).toBe(4);
  });

  it('generates exact 365 days for non-leap years and 366 days for leap years', () => {
    const year2026 = getCalendarYearDates(2026);
    expect(year2026).toHaveLength(365);
    expect(year2026[0]).toBe('2026-01-01');
    expect(year2026[year2026.length - 1]).toBe('2026-12-31');

    const year2024 = getCalendarYearDates(2024);
    expect(year2024).toHaveLength(366);
    expect(year2024).toContain('2024-02-29');
    expect(year2024[0]).toBe('2024-01-01');
    expect(year2024[year2024.length - 1]).toBe('2024-12-31');
  });

  it('builds Monday-first (0..6) calendar-year grid with accurate padding and 12 month headers', () => {
    // 2026-01-01 is Thursday => Monday-first index = 3 (Mon=0, Tue=1, Wed=2, Thu=3)
    const grid = buildCalendarYearGrid(2026);
    expect(grid.year).toBe(2026);
    expect(grid.columns).toBeGreaterThanOrEqual(52);
    expect(grid.columns).toBeLessThanOrEqual(54);

    // Leading padding cells in col 0: rows 0, 1, 2
    const col0 = grid.cells.filter((c) => c.col === 0);
    expect(col0).toHaveLength(7);
    expect(col0[0]?.isPadding).toBe(true);
    expect(col0[1]?.isPadding).toBe(true);
    expect(col0[2]?.isPadding).toBe(true);
    expect(col0[3]?.isPadding).toBe(false);
    expect(col0[3]?.dateKey).toBe('2026-01-01');

    // Exactly 365 real day cells covering Jan 1..Dec 31 with no duplicates
    const realCells = grid.cells.filter((c) => !c.isPadding);
    expect(realCells).toHaveLength(365);
    expect(new Set(realCells.map((c) => c.dateKey)).size).toBe(365);
    expect(realCells[realCells.length - 1]?.dateKey).toBe('2026-12-31');

    // All 12 months represented in order (0..11)
    expect(grid.monthHeaders).toHaveLength(12);
    expect(grid.monthHeaders.map((m) => m.monthIndex)).toEqual([
      0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11,
    ]);
  });

  it('computes calendar day differences and ISO week keys accurately', () => {
    expect(diffCalendarDays('2026-12-24', '2026-12-25')).toBe(1);
    expect(diffCalendarDays('2026-12-25', '2026-12-25')).toBe(0);
    expect(diffCalendarDays('2026-12-25', '2026-12-22')).toBe(-3);

    // Mon 2026-12-21 and Sun 2026-12-27 belong to the same ISO week
    expect(getIsoWeekKey('2026-12-21')).toBe(getIsoWeekKey('2026-12-27'));
    // Mon 2026-12-28 starts the next ISO week
    expect(getIsoWeekKey('2026-12-27')).not.toBe(getIsoWeekKey('2026-12-28'));
  });
});
