import { describe, expect, it } from 'vitest';
import { makeHabit, makeLog } from '@/test/factories';
import {
  computeMonthlyCompletions,
  computeTimeOfDayDistribution,
  computeWeekdayConsistency,
} from '../chartAnalytics';

describe('chartAnalytics', () => {
  it('computes 12-month completion counts for a target year and optional habit filter', () => {
    const logs = [
      makeLog({ id: '1', habitId: 'h1', date: '2026-01-10', status: 'DONE' }),
      makeLog({ id: '2', habitId: 'h1', date: '2026-01-11', status: 'DONE' }),
      makeLog({ id: '3', habitId: 'h2', date: '2026-01-12', status: 'DONE' }),
      makeLog({ id: '4', habitId: 'h1', date: '2026-03-01', status: 'PARTIAL' }),
      makeLog({ id: '5', habitId: 'h1', date: '2025-01-10', status: 'DONE' }),
    ];

    const all = computeMonthlyCompletions(logs, 2026);
    expect(all).toHaveLength(12);
    expect(all[0]?.count).toBe(3);
    expect(all[2]?.count).toBe(0);

    const filtered = computeMonthlyCompletions(logs, 2026, 'h1');
    expect(filtered[0]?.count).toBe(2);
  });

  it('computes Mon-Sun weekday consistency percentages', () => {
    const habit = makeHabit({ id: 'h1', scheduleType: 'DAILY' });
    // 2026-03-18 is Wednesday (isoWeekday=3)
    const logs = [
      makeLog({ id: '1', habitId: 'h1', date: '2026-03-18', status: 'DONE' }),
      makeLog({ id: '2', habitId: 'h1', date: '2026-03-11', status: 'DONE' }),
    ];
    const result = computeWeekdayConsistency([habit], logs, 14, '2026-03-18');
    expect(result).toHaveLength(7);
    const wed = result.find((r) => r.isoWeekday === 3);
    const thu = result.find((r) => r.isoWeekday === 4);
    expect(wed?.percent).toBe(100);
    expect(thu?.percent).toBe(0);
  });

  it('buckets log timestamps into morning/afternoon/evening/night', () => {
    const mk = (id: string, date: string, hour: number) => {
      const dt = new Date(2026, 2, 15, hour, 30, 0);
      return makeLog({ id, date, status: 'DONE', updatedAt: dt.toISOString() });
    };
    const logs = [
      mk('1', '2026-03-15', 8),
      mk('2', '2026-03-14', 14),
      mk('3', '2026-03-13', 19),
      mk('4', '2026-03-12', 23),
    ];
    const dist = computeTimeOfDayDistribution(logs, 7, '2026-03-15');
    expect(dist.map((d) => d.percent)).toEqual([25, 25, 25, 25]);
  });
});
