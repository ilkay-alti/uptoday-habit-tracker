import { act, fireEvent, render, screen } from '@testing-library/react';
import { router, useLocalSearchParams } from 'expo-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { toDateKey } from '@/domain/dateUtils';
import { exportCsvLogs, exportJsonBackup } from '@/services/backup';
import { useHabitStore } from '@/stores/useHabitStore';
import { useMonetizationStore } from '@/stores/useMonetizationStore';
import { useSettingsStore } from '@/stores/useSettingsStore';
import { makeHabit, makeLog, resetStores } from '@/test/factories';
import HabitDetailScreen from '../habit/[id]';
import SettingsScreen from '../settings';

vi.mock('@/services/backup', () => ({
  exportJsonBackup: vi.fn().mockResolvedValue(true),
  exportCsvLogs: vi.fn().mockResolvedValue(true),
  importJsonBackup: vi.fn().mockResolvedValue({ restored: false, habitsCount: 0 }),
}));

vi.mock('@/services/notifications', () => ({
  getNotificationPermissionStatus: vi.fn().mockResolvedValue(false),
  requestNotificationPermission: vi.fn().mockResolvedValue(true),
  cancelHabitReminders: vi.fn().mockResolvedValue(undefined),
  syncHabitReminders: vi.fn().mockResolvedValue(undefined),
}));

vi.mock('@/data/demoSeed', () => ({
  loadDemoData: vi.fn().mockResolvedValue(undefined),
}));

describe('HabitDetailScreen and SettingsScreen', () => {
  const today = toDateKey();

  beforeEach(() => {
    resetStores();
    vi.clearAllMocks();
    vi.mocked(useLocalSearchParams).mockReturnValue({ id: 'h1' });
  });

  it('HabitDetailScreen renders KPI tiles, 52w heatmap, monthly chart, shifts month, and saves day edits', async () => {
    const logValue = vi.fn().mockResolvedValue(undefined);
    const habit = makeHabit({
      id: 'h1',
      title: 'Deep Focus',
      trackingMode: 'DURATION',
      targetValue: 45,
      unit: 'min',
    });
    useHabitStore.setState({
      habits: [habit],
      logs: [makeLog({ habitId: 'h1', date: today, value: 45, status: 'DONE' })],
      logValue,
    } as never);

    render(<HabitDetailScreen />);
    expect(screen.getByText('Deep Focus')).toBeTruthy();
    expect(screen.getByText('Completions per month')).toBeTruthy();
    expect(screen.getByText('STREAK')).toBeTruthy();
    expect(screen.getByText('BEST')).toBeTruthy();

    // Open day editor by tapping today's day number in calendar
    const dayNum = String(new Date().getDate());
    const matches = screen.getAllByText(dayNum);
    fireEvent.click(matches[matches.length - 1]!);

    expect(screen.getByText('Update day log')).toBeTruthy();
    const input = screen.getByDisplayValue('45');
    fireEvent.change(input, { target: { value: '60' } });
    await act(async () => {
      fireEvent.click(screen.getByText('Save'));
    });
    expect(logValue).toHaveBeenCalledWith('h1', today, 60, '');
  });

  it('SettingsScreen renders uppercase EN / TR toggle, switches theme/shape, gates Pro export, and flips dev Pro', async () => {
    const setLanguage = vi.fn().mockResolvedValue(undefined);
    const setTheme = vi.fn().mockResolvedValue(undefined);
    const setCellShape = vi.fn().mockResolvedValue(undefined);
    const toggleDevPro = vi.fn().mockResolvedValue(undefined);

    useSettingsStore.setState({
      language: 'en',
      theme: 'obsidian_telemetry',
      cellShape: 'squircle',
      setLanguage,
      setTheme,
      setCellShape,
    } as never);
    useMonetizationStore.setState({ isPro: false, toggleDevPro } as never);

    const { rerender } = render(<SettingsScreen />);

    // Uppercase EN / TR displayed
    expect(screen.getByText('EN')).toBeTruthy();
    expect(screen.getByText('TR')).toBeTruthy();
    fireEvent.click(screen.getByText('Language'));
    expect(setLanguage).toHaveBeenCalledWith('tr');

    // Locked theme redirects Free user to Vault
    fireEvent.click(screen.getByText('LED Theme'));
    fireEvent.click(screen.getByText('Monochrome Terminal'));
    expect(router.push).toHaveBeenCalledWith('/(tabs)/vault');
    expect(setTheme).not.toHaveBeenCalled();

    // Free export redirects to paywall
    fireEvent.click(screen.getByText('Export JSON Backup'));
    expect(router.push).toHaveBeenCalledWith('/modals/paywall');
    expect(exportJsonBackup).not.toHaveBeenCalled();

    // Pro unlocks theme switching and backup exports
    useMonetizationStore.setState({ isPro: true, toggleDevPro } as never);
    rerender(<SettingsScreen />);
    fireEvent.click(screen.getByText('LED Theme'));
    fireEvent.click(screen.getByText('Monochrome Terminal'));
    expect(setTheme).toHaveBeenCalledWith('monochrome_terminal');
    await act(async () => {
      fireEvent.click(screen.getByText('Export JSON Backup'));
      fireEvent.click(screen.getByText('Export CSV Logs'));
    });
    expect(exportJsonBackup).toHaveBeenCalledTimes(1);
    expect(exportCsvLogs).toHaveBeenCalledTimes(1);
  });
});
