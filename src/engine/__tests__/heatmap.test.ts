import { describe, expect, it } from 'vitest';
import {
  buildHabitHeatmapData,
  computeIntensityLevel,
  formatTotalDuration,
} from '../heatmap';

describe('heatmap domain engine', () => {
  it('computes 5 intensity levels (0..4) from daily duration ratio', () => {
    expect(computeIntensityLevel(0, 60)).toBe(0);
    expect(computeIntensityLevel(-5, 60)).toBe(0);
    expect(computeIntensityLevel(10, 60)).toBe(1); // ~17%
    expect(computeIntensityLevel(25, 60)).toBe(2); // ~42%
    expect(computeIntensityLevel(45, 60)).toBe(3); // 75%
    expect(computeIntensityLevel(60, 60)).toBe(4); // 100%
    expect(computeIntensityLevel(120, 60)).toBe(4); // >100% clamped to 4
  });

  it('aggregates multiple logs on the same date into calendar-year heatmap cells', () => {
    const data = buildHabitHeatmapData({
      year: 2026,
      todayKey: '2026-12-25',
      targetMinutesPerDay: 40,
      logs: [
        { dateKey: '2026-12-25', durationMinutes: 20 },
        { dateKey: '2026-12-25', durationMinutes: 25 }, // total 45 >= 40 => level 4
        { dateKey: '2026-01-01', durationMinutes: 10 }, // 25% => level 1
        { dateKey: '2025-12-31', durationMinutes: 60 }, // different year ignored in grid
      ],
    });

    expect(data.year).toBe(2026);
    expect(data.totalMinutesInYear).toBe(55);
    expect(data.todayMinutes).toBe(45);

    const todayCell = data.cells.find((c) => c.dateKey === '2026-12-25');
    expect(todayCell?.isToday).toBe(true);
    expect(todayCell?.level).toBe(4);
    expect(todayCell?.minutes).toBe(45);

    const jan1Cell = data.cells.find((c) => c.dateKey === '2026-01-01');
    expect(jan1Cell?.isToday).toBe(false);
    expect(jan1Cell?.level).toBe(1);

    const emptyCell = data.cells.find((c) => c.dateKey === '2026-06-15');
    expect(emptyCell?.level).toBe(0);
  });

  it('formats cumulative minutes into compact hour/minute readout', () => {
    expect(formatTotalDuration(0)).toBe('0m');
    expect(formatTotalDuration(45)).toBe('45m');
    expect(formatTotalDuration(60)).toBe('1h 0m');
    expect(formatTotalDuration(1600)).toBe('26h 40m');
  });
});
