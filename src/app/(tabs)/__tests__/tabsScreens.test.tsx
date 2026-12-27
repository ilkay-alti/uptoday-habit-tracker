import { act, fireEvent, render, screen } from '@testing-library/react';
import { router } from 'expo-router';
import { Alert } from 'react-native';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { addDaysKey, toDateKey } from '@/domain/dateUtils';
import { useGamificationStore } from '@/stores/useGamificationStore';
import { useHabitStore } from '@/stores/useHabitStore';
import { useMonetizationStore } from '@/stores/useMonetizationStore';
import { makeHabit, makeLog, resetStores } from '@/test/factories';
import HomeDashboardScreen from '../index';
import InsightsScreen from '../insights';
import VaultScreen from '../vault';

describe('Tab screens integration', () => {
  const today = toDateKey();

  beforeEach(() => {
    resetStores();
    vi.clearAllMocks();
  });

  it('HomeDashboardScreen shows empty state CTAs when 0 habits', () => {
    render(<HomeDashboardScreen />);
    expect(screen.getByText('Start your first chain.')).toBeTruthy();

    fireEvent.click(screen.getByText('+ Create First Habit'));
    expect(router.push).toHaveBeenCalledWith('/modals/create-habit');

    fireEvent.click(screen.getByText('Browse 100+ Templates'));
    expect(router.push).toHaveBeenCalledWith('/modals/templates');
  });

  it('HomeDashboardScreen filters by category and switches across all 3 view modes', () => {
    const h1 = makeHabit({ id: 'h1', title: 'Read', categoryIds: ['cat-focus'] });
    const h2 = makeHabit({ id: 'h2', title: 'Sprint', categoryIds: ['cat-fitness'] });
    useHabitStore.setState({
      habits: [h1, h2],
      logs: [makeLog({ habitId: 'h1', date: today, status: 'DONE' })],
      categories: [
        { id: 'cat-focus', name: 'Focus', isSystem: true, sortOrder: 0 },
        { id: 'cat-fitness', name: 'Fitness', isSystem: true, sortOrder: 1 },
      ],
    });

    render(<HomeDashboardScreen />);
    expect(screen.getByText('Read')).toBeTruthy();
    expect(screen.getByText('Sprint')).toBeTruthy();

    // Category filter
    fireEvent.click(screen.getByText('Focus'));
    expect(screen.getByText('Read')).toBeTruthy();
    expect(screen.queryByText('Sprint')).toBeNull();

    // Reset filter -> switch to Compact List & Month Grid
    fireEvent.click(screen.getByText('All'));
    expect(screen.getByText('Sprint')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Compact List' }));
    expect(screen.getByText('1 day streak')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Month Grid' }));
    expect(screen.getByRole('button', { name: 'Complete Read' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Complete Sprint' })).toBeTruthy();
  });

  it('InsightsScreen switches periods, applies friction suggestion, enforces Pro lock, and exports story card', async () => {
    const shiftReminder = vi.fn().mockResolvedValue(undefined);
    const hA = makeHabit({ id: 'ha', title: 'Sleep 7h+' });
    const hB = makeHabit({ id: 'hb', title: 'Coding' });
    const hC = makeHabit({ id: 'hc', title: 'Stretch' });
    const logs = Array.from({ length: 20 }, (_, i) => {
      const dk = addDaysKey(today, -i);
      const ok = i % 2 === 0;
      return [
        makeLog({ id: `a-${i}`, habitId: 'ha', date: dk, status: ok ? 'DONE' : 'MISSED', missReason: ok ? null : 'TIRED' }),
        makeLog({ id: `b-${i}`, habitId: 'hb', date: dk, status: ok ? 'DONE' : 'MISSED', missReason: ok ? null : 'TIRED' }),
        makeLog({ id: `c-${i}`, habitId: 'hc', date: dk, status: ok ? 'DONE' : 'MISSED', missReason: ok ? null : 'FORGOT' }),
      ];
    }).flat();

    useHabitStore.setState({ habits: [hA, hB, hC], logs, shiftReminder } as never);
    useMonetizationStore.setState({ isPro: false });

    const { rerender } = render(<InsightsScreen />);
    expect(screen.getByText('Completions per month')).toBeTruthy();
    expect(screen.getByText('Weekday consistency')).toBeTruthy();
    expect(screen.getByText('Time of day')).toBeTruthy();

    // Switch periods
    fireEvent.click(screen.getByText('90D'));
    fireEvent.click(screen.getByText('YEAR'));

    // Apply friction suggestion
    await act(async () => {
      fireEvent.click(screen.getByText('Apply'));
    });
    expect(shiftReminder).toHaveBeenCalledTimes(1);
    expect(screen.getByText('Applied')).toBeTruthy();

    // Free lock row visible
    expect(screen.getByText(/Full correlation engine unlocks with Pro/)).toBeTruthy();

    // Pro hides lock row
    useMonetizationStore.setState({ isPro: true });
    rerender(<InsightsScreen />);
    expect(screen.queryByText(/Full correlation engine unlocks with Pro/)).toBeNull();

    // Export story card navigation
    fireEvent.click(screen.getByText('Export Story Card →'));
    expect(router.push).toHaveBeenCalledWith('/modals/share-card');
  });

  it('VaultScreen renders XP/Coins, handles shop purchases, rewarded ad strip, and badge expansion', async () => {
    const purchaseOrEquipShopItem = vi.fn().mockResolvedValue('insufficient');
    const grantRewardedAdCoins = vi.fn().mockResolvedValue(25);
    useGamificationStore.setState({
      xp: 140,
      coins: 50,
      freezeTokens: 2,
      unlockedItems: [],
      badges: [],
      purchaseOrEquipShopItem,
      grantRewardedAdCoins,
    } as never);
    useMonetizationStore.setState({ isPro: false });

    vi.useFakeTimers();
    const { rerender } = render(<VaultScreen />);
    expect(screen.getByText('◈ 50')).toBeTruthy();
    expect(screen.getByText('Owned: 2')).toBeTruthy();

    // Rewarded ad button grants coins
    fireEvent.click(screen.getByText('Watch +25'));
    await act(async () => {
      vi.advanceTimersByTime(750);
    });
    expect(grantRewardedAdCoins).toHaveBeenCalledTimes(1);
    vi.useRealTimers();

    // Shop click calls store and alerts on insufficient
    await act(async () => {
      fireEvent.click(screen.getByText('◈ 60'));
    });
    expect(purchaseOrEquipShopItem).toHaveBeenCalledWith('streak_freeze');
    expect(Alert.alert).toHaveBeenCalledWith('Not enough coins.');

    // Expand badges 4 -> 8
    expect(screen.queryByText('100 Signals')).toBeNull();
    fireEvent.click(screen.getByText('View all ›'));
    expect(screen.getByText('100 Signals')).toBeTruthy();

    // Pro hides ad strip
    useMonetizationStore.setState({ isPro: true });
    rerender(<VaultScreen />);
    expect(screen.queryByText('Watch +25')).toBeNull();
  });
});
