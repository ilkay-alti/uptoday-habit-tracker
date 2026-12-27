import { act, fireEvent, render, screen } from '@testing-library/react';
import { router } from 'expo-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { BadgeCode } from '@/data/types';
import { resetStores } from '@/test/factories';
import { useGamificationStore } from '@/stores/useGamificationStore';
import { FloatingXpToast } from '../FloatingXpToast';
import { GeometricBadgeSvg } from '../GeometricBadgeSvg';
import { TopStatusHud } from '../TopStatusHud';

describe('gamification components', () => {
  beforeEach(() => {
    resetStores();
    vi.clearAllMocks();
  });

  it('TopStatusHud shows calm Lvl pill, view mode switcher, settings gear, and navigates properly', () => {
    useGamificationStore.setState({ xp: 260, level: 3, freezeTokens: 4, coins: 175 });
    const onChangeViewMode = vi.fn();
    render(
      <TopStatusHud
        title="PulseGrid"
        viewMode="grid"
        onChangeViewMode={onChangeViewMode}
      />
    );

    expect(screen.getByText('PulseGrid')).toBeTruthy();
    expect(screen.getByText(/Lvl \d+/)).toBeTruthy();
    expect(screen.getByText('❄ 4')).toBeTruthy();

    fireEvent.click(screen.getByText('❄ 4'));
    expect(router.push).toHaveBeenCalledWith('/(tabs)/vault');

    fireEvent.click(screen.getByRole('button', { name: 'Compact List' }));
    expect(onChangeViewMode).toHaveBeenCalledWith('list');

    fireEvent.click(screen.getByRole('button', { name: 'Month Grid' }));
    expect(onChangeViewMode).toHaveBeenCalledWith('month');

    fireEvent.click(screen.getByRole('button', { name: 'Settings' }));
    expect(router.push).toHaveBeenCalledWith('/settings');
  });

  it('FloatingXpToast renders queued pills and auto-dismisses after 1800ms', () => {
    vi.useFakeTimers();
    const { container } = render(<FloatingXpToast />);
    expect(container.firstChild).toBeNull();

    act(() => {
      useGamificationStore.getState().pushToast('+15 XP · +20 ◈', '#10B981');
    });
    expect(screen.getByText('+15 XP · +20 ◈')).toBeTruthy();

    act(() => {
      vi.advanceTimersByTime(1799);
    });
    expect(screen.getByText('+15 XP · +20 ◈')).toBeTruthy();

    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(screen.queryByText('+15 XP · +20 ◈')).toBeNull();
    vi.useRealTimers();
  });

  it('GeometricBadgeSvg renders all 8 badge codes and differentiates locked vs unlocked strokes', () => {
    const codes: BadgeCode[] = [
      '7_DAY_CHAIN',
      'BAD_DAY_SAVER',
      '10H_DEEP_FOCUS',
      '30_DAY_IRON',
      'FIRST_CHAIN',
      'PERFECT_WEEK',
      'FREEZE_GUARDIAN',
      'HUNDRED_LOGS',
    ];

    for (const code of codes) {
      const { container, unmount } = render(
        <GeometricBadgeSvg code={code} unlocked accentHex="#10B981" size={44} />
      );
      const hex = container.querySelector('polygon')!;
      expect(hex.getAttribute('stroke')).toBe('#10B981');
      expect(hex.getAttribute('fill')).toBe('#10B98118');
      unmount();

      const locked = render(
        <GeometricBadgeSvg code={code} unlocked={false} accentHex="#10B981" />
      );
      const lockedHex = locked.container.querySelector('polygon')!;
      expect(lockedHex.getAttribute('stroke')).toBe('#3A3F4D');
      expect(lockedHex.getAttribute('fill')).toBe('transparent');
      locked.unmount();
    }
  });
});
