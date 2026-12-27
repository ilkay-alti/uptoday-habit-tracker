import { create } from 'zustand';
import { ProgressRepo } from '@/data/repositories/ProgressRepo';
import type { Locale, UserProgress } from '@/data/types';
import { setHapticsEnabledCache } from '@/services/haptics';
import type { CellShape, ThemeId } from '@/theme/tokens';

interface SettingsState {
  theme: ThemeId;
  cellShape: CellShape;
  language: Locale;
  partialCountsForStreak: boolean;
  weekStartsOn: 0 | 1;
  hapticsEnabled: boolean;
  hydrate: (p: UserProgress) => void;
  setTheme: (theme: ThemeId) => Promise<void>;
  setCellShape: (shape: CellShape) => Promise<void>;
  setLanguage: (language: Locale) => Promise<void>;
  setPartialCountsForStreak: (enabled: boolean) => Promise<void>;
  setWeekStartsOn: (day: 0 | 1) => Promise<void>;
  setHapticsEnabled: (enabled: boolean) => Promise<void>;
}

export const useSettingsStore = create<SettingsState>((set) => ({
  theme: 'obsidian_telemetry',
  cellShape: 'squircle',
  language: 'tr',
  partialCountsForStreak: false,
  weekStartsOn: 1,
  hapticsEnabled: true,

  hydrate: (p) => {
    setHapticsEnabledCache(p.hapticsEnabled);
    set({
      theme: p.activeTheme,
      cellShape: p.activeCellShape,
      language: p.language,
      partialCountsForStreak: p.partialCountsForStreak,
      weekStartsOn: p.weekStartsOn,
      hapticsEnabled: p.hapticsEnabled,
    });
  },

  setTheme: async (theme) => {
    set({ theme });
    await ProgressRepo.update({ activeTheme: theme });
  },

  setCellShape: async (cellShape) => {
    set({ cellShape });
    await ProgressRepo.update({ activeCellShape: cellShape });
  },

  setLanguage: async (language) => {
    set({ language });
    await ProgressRepo.update({ language });
  },

  setPartialCountsForStreak: async (partialCountsForStreak) => {
    set({ partialCountsForStreak });
    await ProgressRepo.update({ partialCountsForStreak });
  },

  setWeekStartsOn: async (weekStartsOn) => {
    set({ weekStartsOn });
    await ProgressRepo.update({ weekStartsOn });
  },

  setHapticsEnabled: async (hapticsEnabled) => {
    setHapticsEnabledCache(hapticsEnabled);
    set({ hapticsEnabled });
    await ProgressRepo.update({ hapticsEnabled });
  },
}));
