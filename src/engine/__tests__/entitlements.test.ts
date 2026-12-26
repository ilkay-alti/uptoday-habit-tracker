import { describe, expect, it } from 'vitest';
import {
  canCreateHabit,
  FREE_HABIT_LIMIT,
  getMaxActiveHabits,
  hasActiveExtraSlotPass,
  hasProAccess,
  isItemUnlocked,
} from '../entitlements';

describe('freemium & Pro entitlements engine', () => {
  const nowIso = '2026-12-25T12:00:00.000Z';

  it('evaluates Pro access for Lifetime, active subscription, and expired subscription', () => {
    expect(hasProAccess({ isPro: false, proExpiresAt: null }, nowIso)).toBe(false);
    expect(hasProAccess({ isPro: true, proExpiresAt: null }, nowIso)).toBe(true); // Lifetime
    expect(
      hasProAccess({ isPro: true, proExpiresAt: '2027-01-25T12:00:00.000Z' }, nowIso)
    ).toBe(true);
    expect(
      hasProAccess({ isPro: true, proExpiresAt: '2026-12-20T12:00:00.000Z' }, nowIso)
    ).toBe(false);
  });

  it('enforces 3-habit free limit, +1 slot with active 7-day pass, and unlimited for Pro', () => {
    expect(FREE_HABIT_LIMIT).toBe(3);

    const noPass = getMaxActiveHabits({
      isPro: false,
      proExpiresAt: null,
      inventory: [],
      nowIso,
    });
    expect(noPass).toBe(3);
    expect(canCreateHabit({ activeHabitCount: 2, maxHabits: noPass })).toBe(true);
    expect(canCreateHabit({ activeHabitCount: 3, maxHabits: noPass })).toBe(false);

    const activePassInventory = [
      {
        itemId: 'extra_habit_slot_7d',
        itemType: 'pass' as const,
        expiresAt: '2027-01-01T12:00:00.000Z',
      },
    ];
    expect(hasActiveExtraSlotPass(activePassInventory, nowIso)).toBe(true);
    expect(
      getMaxActiveHabits({
        isPro: false,
        proExpiresAt: null,
        inventory: activePassInventory,
        nowIso,
      })
    ).toBe(4);

    // Expired pass drops back to 3
    const expiredPassInventory = [
      {
        itemId: 'extra_habit_slot_7d',
        itemType: 'pass' as const,
        expiresAt: '2026-12-24T12:00:00.000Z',
      },
    ];
    expect(hasActiveExtraSlotPass(expiredPassInventory, nowIso)).toBe(false);

    // Pro gets Infinity
    expect(
      getMaxActiveHabits({
        isPro: true,
        proExpiresAt: null,
        inventory: [],
        nowIso,
      })
    ).toBe(Number.POSITIVE_INFINITY);
  });

  it('checks item unlock state for free items, purchased items, and Pro entitlements', () => {
    expect(
      isItemUnlocked({
        itemId: 'cyberpunk_neon',
        itemType: 'palette',
        proIncluded: true,
        isPro: true,
        ownedKeys: new Set(),
      })
    ).toBe(true);

    expect(
      isItemUnlocked({
        itemId: 'cyberpunk_neon',
        itemType: 'palette',
        proIncluded: true,
        isPro: false,
        ownedKeys: new Set(['palette:cyberpunk_neon']),
      })
    ).toBe(true);

    expect(
      isItemUnlocked({
        itemId: 'cyberpunk_neon',
        itemType: 'palette',
        proIncluded: true,
        isPro: false,
        ownedKeys: new Set(),
      })
    ).toBe(false);
  });
});
