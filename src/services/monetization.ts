export type SubscriptionPlan = 'monthly' | 'yearly' | 'lifetime';

export const FREE_TIER_LIMITS = {
  maxActiveHabits: 4,
  maxRemindersPerHabit: 1,
} as const;

export const PRO_TIER_LIMITS = {
  maxActiveHabits: Number.POSITIVE_INFINITY,
  maxRemindersPerHabit: 3,
} as const;

export const INTERSTITIAL_POLICY = {
  maxPerSession: 1,
  cooldownMs: 5 * 60 * 1000, // 5 minutes
} as const;

export interface MonetizationAdapter {
  purchasePlan(plan: SubscriptionPlan): Promise<{ success: boolean; plan: SubscriptionPlan }>;
  restorePurchases(): Promise<{ isPro: boolean }>;
  showRewardedAd(): Promise<{ rewarded: boolean; coins: number }>;
  showInterstitialAd(): Promise<{ shown: boolean }>;
}

/** Dev/mock adapter wired identically to RevenueCat + AdMob signatures. */
export const mockMonetizationAdapter: MonetizationAdapter = {
  async purchasePlan(plan) {
    return { success: true, plan };
  },
  async restorePurchases() {
    return { isPro: false };
  },
  async showRewardedAd() {
    return { rewarded: true, coins: 25 };
  },
  async showInterstitialAd() {
    return { shown: true };
  },
};

export function canCreateMoreHabits(activeCount: number, isPro: boolean): boolean {
  if (isPro) return true;
  return activeCount < FREE_TIER_LIMITS.maxActiveHabits;
}

export function getMaxReminders(isPro: boolean): number {
  return isPro
    ? PRO_TIER_LIMITS.maxRemindersPerHabit
    : FREE_TIER_LIMITS.maxRemindersPerHabit;
}

export function canShowInterstitial(params: {
  isPro: boolean;
  sessionCount: number;
  lastShownAt: number | null;
  nowMs: number;
  trigger: 'check_in' | 'navigation' | 'share_complete';
}): boolean {
  if (params.isPro) return false;
  // NEVER show interstitials during daily check-ins
  if (params.trigger === 'check_in') return false;
  if (params.sessionCount >= INTERSTITIAL_POLICY.maxPerSession) return false;
  if (
    params.lastShownAt !== null &&
    params.nowMs - params.lastShownAt < INTERSTITIAL_POLICY.cooldownMs
  ) {
    return false;
  }
  return true;
}
