import { describe, expect, it } from 'vitest';
import {
  canCreateMoreHabits,
  canShowInterstitial,
  FREE_TIER_LIMITS,
  getMaxReminders,
  INTERSTITIAL_POLICY,
  mockMonetizationAdapter,
  PRO_TIER_LIMITS,
} from '../monetization';

describe('monetization policy', () => {
  it('enforces Free vs Pro habit and reminder caps at exact boundaries', () => {
    expect(canCreateMoreHabits(0, false)).toBe(true);
    expect(canCreateMoreHabits(FREE_TIER_LIMITS.maxActiveHabits - 1, false)).toBe(true);
    expect(canCreateMoreHabits(FREE_TIER_LIMITS.maxActiveHabits, false)).toBe(false);
    expect(canCreateMoreHabits(FREE_TIER_LIMITS.maxActiveHabits + 10, false)).toBe(false);
    expect(canCreateMoreHabits(100, true)).toBe(true);
    expect(getMaxReminders(false)).toBe(FREE_TIER_LIMITS.maxRemindersPerHabit);
    expect(getMaxReminders(true)).toBe(PRO_TIER_LIMITS.maxRemindersPerHabit);
  });

  it('never shows interstitials during check-ins, to Pro users, or when session cap hit', () => {
    expect(
      canShowInterstitial({
        isPro: false,
        sessionCount: 0,
        lastShownAt: null,
        nowMs: 1_000_000,
        trigger: 'check_in',
      })
    ).toBe(false);

    expect(
      canShowInterstitial({
        isPro: true,
        sessionCount: 0,
        lastShownAt: null,
        nowMs: 1_000_000,
        trigger: 'navigation',
      })
    ).toBe(false);

    expect(
      canShowInterstitial({
        isPro: false,
        sessionCount: INTERSTITIAL_POLICY.maxPerSession,
        lastShownAt: null,
        nowMs: 1_000_000,
        trigger: 'navigation',
      })
    ).toBe(false);
  });

  it('enforces exact interstitial cooldown boundary', () => {
    const base = 1_000_000;
    expect(
      canShowInterstitial({
        isPro: false,
        sessionCount: 0,
        lastShownAt: base,
        nowMs: base + INTERSTITIAL_POLICY.cooldownMs - 1,
        trigger: 'share_complete',
      })
    ).toBe(false);

    expect(
      canShowInterstitial({
        isPro: false,
        sessionCount: 0,
        lastShownAt: base,
        nowMs: base + INTERSTITIAL_POLICY.cooldownMs,
        trigger: 'share_complete',
      })
    ).toBe(true);

    expect(
      canShowInterstitial({
        isPro: false,
        sessionCount: 0,
        lastShownAt: null,
        nowMs: base,
        trigger: 'navigation',
      })
    ).toBe(true);
  });

  it('provides expected contract responses from mockMonetizationAdapter', async () => {
    await expect(mockMonetizationAdapter.purchasePlan('monthly')).resolves.toEqual({
      success: true,
      plan: 'monthly',
    });
    await expect(mockMonetizationAdapter.purchasePlan('lifetime')).resolves.toEqual({
      success: true,
      plan: 'lifetime',
    });
    await expect(mockMonetizationAdapter.restorePurchases()).resolves.toEqual({
      isPro: false,
    });
    await expect(mockMonetizationAdapter.showRewardedAd()).resolves.toEqual({
      rewarded: true,
      coins: 25,
    });
    await expect(mockMonetizationAdapter.showInterstitialAd()).resolves.toEqual({
      shown: true,
    });
  });
});
