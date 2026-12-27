import { create } from 'zustand';
import { ProgressRepo } from '@/data/repositories/ProgressRepo';
import type { BadgeCode, Habit, HabitLog, UnlockedBadge, UserProgress } from '@/data/types';
import {
  evaluateUnlockedBadges,
  getLevelProgress,
  REWARD_CONSTANTS,
  SHOP_ITEMS,
} from '@/domain/xpCalculator';
import { mockMonetizationAdapter } from '@/services/monetization';
import type { CellShape, ThemeId } from '@/theme/tokens';
import { useSettingsStore } from './useSettingsStore';

export interface FloatingToastEvent {
  id: number;
  label: string;
  accent: string;
}

interface GamificationState {
  xp: number;
  level: number;
  coins: number;
  freezeTokens: number;
  unlockedItems: string[];
  badges: UnlockedBadge[];
  toasts: FloatingToastEvent[];
  lastDailySweepDate: string | null;
  hydrate: (p: UserProgress, badges: UnlockedBadge[]) => void;
  pushToast: (label: string, accent: string) => void;
  dismissToast: (id: number) => void;
  applyRewards: (xpDelta: number, coinsDelta: number, sweepDate?: string) => Promise<void>;
  spendFreezeToken: () => Promise<boolean>;
  purchaseOrEquipShopItem: (itemId: string) => Promise<'purchased' | 'equipped' | 'insufficient'>;
  grantRewardedAdCoins: () => Promise<number>;
  checkBadges: (habits: Habit[], logs: HabitLog[], todayKey: string) => Promise<BadgeCode[]>;
}

let toastSeq = 1;

export const useGamificationStore = create<GamificationState>((set, get) => ({
  xp: 0,
  level: 1,
  coins: 50,
  freezeTokens: 1,
  unlockedItems: [],
  badges: [],
  toasts: [],
  lastDailySweepDate: null,

  hydrate: (p, badges) =>
    set({
      xp: p.xp,
      level: p.level,
      coins: p.coins,
      freezeTokens: p.freezeTokens,
      unlockedItems: p.unlockedItems,
      badges,
    }),

  pushToast: (label, accent) => {
    const id = toastSeq;
    toastSeq += 1;
    set((s) => ({ toasts: [...s.toasts.slice(-2), { id, label, accent }] }));
  },

  dismissToast: (id) =>
    set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),

  applyRewards: async (xpDelta, coinsDelta, sweepDate) => {
    if (xpDelta === 0 && coinsDelta === 0 && !sweepDate) return;
    const state = get();
    const nextXp = Math.max(0, state.xp + xpDelta);
    const nextCoins = Math.max(0, state.coins + coinsDelta);
    const nextLevel = getLevelProgress(nextXp).level;

    set({
      xp: nextXp,
      level: nextLevel,
      coins: nextCoins,
      lastDailySweepDate: sweepDate ?? state.lastDailySweepDate,
    });
    await ProgressRepo.update({
      xp: nextXp,
      level: nextLevel,
      coins: nextCoins,
    });
  },

  spendFreezeToken: async () => {
    const state = get();
    if (state.freezeTokens <= 0) return false;
    const next = state.freezeTokens - 1;
    set({ freezeTokens: next });
    await ProgressRepo.update({ freezeTokens: next });
    return true;
  },

  purchaseOrEquipShopItem: async (itemId) => {
    const item = SHOP_ITEMS.find((x) => x.id === itemId);
    if (!item) return 'insufficient';
    const state = get();

    if (item.kind === 'CONSUMABLE') {
      if (state.coins < item.cost) return 'insufficient';
      const nextCoins = state.coins - item.cost;
      const nextTokens = state.freezeTokens + 1;
      set({ coins: nextCoins, freezeTokens: nextTokens });
      await ProgressRepo.update({ coins: nextCoins, freezeTokens: nextTokens });
      return 'purchased';
    }

    const owned = state.unlockedItems.includes(item.id);
    if (owned) {
      if (item.kind === 'SHAPE') {
        await useSettingsStore.getState().setCellShape(item.value as CellShape);
      } else {
        await useSettingsStore.getState().setTheme(item.value as ThemeId);
      }
      return 'equipped';
    }

    if (state.coins < item.cost) return 'insufficient';
    const nextCoins = state.coins - item.cost;
    const nextUnlocked = [...state.unlockedItems, item.id];
    set({ coins: nextCoins, unlockedItems: nextUnlocked });
    await ProgressRepo.update({ coins: nextCoins, unlockedItems: nextUnlocked });

    if (item.kind === 'SHAPE') {
      await useSettingsStore.getState().setCellShape(item.value as CellShape);
    } else {
      await useSettingsStore.getState().setTheme(item.value as ThemeId);
    }
    return 'purchased';
  },

  grantRewardedAdCoins: async () => {
    const res = await mockMonetizationAdapter.showRewardedAd();
    if (!res.rewarded) return 0;
    const amount = res.coins || REWARD_CONSTANTS.rewardedAdCoins;
    const nextCoins = get().coins + amount;
    set({ coins: nextCoins });
    await ProgressRepo.update({ coins: nextCoins });
    return amount;
  },

  checkBadges: async (habits, logs, todayKey) => {
    const already = get().badges.map((b) => b.code);
    const newly = evaluateUnlockedBadges({
      habits,
      logs,
      alreadyUnlocked: already,
      todayKey,
    });
    if (newly.length > 0) {
      const unlockedRows: UnlockedBadge[] = [];
      for (const code of newly) {
        unlockedRows.push(await ProgressRepo.unlockBadge(code));
      }
      set((s) => ({ badges: [...unlockedRows, ...s.badges] }));
    }
    return newly;
  },
}));
