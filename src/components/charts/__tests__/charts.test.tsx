import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { resetStores } from '@/test/factories';
import { MonthlyBarChart } from '../MonthlyBarChart';
import { TimeOfDayChart } from '../TimeOfDayChart';
import { WeekdayBarChart } from '../WeekdayBarChart';

describe('SVG chart components', () => {
  beforeEach(() => {
    resetStores();
  });

  it('MonthlyBarChart renders 12 bars and toggles exact count tooltip on tap', () => {
    const data = Array.from({ length: 12 }, (_, monthIndex) => ({
      monthIndex,
      count: monthIndex === 2 ? 14 : 3,
    }));
    render(
      <MonthlyBarChart
        data={data}
        accentColor="#10B981"
        currentMonthIndex={2}
        title="Completions per month"
      />
    );
    expect(screen.getByText('Completions per month')).toBeTruthy();
    expect(screen.getByText('Tap a bar for exact count')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'MAR 14' }));
    expect(screen.getByText('MAR: 14')).toBeTruthy();

    // Tapping again clears selection
    fireEvent.click(screen.getByRole('button', { name: 'MAR 14' }));
    expect(screen.getByText('Tap a bar for exact count')).toBeTruthy();
  });

  it('WeekdayBarChart renders 7 weekday percentage labels', () => {
    const data = [1, 2, 3, 4, 5, 6, 7].map((isoWeekday) => ({
      isoWeekday,
      done: isoWeekday === 1 ? 4 : 2,
      scheduled: 4,
      percent: isoWeekday === 1 ? 100 : 50,
    }));
    render(
      <WeekdayBarChart data={data} accentColor="#38BDF8" title="Weekday consistency" />
    );
    expect(screen.getByText('Weekday consistency')).toBeTruthy();
    expect(screen.getByText('100%')).toBeTruthy();
    expect(screen.getAllByText('50%')).toHaveLength(6);
  });

  it('TimeOfDayChart renders all 4 time-of-day buckets', () => {
    render(
      <TimeOfDayChart
        title="Time of day"
        accentColor="#10B981"
        data={[
          { key: 'morning', count: 5, percent: 50 },
          { key: 'afternoon', count: 2, percent: 20 },
          { key: 'evening', count: 3, percent: 30 },
          { key: 'night', count: 0, percent: 0 },
        ]}
      />
    );
    expect(screen.getByText('Morning')).toBeTruthy();
    expect(screen.getByText('Afternoon')).toBeTruthy();
    expect(screen.getByText('Evening')).toBeTruthy();
    expect(screen.getByText('Night')).toBeTruthy();
    expect(screen.getByText('50%')).toBeTruthy();
  });
});
