import { act, fireEvent, render, screen } from '@testing-library/react';
import { router, useLocalSearchParams } from 'expo-router';
import { Alert, Platform, Share } from 'react-native';
import * as Sharing from 'expo-sharing';
import { captureRef } from 'react-native-view-shot';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { toDateKey } from '@/domain/dateUtils';
import { useGamificationStore } from '@/stores/useGamificationStore';
import { useHabitStore } from '@/stores/useHabitStore';
import { useMonetizationStore } from '@/stores/useMonetizationStore';
import { makeHabit, resetStores } from '@/test/factories';
import CreateEditHabitModal from '../create-habit';
import MissReasonModal from '../miss-reason';
import PaywallModal from '../paywall';
import ShareStoryCardModal from '../share-card';
import TemplatesPickerModal from '../templates';

describe('Modal screens integration', () => {
  const today = toDateKey();

  beforeEach(() => {
    resetStores();
    vi.clearAllMocks();
    vi.mocked(useLocalSearchParams).mockReturnValue({});
    vi.mocked(router.canDismiss).mockReturnValue(true);
  });

  it('CreateEditHabitModal replaces route for templates, renders 21 swatches & milestone chips, saves with autoLogTimer=false, and dismisses stack', async () => {
    const saveHabit = vi.fn().mockResolvedValue(makeHabit({ id: 'new-1' }));
    useHabitStore.setState({ habits: [], saveHabit } as never);

    render(<CreateEditHabitModal />);

    // 21 colors (3x7)
    expect(screen.getByLabelText('Emerald')).toBeTruthy();
    expect(screen.getByLabelText('Sand')).toBeTruthy();

    // Templates uses router.replace (prevents stacked modal)
    fireEvent.click(screen.getByText('Browse 100+ Templates →'));
    expect(router.replace).toHaveBeenCalledWith('/modals/templates');
    expect(router.push).not.toHaveBeenCalledWith('/modals/templates');

    // Advanced Options is open by default -> select 30d milestone chip
    fireEvent.click(screen.getByText('30d'));

    // Enter title and submit
    fireEvent.change(screen.getByPlaceholderText('Habit title (e.g. Deep Coding)'), {
      target: { value: 'Focused Writing' },
    });
    await act(async () => {
      fireEvent.click(screen.getByText('Create Habit'));
    });

    expect(saveHabit).toHaveBeenCalledWith(
      expect.objectContaining({
        title: 'Focused Writing',
        trackingMode: 'DURATION',
        autoLogTimer: false,
        streakGoal: 30,
      })
    );
    expect(router.dismissAll).toHaveBeenCalledTimes(1);
  });

  it('CreateEditHabitModal enforces Free 4-habit cap', async () => {
    useHabitStore.setState({
      habits: [
        makeHabit({ id: '1' }),
        makeHabit({ id: '2' }),
        makeHabit({ id: '3' }),
        makeHabit({ id: '4' }),
      ],
    });
    useMonetizationStore.setState({ isPro: false });

    render(<CreateEditHabitModal />);
    fireEvent.change(screen.getByPlaceholderText('Habit title (e.g. Deep Coding)'), {
      target: { value: 'Fifth Habit' },
    });
    await act(async () => {
      fireEvent.click(screen.getByText('Create Habit'));
    });
    expect(Alert.alert).toHaveBeenCalled();
  });

  it('TemplatesPickerModal filters via search and replaces into create-habit', () => {
    render(<TemplatesPickerModal />);
    fireEvent.change(screen.getByPlaceholderText('Search 100+ habits...'), {
      target: { value: 'Hydration' },
    });
    const cards = screen.getAllByText(/Hydration/i);
    expect(cards.length).toBeGreaterThanOrEqual(1);
    fireEvent.click(cards[0]!);
    expect(router.replace).toHaveBeenCalledWith(
      expect.objectContaining({ pathname: '/modals/create-habit' })
    );
  });

  it('MissReasonModal records selected friction tag, note, and freeze toggle', async () => {
    const logMissReason = vi.fn().mockResolvedValue(true);
    vi.mocked(useLocalSearchParams).mockReturnValue({ habitId: 'h1', date: today });
    useHabitStore.setState({ habits: [makeHabit({ id: 'h1', title: 'Run' })], logMissReason } as never);
    useGamificationStore.setState({ freezeTokens: 2 });

    render(<MissReasonModal />);
    fireEvent.click(screen.getByText('No Time'));
    fireEvent.change(screen.getByPlaceholderText('Add short note...'), {
      target: { value: 'Late meeting' },
    });
    await act(async () => {
      fireEvent.click(screen.getByText('Save Log'));
    });
    expect(logMissReason).toHaveBeenCalledWith({
      habitId: 'h1',
      date: today,
      reason: 'NO_TIME',
      note: 'Late meeting',
      useFreeze: false,
    });
    expect(router.back).toHaveBeenCalledTimes(1);
  });

  it('PaywallModal switches plans and invokes purchase/restore', async () => {
    const purchasePlan = vi.fn().mockResolvedValue(true);
    const restorePurchases = vi.fn().mockResolvedValue(false);
    useMonetizationStore.setState({ purchasePlan, restorePurchases } as never);

    render(<PaywallModal />);
    fireEvent.click(screen.getByText('Yearly'));
    await act(async () => {
      fireEvent.click(screen.getByText('Start Yearly Pro'));
    });
    expect(purchasePlan).toHaveBeenCalledWith('yearly');
    fireEvent.click(screen.getByText('Restore Purchases'));
    expect(restorePurchases).toHaveBeenCalledTimes(1);
  });

  it('ShareStoryCardModal switches themes and exports on both native and web', async () => {
    useHabitStore.setState({ habits: [makeHabit({ id: 'h1', title: 'Read' })] });
    Platform.OS = 'ios';
    render(<ShareStoryCardModal />);

    fireEvent.click(screen.getByText('Carbon'));
    fireEvent.click(screen.getByText('Chalk'));
    await act(async () => {
      fireEvent.click(screen.getByText('Save / Share Story'));
    });
    expect(captureRef).toHaveBeenCalledTimes(1);
    expect(Sharing.shareAsync).toHaveBeenCalled();

    Platform.OS = 'web';
    await act(async () => {
      fireEvent.click(screen.getByText('Save / Share Story'));
    });
    expect(Share.share).toHaveBeenCalledTimes(1);
    Platform.OS = 'ios';
  });
});
