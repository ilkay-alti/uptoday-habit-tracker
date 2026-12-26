import { create } from 'zustand';
import type { BadgeId } from '@/catalog/badges';
import type { SoundPackId } from '@/catalog/shopItems';
import type { SupportedLocale } from '@/i18n/localeResolver';
import type { HabitRankName } from '@/theme/tokens';

export interface RewardToastItem {
  id: string;
  xp: number;
  coins: number;
  wasCritical?: boolean;
  label?: string;
}

export type CelebrationModalItem =
  | {
      id: string;
      type: 'level_up';
      habitName: string;
      newLevel: number;
      newRank: HabitRankName;
    }
  | {
      id: string;
      type: 'badge_unlock';
      badgeId: BadgeId;
    }
  | {
      id: string;
      type: 'phoenix_comeback';
      bonusXp: number;
      bonusCoins: number;
    };

export interface ProfileSnapshot {
  totalXp: number;
  globalLevel: number;
  coins: number;
  streakFreezes: number;
  isPro: boolean;
  proExpiresAt: string | null;
  activeSoundPack: SoundPackId;
  locale: SupportedLocale;
}

interface AppState extends ProfileSnapshot {
  isDbReady: boolean;
  selectedYear: number;
  dataRevision: number;
  toasts: RewardToastItem[];
  celebrations: CelebrationModalItem[];
  setDbReady: (ready: boolean) => void;
  setSelectedYear: (year: number) => void;
  bumpDataRevision: () => void;
  hydrateProfile: (profile: ProfileSnapshot) => void;
  applyRewardDelta: (delta: {
    xpDelta: number;
    coinsDelta: number;
    newGlobalLevel?: number;
  }) => void;
  setLocale: (locale: SupportedLocale) => void;
  setActiveSoundPack: (pack: SoundPackId) => void;
  pushToast: (toast: RewardToastItem) => void;
  dismissToast: (id: string) => void;
  pushCelebration: (item: CelebrationModalItem) => void;
  shiftCelebration: () => void;
  reset: () => void;
}

const initialState: Omit<
  AppState,
  | 'setDbReady'
  | 'setSelectedYear'
  | 'bumpDataRevision'
  | 'hydrateProfile'
  | 'applyRewardDelta'
  | 'setLocale'
  | 'setActiveSoundPack'
  | 'pushToast'
  | 'dismissToast'
  | 'pushCelebration'
  | 'shiftCelebration'
  | 'reset'
> = {
  isDbReady: false,
  selectedYear: new Date().getFullYear(),
  dataRevision: 0,
  totalXp: 0,
  globalLevel: 1,
  coins: 0,
  streakFreezes: 0,
  isPro: false,
  proExpiresAt: null,
  activeSoundPack: 'default',
  locale: 'en',
  toasts: [],
  celebrations: [],
};

export const useAppStore = create<AppState>((set) => ({
  ...initialState,
  setDbReady: (ready) => set({ isDbReady: ready }),
  setSelectedYear: (year) => set({ selectedYear: year }),
  bumpDataRevision: () => set((state) => ({ dataRevision: state.dataRevision + 1 })),
  hydrateProfile: (profile) => set({ ...profile }),
  applyRewardDelta: ({ xpDelta, coinsDelta, newGlobalLevel }) =>
    set((state) => ({
      totalXp: Math.max(0, state.totalXp + xpDelta),
      coins: Math.max(0, state.coins + coinsDelta),
      globalLevel: newGlobalLevel ?? state.globalLevel,
    })),
  setLocale: (locale) => set({ locale }),
  setActiveSoundPack: (activeSoundPack) => set({ activeSoundPack }),
  pushToast: (toast) =>
    set((state) => ({
      toasts: [...state.toasts.slice(-3), toast],
    })),
  dismissToast: (id) =>
    set((state) => ({
      toasts: state.toasts.filter((t) => t.id !== id),
    })),
  pushCelebration: (item) =>
    set((state) => ({
      celebrations: [...state.celebrations, item],
    })),
  shiftCelebration: () =>
    set((state) => ({
      celebrations: state.celebrations.slice(1),
    })),
  reset: () => set({ ...initialState, selectedYear: new Date().getFullYear() }),
}));
