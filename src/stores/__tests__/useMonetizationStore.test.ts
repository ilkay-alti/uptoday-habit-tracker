import { beforeEach, describe, expect, it, vi } from 'vitest';
import { INTERSTITIAL_POLICY } from '@/services/monetization';
import { resetStores } from '@/test/factories';
import { useMonetizationStore } from '../useMonetizationStore';

const mocks = vi.hoisted(() => ({
  progressUpdate: vi.fn().mockResolvedValue(undefined),
  purchasePlan: vi.fn(),
  restorePurchases: vi.fn(),
  showInterstitialAd: vi.fn(),
}));

vi.mock('@/data/repositories/ProgressRepo', () => ({
  ProgressRepo: {
    update: mocks.progressUpdate,
  },
}));

vi.mock('@/services/monetization', async () => {
  const actual = await vi.importActual<typeof import('@/services/monetization')>(
    '@/services/monetization'
  );
  return {
    ...actual,
    mockMonetizationAdapter: {
      ...actual.mockMonetizationAdapter,
      purchasePlan: mocks.purchasePlan,
      restorePurchases: mocks.restorePurchases,
      showInterstitialAd: mocks.showInterstitialAd,
    },
  };
});

describe('useMonetizationStore', () => {
  beforeEach(() => {
    resetStores();
    vi.clearAllMocks();
    mocks.purchasePlan.mockResolvedValue({ success: true, plan: 'yearly' });
    mocks.restorePurchases.mockResolvedValue({ isPro: false });
    mocks.showInterstitialAd.mockResolvedValue({ shown: true });
  });

  it('activates Pro and persists on successful purchase, leaves state untouched on failure', async () => {
    expect(await useMonetizationStore.getState().purchasePlan('yearly')).toBe(true);
    expect(useMonetizationStore.getState().isPro).toBe(true);
    expect(mocks.progressUpdate).toHaveBeenCalledWith({ isPro: true });

    resetStores();
    vi.clearAllMocks();
    mocks.purchasePlan.mockResolvedValueOnce({ success: false, plan: 'monthly' });
    expect(await useMonetizationStore.getState().purchasePlan('monthly')).toBe(false);
    expect(useMonetizationStore.getState().isPro).toBe(false);
    expect(mocks.progressUpdate).not.toHaveBeenCalled();
  });

  it('restores Pro only when adapter confirms active entitlement', async () => {
    expect(await useMonetizationStore.getState().restorePurchases()).toBe(false);
    expect(useMonetizationStore.getState().isPro).toBe(false);
    expect(mocks.progressUpdate).not.toHaveBeenCalled();

    mocks.restorePurchases.mockResolvedValueOnce({ isPro: true });
    expect(await useMonetizationStore.getState().restorePurchases()).toBe(true);
    expect(useMonetizationStore.getState().isPro).toBe(true);
    expect(mocks.progressUpdate).toHaveBeenCalledWith({ isPro: true });
  });

  it('toggles dev Pro flag symmetrically and persists each flip', async () => {
    await useMonetizationStore.getState().toggleDevPro();
    expect(useMonetizationStore.getState().isPro).toBe(true);
    await useMonetizationStore.getState().toggleDevPro();
    expect(useMonetizationStore.getState().isPro).toBe(false);
    expect(mocks.progressUpdate).toHaveBeenNthCalledWith(1, { isPro: true });
    expect(mocks.progressUpdate).toHaveBeenNthCalledWith(2, { isPro: false });
  });

  it('blocks interstitials on check_in, enforces session cap and cooldown, and tracks timestamps', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-03-15T10:00:00.000Z'));

    // Never on check_in
    expect(await useMonetizationStore.getState().tryShowInterstitial('check_in')).toBe(false);
    expect(mocks.showInterstitialAd).not.toHaveBeenCalled();

    // First valid trigger succeeds
    expect(await useMonetizationStore.getState().tryShowInterstitial('share_complete')).toBe(true);
    expect(useMonetizationStore.getState().sessionInterstitialCount).toBe(1);
    expect(useMonetizationStore.getState().lastInterstitialAt).toBe(Date.now());

    // Blocked by session cap even after cooldown
    vi.advanceTimersByTime(INTERSTITIAL_POLICY.cooldownMs + 1000);
    expect(await useMonetizationStore.getState().tryShowInterstitial('navigation')).toBe(false);
    expect(mocks.showInterstitialAd).toHaveBeenCalledTimes(1);

    // If adapter reports shown=false, session counter must NOT increment
    resetStores();
    mocks.showInterstitialAd.mockResolvedValueOnce({ shown: false });
    expect(await useMonetizationStore.getState().tryShowInterstitial('navigation')).toBe(false);
    expect(useMonetizationStore.getState().sessionInterstitialCount).toBe(0);
    expect(useMonetizationStore.getState().lastInterstitialAt).toBeNull();

    vi.useRealTimers();
  });
});
