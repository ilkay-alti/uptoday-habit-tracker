import { describe, expect, it } from 'vitest';
import { BADGE_CATALOG } from '../badges';
import { FRAME_CATALOG } from '../frames';
import { PALETTE_CATALOG } from '../palettes';
import { SHOP_ITEMS, SOUND_PACK_CATALOG } from '../shopItems';

describe('static catalogs', () => {
  it('defines exactly 15 unique MVP achievement badges including required specials', () => {
    expect(BADGE_CATALOG).toHaveLength(15);

    const ids = new Set<string>(BADGE_CATALOG.map((b) => b.id));
    expect(ids.size).toBe(15);

    const requiredSpecials = [
      'night_owl',
      'early_bird',
      'phoenix_comeback',
      'critical_striker',
      'streak_7',
      'streak_30',
      'streak_100',
      'deep_work_10h',
      'deep_work_50h',
      'deep_work_100h',
      'perfect_week',
    ];
    for (const id of requiredSpecials) {
      expect(ids.has(id)).toBe(true);
    }
  });

  it('seeds all required Coin Shop items with exact pricing rules', () => {
    expect(PALETTE_CATALOG).toHaveLength(7);
    expect(FRAME_CATALOG).toHaveLength(5);
    expect(SOUND_PACK_CATALOG).toHaveLength(5);

    const paidSounds = SOUND_PACK_CATALOG.filter((s) => s.priceCoins > 0);
    expect(paidSounds).toHaveLength(4);
    for (const sound of paidSounds) {
      expect(sound.priceCoins).toBe(200);
    }

    const byId = new Map(SHOP_ITEMS.map((item) => [item.id, item]));
    expect(byId.get('streak_freeze_shield')?.priceCoins).toBe(120);
    expect(byId.get('xp_potion_2x')?.priceCoins).toBe(80);
    expect(byId.get('extra_habit_slot_7d')?.priceCoins).toBe(250);
    expect(byId.get('extra_habit_slot_7d')?.durationDays).toBe(7);

    // Every shop item has a unique id and non-negative price
    expect(byId.size).toBe(SHOP_ITEMS.length);
    for (const item of SHOP_ITEMS) {
      expect(item.priceCoins).toBeGreaterThan(0);
    }
  });
});
