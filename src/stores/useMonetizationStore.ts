import { create } from 'zustand';
import { ProgressRepo } from '@/data/repositories/ProgressRepo';
import {
  canShowInterstitial,
  mockMonetizationAdapter,
  type SubscriptionPlan,
} from '@/services/monetization';

interface MonetizationState {
  isPro: boolean;
  sessionInterstitialCount: number;
  lastInterstitialAt: number | null;
  hydrate: (isPro: boolean) => void;
  purchasePlan: (plan: SubscriptionPlan) => Promise<boolean>;
  restorePurchases: () => Promise<boolean>;
  toggleDevPro: () => Promise<void>;
  tryShowInterstitial: (trigger: 'check_in' | 'navigation' | 'share_complete') => Promise<boolean>;
}

export const useMonetizationStore = create<MonetizationState>((set, get) => ({
  isPro: false,
  sessionInterstitialCount: 0,
  lastInterstitialAt: null,

  hydrate: (isPro) => set({ isPro }),

  purchasePlan: async (plan) => {
    const res = await mockMonetizationAdapter.purchasePlan(plan);
    if (res.success) {
      set({ isPro: true });
      await ProgressRepo.update({ isPro: true });
      return true;
    }
    return false;
  },

  restorePurchases: async () => {
    const res = await mockMonetizationAdapter.restorePurchases();
    if (res.isPro) {
      set({ isPro: true });
      await ProgressRepo.update({ isPro: true });
    }
    return res.isPro;
  },

  toggleDevPro: async () => {
    const next = !get().isPro;
    set({ isPro: next });
    await ProgressRepo.update({ isPro: next });
  },

  tryShowInterstitial: async (trigger) => {
    const state = get();
    const now = Date.now();
    if (
      !canShowInterstitial({
        isPro: state.isPro,
        sessionCount: state.sessionInterstitialCount,
        lastShownAt: state.lastInterstitialAt,
        nowMs: now,
        trigger,
      })
    ) {
      return false;
    }
    const res = await mockMonetizationAdapter.showInterstitialAd();
    if (res.shown) {
      set({
        sessionInterstitialCount: state.sessionInterstitialCount + 1,
        lastInterstitialAt: now,
      });
      return true;
    }
    return false;
  },
}));
