import { describe, expect, it } from 'vitest';
import {
  evaluateHabitStreak,
  isEligibleForPhoenixComeback,
  isEligibleForStreakRescue,
} from '../streaks';

describe('streaks & anti-churn mercy engine', () => {
  it('computes daily streak with consecutive completed dates and shield protections', () => {
    const res = evaluateHabitStreak({
      completedDateKeys: ['2026-12-22', '2026-12-23', '2026-12-25'],
      shieldedDateKeys: ['2026-12-24'],
      targetDaysPerWeek: 7,
      todayKey: '2026-12-25',
    });

    expect(res.currentStreak).toBe(4);
    expect(res.longestStreak).toBe(4);
    expect(res.isAtRiskToday).toBe(false);
  });

  it('preserves streak without punishing rest days when weekly target (e.g., 5 days/week) is met', () => {
    // ISO week of 2026-12-14 (Mon) .. 2026-12-20 (Sun): 5 completed days (Mon-Fri), Sat/Sun rest
    // ISO week of 2026-12-21 (Mon) .. 2026-12-25 (Fri): Mon, Tue, Thu, Fri completed
    const res = evaluateHabitStreak({
      completedDateKeys: [
        '2026-12-14',
        '2026-12-15',
        '2026-12-16',
        '2026-12-17',
        '2026-12-18',
        '2026-12-21',
        '2026-12-22',
        '2026-12-24',
        '2026-12-25',
      ],
      shieldedDateKeys: [],
      targetDaysPerWeek: 5,
      todayKey: '2026-12-25',
    });

    // Previous week met 5/5 target => rest days do not break streak!
    expect(res.currentStreak).toBe(9);
    expect(res.longestStreak).toBe(9);
  });

  it('detects 24h Streak Rescue window when yesterday was missed and prior streak existed', () => {
    // Last completed 2 days ago (2026-12-23), missed 2026-12-24, today is 2026-12-25
    const rescue = isEligibleForStreakRescue({
      completedDateKeys: ['2026-12-21', '2026-12-22', '2026-12-23'],
      shieldedDateKeys: [],
      targetDaysPerWeek: 7,
      todayKey: '2026-12-25',
    });

    expect(rescue.eligible).toBe(true);
    expect(rescue.missedDateKey).toBe('2026-12-24');
    expect(rescue.rescuableStreak).toBe(3);

    // Missed 2+ days => outside 24h rescue window
    const tooLate = isEligibleForStreakRescue({
      completedDateKeys: ['2026-12-20', '2026-12-21'],
      shieldedDateKeys: [],
      targetDaysPerWeek: 7,
      todayKey: '2026-12-25',
    });
    expect(tooLate.eligible).toBe(false);
  });

  it('triggers Phoenix Comeback eligibility after 3+ missed days', () => {
    expect(isEligibleForPhoenixComeback('2026-12-21', '2026-12-25')).toBe(true); // 4 days gap (3 missed)
    expect(isEligibleForPhoenixComeback('2026-12-23', '2026-12-25')).toBe(false);
    expect(isEligibleForPhoenixComeback(null, '2026-12-25')).toBe(false);
  });
});
