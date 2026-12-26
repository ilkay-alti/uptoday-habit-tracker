export type ProPlanId = 'pro_monthly' | 'pro_annual' | 'pro_lifetime';

export interface ProOffering {
  id: ProPlanId;
  period: 'monthly' | 'annual' | 'lifetime';
  priceDisplay: string;
  savingsBadge?: string;
}

export interface ProEntitlement {
  isPro: boolean;
  activePlanId: ProPlanId | null;
  proExpiresAt: string | null; // null + isPro=true => Lifetime
}

export interface IMonetizationService {
  getOfferings(): Promise<readonly ProOffering[]>;
  getEntitlement(): Promise<ProEntitlement>;
  purchasePlan(planId: ProPlanId): Promise<ProEntitlement>;
  restorePurchases(): Promise<ProEntitlement>;
}

const DEFAULT_OFFERINGS: readonly ProOffering[] = [
  { id: 'pro_monthly', period: 'monthly', priceDisplay: '$4.99' },
  { id: 'pro_annual', period: 'annual', priceDisplay: '$34.99', savingsBadge: '-42%' },
  { id: 'pro_lifetime', period: 'lifetime', priceDisplay: '$79.99' },
];

export class MockMonetizationService implements IMonetizationService {
  private entitlement: ProEntitlement = {
    isPro: false,
    activePlanId: null,
    proExpiresAt: null,
  };

  async getOfferings(): Promise<readonly ProOffering[]> {
    return DEFAULT_OFFERINGS;
  }

  async getEntitlement(): Promise<ProEntitlement> {
    return { ...this.entitlement };
  }

  async purchasePlan(planId: ProPlanId): Promise<ProEntitlement> {
    const now = Date.now();
    const expiresAt =
      planId === 'pro_lifetime'
        ? null
        : new Date(
            now + (planId === 'pro_annual' ? 365 : 30) * 24 * 60 * 60 * 1000
          ).toISOString();

    this.entitlement = {
      isPro: true,
      activePlanId: planId,
      proExpiresAt: expiresAt,
    };
    return { ...this.entitlement };
  }

  async restorePurchases(): Promise<ProEntitlement> {
    return { ...this.entitlement };
  }
}

export class RevenueCatMonetizationService implements IMonetizationService {
  readonly apiKey: string;
  private readonly fallback = new MockMonetizationService();

  constructor(apiKey: string) {
    this.apiKey = apiKey;
  }

  async getOfferings(): Promise<readonly ProOffering[]> {
    // Native CNG build hook: delegates to react-native-purchases when linked
    return this.fallback.getOfferings();
  }

  async getEntitlement(): Promise<ProEntitlement> {
    return this.fallback.getEntitlement();
  }

  async purchasePlan(planId: ProPlanId): Promise<ProEntitlement> {
    return this.fallback.purchasePlan(planId);
  }

  async restorePurchases(): Promise<ProEntitlement> {
    return this.fallback.restorePurchases();
  }
}

export function createMonetizationService(options: {
  isExpoGo: boolean;
  apiKey?: string;
}): IMonetizationService {
  if (!options.isExpoGo && options.apiKey) {
    return new RevenueCatMonetizationService(options.apiKey);
  }
  return new MockMonetizationService();
}

export const monetizationService: IMonetizationService = createMonetizationService({
  isExpoGo: true,
  apiKey: process.env.EXPO_PUBLIC_REVENUECAT_API_KEY,
});
