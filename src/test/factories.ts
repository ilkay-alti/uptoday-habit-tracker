import type { Habit, HabitLog, UserProgress } from '@/data/types';
import { setHapticsEnabledCache } from '@/services/haptics';
import { useGamificationStore } from '@/stores/useGamificationStore';
import { useHabitStore } from '@/stores/useHabitStore';
import { useMonetizationStore } from '@/stores/useMonetizationStore';
import { useSettingsStore } from '@/stores/useSettingsStore';

export function makeHabit(overrides: Partial<Habit> = {}): Habit {
  return {
    id: 'habit-1',
    title: 'Deep Focus',
    description: null,
    iconKind: 'ICON',
    iconValue: 'terminal',
    color: '#2EE59D',
    type: 'BUILD',
    quitSubmode: null,
    trackingMode: 'BINARY',
    targetValue: 1,
    unit: null,
    decimalPrecision: 1,
    quickStep: 1,
    presets: [],
    minViableGoal: null,
    graceLimit: null,
    timerStyle: 'COUNTDOWN',
    autoLogTimer: true,
    keepScreenAwake: true,
    moneySavedPerDay: null,
    triggerNote: null,
    scheduleType: 'DAILY',
    scheduleConfig: {},
    streakGoal: null,
    autoFreeze: false,
    quietReminderWhenDone: true,
    archived: false,
    sortOrder: 0,
    createdAt: '2026-01-01T00:00:00.000Z',
    categoryIds: [],
    ...overrides,
  };
}

export function makeLog(overrides: Partial<HabitLog> = {}): HabitLog {
  return {
    id: 'log-1',
    habitId: 'habit-1',
    date: '2026-03-15',
    value: 1,
    status: 'DONE',
    missReason: null,
    note: null,
    updatedAt: '2026-03-15T12:00:00.000Z',
    ...overrides,
  };
}

export function makeProgress(overrides: Partial<UserProgress> = {}): UserProgress {
  return {
    id: 1,
    xp: 0,
    level: 1,
    coins: 50,
    freezeTokens: 1,
    activeTheme: 'obsidian_telemetry',
    activeCellShape: 'squircle',
    unlockedItems: [],
    isPro: false,
    partialCountsForStreak: false,
    weekStartsOn: 1,
    hapticsEnabled: true,
    language: 'en',
    ...overrides,
  };
}

export function resetStores(): void {
  setHapticsEnabledCache(true);
  useSettingsStore.setState({
    theme: 'obsidian_telemetry',
    cellShape: 'squircle',
    language: 'en',
    partialCountsForStreak: false,
    weekStartsOn: 1,
    hapticsEnabled: true,
  });
  useMonetizationStore.setState({
    isPro: false,
    sessionInterstitialCount: 0,
    lastInterstitialAt: null,
  });
  useGamificationStore.setState({
    xp: 0,
    level: 1,
    coins: 50,
    freezeTokens: 1,
    unlockedItems: [],
    badges: [],
    toasts: [],
    lastDailySweepDate: null,
  });
  useHabitStore.setState({
    habits: [],
    archivedHabits: [],
    logs: [],
    reminders: [],
    categories: [],
    activeTimers: {},
    selectedCategoryId: null,
    loaded: false,
  });
}
