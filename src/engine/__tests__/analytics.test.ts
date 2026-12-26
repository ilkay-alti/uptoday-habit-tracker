import { describe, expect, it } from 'vitest';
import {
  buildHourlyProductivityMatrix,
  buildWeeklySummary,
  serializeExportCsv,
  serializeExportJson,
} from '../analytics';

describe('Pro analytics & export engine', () => {
  it('computes 24-hour productivity buckets and peak hour', () => {
    const matrix = buildHourlyProductivityMatrix([
      { createdAt: '2026-12-25T09:15:00', durationMinutes: 45 },
      { createdAt: '2026-12-25T09:50:00', durationMinutes: 30 },
      { createdAt: '2026-12-25T21:10:00', durationMinutes: 20 },
    ]);

    expect(matrix.buckets).toHaveLength(24);
    expect(matrix.buckets[9]?.minutes).toBe(75);
    expect(matrix.buckets[21]?.minutes).toBe(20);
    expect(matrix.peakHour).toBe(9);
  });

  it('computes rolling 7-day weekly summary', () => {
    const summary = buildWeeklySummary({
      todayKey: '2026-12-25',
      logs: [
        { dateKey: '2026-12-25', durationMinutes: 40, xpEarned: 90, coinsEarned: 13 },
        { dateKey: '2026-12-20', durationMinutes: 30, xpEarned: 70, coinsEarned: 11 },
        { dateKey: '2026-12-10', durationMinutes: 120, xpEarned: 250, coinsEarned: 30 }, // outside 7d window
      ],
    });

    expect(summary.totalMinutes).toBe(70);
    expect(summary.totalXp).toBe(160);
    expect(summary.totalCoins).toBe(24);
    expect(summary.activeDays).toBe(2);
  });

  it('serializes habits and logs cleanly to CSV and JSON', () => {
    const csv = serializeExportCsv([
      {
        dateKey: '2026-12-25',
        habitName: 'Coding, "TS"',
        durationMinutes: 45,
        xpEarned: 100,
        coinsEarned: 14,
        source: 'task',
      },
    ]);
    expect(csv).toContain('date_key,habit_name,duration_minutes,xp_earned,coins_earned,source');
    expect(csv).toContain('2026-12-25,"Coding, ""TS""",45,100,14,task');

    const json = serializeExportJson({
      exportedAt: '2026-12-25T10:00:00.000Z',
      habits: [{ id: 'h1', name: 'Coding' }],
      logs: [],
    });
    const parsed = JSON.parse(json) as { version: number; habits: unknown[] };
    expect(parsed.version).toBe(1);
    expect(parsed.habits).toHaveLength(1);
  });
});
