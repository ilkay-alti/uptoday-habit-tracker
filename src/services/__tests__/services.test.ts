import { describe, expect, it, vi } from 'vitest';
import { MAX_DAILY_TOPUP_ADS, MockAdService } from '../ads';
import { createFeedbackService } from '../feedback';
import { MockMonetizationService } from '../monetization';

describe('MockAdService', () => {
  it('allows opt-in rewarded ads and enforces 3/day cap on shop_topup', async () => {
    const adService = new MockAdService({ simulatedDelayMs: 0 });
    const day1 = '2026-12-25';

    for (let i = 0; i < MAX_DAILY_TOPUP_ADS; i += 1) {
      expect(adService.getRemainingTopUps(day1)).toBe(MAX_DAILY_TOPUP_ADS - i);
      const res = await adService.showRewardedAd('shop_topup', day1);
      expect(res.rewarded).toBe(true);
    }

    // 4th top-up on same day is blocked
    expect(adService.getRemainingTopUps(day1)).toBe(0);
    const blocked = await adService.showRewardedAd('shop_topup', day1);
    expect(blocked.rewarded).toBe(false);
    expect(blocked.reason).toBe('daily_limit_reached');

    // Non-topup placements remain available
    const rescue = await adService.showRewardedAd('streak_rescue', day1);
    expect(rescue.rewarded).toBe(true);

    // Next calendar day resets daily top-up quota
    const day2 = '2026-12-26';
    expect(adService.getRemainingTopUps(day2)).toBe(MAX_DAILY_TOPUP_ADS);
  });
});

describe('MockMonetizationService', () => {
  it('exposes monthly, annual, and lifetime plans and updates entitlement on purchase', async () => {
    const service = new MockMonetizationService();
    const plans = await service.getOfferings();
    expect(plans.map((p) => p.id)).toEqual(['pro_monthly', 'pro_annual', 'pro_lifetime']);

    const initial = await service.getEntitlement();
    expect(initial.isPro).toBe(false);

    const purchased = await service.purchasePlan('pro_lifetime');
    expect(purchased.isPro).toBe(true);
    expect(purchased.proExpiresAt).toBeNull();

    const restored = await service.restorePurchases();
    expect(restored.isPro).toBe(true);
  });
});

describe('FeedbackService', () => {
  it('dispatches haptic and sound cues according to user preferences', async () => {
    const impact = vi.fn(async () => undefined);
    const notify = vi.fn(async () => undefined);
    const playCue = vi.fn(async () => undefined);

    const feedback = createFeedbackService({
      haptics: { impact, notify },
      audio: { playCue },
    });

    await feedback.trigger('habit_checkin', 'default');
    expect(impact).toHaveBeenCalledTimes(1);
    expect(playCue).toHaveBeenCalledWith('habit_checkin', 'default');

    feedback.setSoundEnabled(false);
    await feedback.trigger('level_up', 'crystal_chime');
    expect(notify).toHaveBeenCalledTimes(1);
    expect(playCue).toHaveBeenCalledTimes(1);
  });
});
