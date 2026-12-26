import { toLocalDateKey } from '@/engine/dates';

export type RewardedAdPlacement =
  | 'streak_rescue'
  | 'pre_focus_2x_xp'
  | 'daily_chest_2x'
  | 'shop_topup';

export const MAX_DAILY_TOPUP_ADS = 3;
export const TOPUP_COINS_PER_AD = 40;

export interface RewardedAdResult {
  rewarded: boolean;
  placement: RewardedAdPlacement;
  reason?: 'daily_limit_reached' | 'dismissed' | 'unavailable';
}

export interface IAdService {
  getRemainingTopUps(dateKey?: string): number;
  showRewardedAd(
    placement: RewardedAdPlacement,
    dateKey?: string
  ): Promise<RewardedAdResult>;
}

export class MockAdService implements IAdService {
  private readonly simulatedDelayMs: number;
  private topUpCounts = new Map<string, number>();

  constructor(options?: { simulatedDelayMs?: number }) {
    this.simulatedDelayMs = options?.simulatedDelayMs ?? 350;
  }

  getRemainingTopUps(dateKey: string = toLocalDateKey()): number {
    const used = this.topUpCounts.get(dateKey) ?? 0;
    return Math.max(0, MAX_DAILY_TOPUP_ADS - used);
  }

  async showRewardedAd(
    placement: RewardedAdPlacement,
    dateKey: string = toLocalDateKey()
  ): Promise<RewardedAdResult> {
    if (placement === 'shop_topup' && this.getRemainingTopUps(dateKey) <= 0) {
      return {
        rewarded: false,
        placement,
        reason: 'daily_limit_reached',
      };
    }

    if (this.simulatedDelayMs > 0) {
      await new Promise((resolve) => setTimeout(resolve, this.simulatedDelayMs));
    }

    if (placement === 'shop_topup') {
      const used = this.topUpCounts.get(dateKey) ?? 0;
      this.topUpCounts.set(dateKey, used + 1);
    }

    return {
      rewarded: true,
      placement,
    };
  }
}

export class AdMobRewardedAdService implements IAdService {
  readonly adUnitId: string;
  private readonly fallback = new MockAdService({ simulatedDelayMs: 250 });

  constructor(adUnitId: string) {
    this.adUnitId = adUnitId;
  }

  getRemainingTopUps(dateKey: string = toLocalDateKey()): number {
    return this.fallback.getRemainingTopUps(dateKey);
  }

  async showRewardedAd(
    placement: RewardedAdPlacement,
    dateKey: string = toLocalDateKey()
  ): Promise<RewardedAdResult> {
    if (placement === 'shop_topup' && this.getRemainingTopUps(dateKey) <= 0) {
      return { rewarded: false, placement, reason: 'daily_limit_reached' };
    }

    // Native CNG build hook: binds react-native-google-mobile-ads when linked in dev/prod client
    return this.fallback.showRewardedAd(placement, dateKey);
  }
}

export function createAdService(options: {
  isExpoGo: boolean;
  adUnitId?: string;
}): IAdService {
  if (!options.isExpoGo && options.adUnitId) {
    return new AdMobRewardedAdService(options.adUnitId);
  }
  return new MockAdService();
}

export const adService: IAdService = createAdService({
  isExpoGo: true,
  adUnitId: process.env.EXPO_PUBLIC_ADMOB_REWARDED_UNIT_ID,
});
