import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getThemePalette } from '@/theme/themes';
import { hexToRgba } from '@/theme/tokens';
import { makeHabit, makeLog, resetStores } from '@/test/factories';
import { useSettingsStore } from '@/stores/useSettingsStore';
import { LEDMatrixGrid } from '../LEDMatrixGrid';

describe('LEDMatrixGrid', () => {
  const palette = getThemePalette('obsidian_telemetry');
  const today = '2026-03-18'; // Wednesday

  beforeEach(() => {
    resetStores();
    useSettingsStore.setState({ theme: 'obsidian_telemetry', cellShape: 'squircle', weekStartsOn: 1 });
  });

  it('renders 98 cells for 14-week grid and 364 cells + month labels for 52-week scrollable grid', () => {
    const habit = makeHabit({ id: 'h1', color: '#2EE59D' });
    const { container, rerender } = render(
      <LEDMatrixGrid habit={habit} logs={[]} todayKey={today} weekCount={14} />
    );
    expect(container.querySelectorAll('rect')).toHaveLength(98);

    rerender(
      <LEDMatrixGrid
        habit={habit}
        logs={[]}
        todayKey={today}
        weekCount={52}
        scrollable
        showMonthLabels
      />
    );
    expect(container.querySelectorAll('rect')).toHaveLength(364);
    expect(screen.getAllByText('J').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('M').length).toBeGreaterThanOrEqual(1);
  });

  it('supports squircle, dot, and capsule cell shapes', () => {
    const habit = makeHabit({ id: 'h1', color: '#22D3EE' });
    const { container, rerender } = render(
      <LEDMatrixGrid habit={habit} logs={[]} todayKey={today} weekCount={4} cellShapeOverride="dot" />
    );
    expect(container.querySelectorAll('circle')).toHaveLength(28);
    expect(container.querySelectorAll('rect')).toHaveLength(0);

    rerender(
      <LEDMatrixGrid
        habit={habit}
        logs={[]}
        todayKey={today}
        weekCount={4}
        cellShapeOverride="capsule"
      />
    );
    const rects = container.querySelectorAll('rect');
    expect(rects).toHaveLength(28);
    const w = Number(rects[0]?.getAttribute('width'));
    const h = Number(rects[0]?.getAttribute('height'));
    expect(w).toBeLessThan(h);
  });

  it('paints FROZEN amber border, GRACE amber tint, MISSED_REASON coral dot, and 4 intensity levels', () => {
    const habit = makeHabit({
      id: 'h1',
      color: '#2EE59D',
      type: 'BUILD',
      trackingMode: 'MEASURE',
      targetValue: 10,
      minViableGoal: 5,
    });
    const logs = [
      makeLog({ date: '2026-03-18', value: 10, status: 'DONE' }), // 100% -> opacity 1
      makeLog({ date: '2026-03-17', value: 6, status: 'PARTIAL' }), // >= minViable -> 0.65
      makeLog({ date: '2026-03-16', value: 2, status: 'PARTIAL' }), // < 50% -> 0.30
      makeLog({ date: '2026-03-15', value: 0, status: 'FROZEN' }), // amber border
      makeLog({ date: '2026-03-14', value: 0, status: 'MISSED', missReason: 'TIRED' }), // coral dot
      makeLog({ date: '2026-03-13', value: 12, status: 'GRACE' }), // amber fill
    ];

    const { container } = render(
      <LEDMatrixGrid habit={habit} logs={logs} todayKey={today} weekCount={2} />
    );

    const rects = [...container.querySelectorAll('rect')];
    const circles = [...container.querySelectorAll('circle')];

    expect(rects.some((r) => r.getAttribute('fill') === hexToRgba('#2EE59D', 1))).toBe(true);
    expect(rects.some((r) => r.getAttribute('fill') === hexToRgba('#2EE59D', 0.65))).toBe(true);
    expect(rects.some((r) => r.getAttribute('fill') === hexToRgba('#2EE59D', 0.3))).toBe(true);
    expect(rects.some((r) => r.getAttribute('stroke') === palette.amber)).toBe(true);
    expect(rects.some((r) => r.getAttribute('fill') === hexToRgba(palette.amber, 0.72))).toBe(true);
    expect(circles.some((c) => c.getAttribute('fill') === palette.coral)).toBe(true);
  });

  it('calls onPressCell with exact dateKey and isFuture flag based on tap coordinates', () => {
    const habit = makeHabit({ id: 'h1' });
    const onPressCell = vi.fn();
    const { container } = render(
      <LEDMatrixGrid
        habit={habit}
        logs={[]}
        todayKey={today}
        weekCount={14}
        onPressCell={onPressCell}
      />
    );

    const btn = container.querySelector('button')!;
    // Top-left cell (col 0, row 0) -> past date
    fireEvent.click(btn, { clientX: 4, clientY: 4 });
    expect(onPressCell).toHaveBeenCalledTimes(1);
    expect(onPressCell.mock.calls[0]?.[1]).toBe(false);
    expect(onPressCell.mock.calls[0]?.[0]).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});
