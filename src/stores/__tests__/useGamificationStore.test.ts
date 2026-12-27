import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getLevelProgress } from '@/domain/xpCalculator';
import { makeHabit, makeLog, makeProgress, resetStores } from '@/test/factories';
import { useGamificationStore } from '../useGamificationStore';
import { useSettingsStore } from '../useSettingsStore';

const mocks = vi.hoisted(() => ({
  progressUpdate: vi.fn().mockResolvedValue(undefined),
  unlockBadge: vi.fn(),
  showRewardedAd: vi.fn(),
}));

vi.mock('@/data/repositories/ProgressRepo', () => ({
  ProgressRepo: {
    update: mocks.progressUpdate,
    unlockBadge: mocks.unlockBadge,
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
      showRewardedAd: mocks.showRewardedAd,
    },
  };
});

describe('useGamificationStore', () => {
  beforeEach(() => {
    resetStores();
    vi.clearAllMocks();
    mocks.showRewardedAd.mockResolvedValue({ rewarded: true, coins: 25 });
    mocks.unlockBadge.mockImplementation(async (code: string) => ({
      id: `badge-${code}`,
      code,
      unlockedAt: '2026-03-15T12:00:00.000Z',
    }));
  });

  it('caps floating toast queue to 3 latest items and dismisses by id', () => {
    const store = useGamificationStore.getState();
    store.pushToast('+15 XP', '#2EE59D');
    store.pushToast('+20 XP', '#22D3EE');
    store.pushToast('+35 XP', '#FFB020');
    store.pushToast('+50 XP', '#FF5468');

    const toasts = useGamificationStore.getState().toasts;
    expect(toasts.map((t) => t.label)).toEqual(['+20 XP', '+35 XP', '+50 XP']);

    store.dismissToast(toasts[1]!.id);
    expect(useGamificationStore.getState().toasts.map((t) => t.label)).toEqual([
      '+20 XP',
      '+50 XP',
    ]);
  });

  it('hydrates and applies rewards with accurate level recalculation and floor at 0', async () => {
    useGamificationStore.getState().hydrate(makeProgress({ xp: 80, level: 1, coins: 40 }), []);

    // Zero delta & no sweepDate is a no-op
    await useGamificationStore.getState().applyRewards(0, 0);
    expect(mocks.progressUpdate).not.toHaveBeenCalled();

    // Positive XP triggers level recalculation and stores sweepDate
    await useGamificationStore.getState().applyRewards(120, 20, '2026-03-15');
    const state = useGamificationStore.getState();
    expect(state.xp).toBe(200);
    expect(state.coins).toBe(60);
    expect(state.level).toBe(getLevelProgress(200).level);
    expect(state.lastDailySweepDate).toBe('2026-03-15');
    expect(mocks.progressUpdate).toHaveBeenCalledWith({
      xp: 200,
      level: state.level,
      coins: 60,
    });

    // Negative deltas clamp at 0
    await useGamificationStore.getState().applyRewards(-999, -999);
    expect(useGamificationStore.getState().xp).toBe(0);
    expect(useGamificationStore.getState().coins).toBe(0);
  });

  it('handles freeze token spending atomically and rejects when zero', async () => {
    useGamificationStore.setState({ freezeTokens: 1 });
    expect(await useGamificationStore.getState().spendFreezeToken()).toBe(true);
    expect(useGamificationStore.getState().freezeTokens).toBe(0);
    expect(mocks.progressUpdate).toHaveBeenCalledWith({ freezeTokens: 0 });

    mocks.progressUpdate.mockClear();
    expect(await useGamificationStore.getState().spendFreezeToken()).toBe(false);
    expect(useGamificationStore.getState().freezeTokens).toBe(0);
    expect(mocks.progressUpdate).not.toHaveBeenCalled();
  });

  it('shop: rejects unknown/unaffordable items, purchases consumables, and never double-charges owned cosmetics', async () => {
    useGamificationStore.setState({ coins: 150, freezeTokens: 1, unlockedItems: [] });

    expect(await useGamificationStore.getState().purchaseOrEquipShopItem('nonexistent')).toBe(
      'insufficient'
    );
    expect(
      await useGamificationStore.getState().purchaseOrEquipShopItem('theme_phosphor_amber')
    ).toBe('insufficient');
    expect(useGamificationStore.getState().coins).toBe(150);
    expect(mocks.progressUpdate).not.toHaveBeenCalled();

    // Purchase shape_dot (cost 120) -> unlocks and auto-equips
    expect(await useGamificationStore.getState().purchaseOrEquipShopItem('shape_dot')).toBe(
      'purchased'
    );
    expect(useGamificationStore.getState().coins).toBe(30);
    expect(useGamificationStore.getState().unlockedItems).toContain('shape_dot');
    expect(useSettingsStore.getState().cellShape).toBe('dot');

    // Re-equipping owned shape_dot charges 0 coins even when balance < cost
    useSettingsStore.setState({ cellShape: 'squircle' });
    mocks.progressUpdate.mockClear();
    expect(await useGamificationStore.getState().purchaseOrEquipShopItem('shape_dot')).toBe(
      'equipped'
    );
    expect(useGamificationStore.getState().coins).toBe(30);
    expect(useSettingsStore.getState().cellShape).toBe('dot');

    // Purchase consumable streak_freeze (cost 60)
    useGamificationStore.setState({ coins: 60 });
    expect(await useGamificationStore.getState().purchaseOrEquipShopItem('streak_freeze')).toBe(
      'purchased'
    );
    expect(useGamificationStore.getState().coins).toBe(0);
    expect(useGamificationStore.getState().freezeTokens).toBe(2);
  });

  it('grants coins on rewarded ad completion and ignores dismissed ads', async () => {
    useGamificationStore.setState({ coins: 50 });
    expect(await useGamificationStore.getState().grantRewardedAdCoins()).toBe(25);
    expect(useGamificationStore.getState().coins).toBe(75);
    expect(mocks.progressUpdate).toHaveBeenCalledWith({ coins: 75 });

    mocks.showRewardedAd.mockResolvedValueOnce({ rewarded: false, coins: 0 });
    mocks.progressUpdate.mockClear();
    expect(await useGamificationStore.getState().grantRewardedAdCoins()).toBe(0);
    expect(useGamificationStore.getState().coins).toBe(75);
    expect(mocks.progressUpdate).not.toHaveBeenCalled();
  });

  it('evaluates and persists newly unlocked badges without duplicating existing ones', async () => {
    const habit = makeHabit({ id: 'h1' });
    const logs = [makeLog({ habitId: 'h1', date: '2026-03-15', status: 'DONE' })];

    const first = await useGamificationStore.getState().checkBadges([habit], logs, '2026-03-15');
    expect(first).toEqual(['FIRST_CHAIN']);
    expect(mocks.unlockBadge).toHaveBeenCalledTimes(1);
    expect(useGamificationStore.getState().badges.map((b) => b.code)).toContain('FIRST_CHAIN');

    mocks.unlockBadge.mockClear();
    const second = await useGamificationStore.getState().checkBadges([habit], logs, '2026-03-15');
    expect(second).toEqual([]);
    expect(mocks.unlockBadge).not.toHaveBeenCalled();
  });
});
