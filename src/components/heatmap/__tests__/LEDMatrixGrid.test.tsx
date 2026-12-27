import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getThemePalette } from '@/theme/themes';
import { hexToRgba } from '@/theme/tokens';
import { makeHabit, makeLog, resetStores } from '@/test/factories';
import { useSettingsStore } from '@/stores/useSettingsStore';
import { computeTileVisualState, TileHeatmap } from '../TileHeatmap';

describe('TileHeatmap', () => {
  const palette = getThemePalette('obsidian_telemetry');
  const today = '2026-03-18'; // Wednesday

  beforeEach(() => {
    resetStores();
    useSettingsStore.setState({ theme: 'obsidian_telemetry', cellShape: 'squircle', weekStartsOn: 1 });
  });

  it('computes 5-shade calm partial credit scale with 12% habit-tinted empty tiles', () => {
    const habit = makeHabit({ id: 'h1', targetValue: 100, color: '#10B981' });
    expect(computeTileVisualState(habit, null)).toEqual({ kind: 'EMPTY', opacity: 0.12, shade: 0 });
    expect(computeTileVisualState(habit, makeLog({ value: 15, status: 'PARTIAL' })).opacity).toBe(0.3);
    expect(computeTileVisualState(habit, makeLog({ value: 40, status: 'PARTIAL' })).opacity).toBe(0.52);
    expect(computeTileVisualState(habit, makeLog({ value: 75, status: 'PARTIAL' })).opacity).toBe(0.76);
    expect(computeTileVisualState(habit, makeLog({ value: 100, status: 'DONE' })).opacity).toBe(1);
    expect(computeTileVisualState(habit, makeLog({ value: 0, status: 'FROZEN' })).kind).toBe('FROZEN');
    expect(
      computeTileVisualState(habit, makeLog({ value: 0, status: 'MISSED', missReason: 'TIRED' })).kind
    ).toBe('MISSED_REASON');
  });

  it('renders 9.5px tiles for 24-week card view and 8px tiles + month abbreviations for 52-week year view', () => {
    const habit = makeHabit({ id: 'h1', color: '#10B981' });
    const { container, rerender } = render(
      <TileHeatmap habit={habit} logs={[]} todayKey={today} variant="card" weekCount={24} />
    );
    const cardRects = container.querySelectorAll('rect');
    expect(cardRects).toHaveLength(24 * 7);
    expect(Number(cardRects[0]?.getAttribute('width'))).toBe(9.5);
    expect(Number(cardRects[0]?.getAttribute('rx'))).toBe(2.5);

    rerender(
      <TileHeatmap habit={habit} logs={[]} todayKey={today} variant="year" weekCount={52} />
    );
    const yearRects = container.querySelectorAll('rect');
    expect(yearRects).toHaveLength(52 * 7);
    expect(Number(yearRects[0]?.getAttribute('width'))).toBe(8);
    expect(Number(yearRects[0]?.getAttribute('rx'))).toBe(2);
    expect(screen.getAllByText('MAR').length).toBeGreaterThanOrEqual(1);
  });

  it('paints tinted empty cells, FROZEN amber border, GRACE fill, MISSED_REASON dot, and 5 shades', () => {
    const habit = makeHabit({
      id: 'h1',
      color: '#10B981',
      type: 'BUILD',
      trackingMode: 'MEASURE',
      targetValue: 100,
    });
    const logs = [
      makeLog({ date: '2026-03-18', value: 100, status: 'DONE' }),
      makeLog({ date: '2026-03-17', value: 70, status: 'PARTIAL' }),
      makeLog({ date: '2026-03-16', value: 40, status: 'PARTIAL' }),
      makeLog({ date: '2026-03-15', value: 10, status: 'PARTIAL' }),
      makeLog({ date: '2026-03-14', value: 0, status: 'FROZEN' }),
      makeLog({ date: '2026-03-13', value: 0, status: 'MISSED', missReason: 'TIRED' }),
      makeLog({ date: '2026-03-12', value: 110, status: 'GRACE' }),
    ];

    const { container } = render(
      <TileHeatmap habit={habit} logs={logs} todayKey={today} weekCount={2} scrollable={false} />
    );

    const rects = [...container.querySelectorAll('rect')];
    const circles = [...container.querySelectorAll('circle')];

    expect(rects.some((r) => r.getAttribute('fill') === hexToRgba('#10B981', 1))).toBe(true);
    expect(rects.some((r) => r.getAttribute('fill') === hexToRgba('#10B981', 0.76))).toBe(true);
    expect(rects.some((r) => r.getAttribute('fill') === hexToRgba('#10B981', 0.52))).toBe(true);
    expect(rects.some((r) => r.getAttribute('fill') === hexToRgba('#10B981', 0.3))).toBe(true);
    expect(rects.some((r) => r.getAttribute('fill') === hexToRgba('#10B981', 0.12))).toBe(true);
    expect(rects.some((r) => r.getAttribute('stroke') === palette.amber)).toBe(true);
    expect(rects.some((r) => r.getAttribute('fill') === hexToRgba(palette.amber, 0.65))).toBe(true);
    expect(circles.some((c) => c.getAttribute('fill') === palette.coral)).toBe(true);
  });

  it('calls onPressCell with exact dateKey and isFuture flag', () => {
    const habit = makeHabit({ id: 'h1' });
    const onPressCell = vi.fn();
    const { container } = render(
      <TileHeatmap
        habit={habit}
        logs={[]}
        todayKey={today}
        weekCount={14}
        scrollable={false}
        onPressCell={onPressCell}
      />
    );

    fireEvent.click(container.querySelector('button')!, { clientX: 4, clientY: 4 });
    expect(onPressCell).toHaveBeenCalledTimes(1);
    expect(onPressCell.mock.calls[0]?.[1]).toBe(false);
    expect(onPressCell.mock.calls[0]?.[0]).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});
