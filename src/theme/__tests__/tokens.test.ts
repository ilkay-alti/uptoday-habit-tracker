import { describe, expect, it } from 'vitest';
import {
  cardFrames,
  colors,
  heatmapMetrics,
  heatmapPalettes,
  radii,
  rankAccentColors,
  spacing,
  typography,
} from '../tokens';

const HEX_COLOR_RE = /^#[0-9A-Fa-f]{6}$/;

describe('theme tokens', () => {
  it('defines obsidian dark-mode surface palette', () => {
    expect(colors.bg).toBe('#0B0D10');
    expect(colors.surface).toBe('#14171D');
    expect(colors.border).toBe('#222730');
    expect(colors.heatmapTodayRing).toBe('#FFFFFF');
  });

  it('provides 2 free default palettes and 5 Coin Shop palettes with 5 intensity levels each', () => {
    const all = Object.values(heatmapPalettes);
    const free = all.filter((p) => p.tier === 'free');
    const shop = all.filter((p) => p.tier === 'shop');

    expect(free).toHaveLength(2);
    expect(shop).toHaveLength(5);

    for (const palette of all) {
      expect(palette.levels).toHaveLength(5);
      expect(palette.levels[0]).toBe(colors.heatmapEmpty);
      for (const hex of palette.levels) {
        expect(hex).toMatch(HEX_COLOR_RE);
      }
      if (palette.tier === 'free') {
        expect(palette.priceCoins).toBe(0);
      } else {
        expect(palette.priceCoins).toBeGreaterThanOrEqual(150);
        expect(palette.priceCoins).toBeLessThanOrEqual(400);
      }
    }
  });

  it('defines default card frame plus 4 shop frames in 250-500 coin range', () => {
    const frames = Object.values(cardFrames);
    expect(frames).toHaveLength(5);
    expect(cardFrames.default.priceCoins).toBe(0);

    const paidFrames = frames.filter((f) => f.id !== 'default');
    expect(paidFrames).toHaveLength(4);
    for (const frame of paidFrames) {
      expect(frame.priceCoins).toBeGreaterThanOrEqual(250);
      expect(frame.priceCoins).toBeLessThanOrEqual(500);
    }
  });

  it('defines all 5 RPG habit rank accent colors and layout metrics', () => {
    expect(Object.keys(rankAccentColors)).toEqual([
      'Apprentice',
      'Practitioner',
      'Artisan',
      'Master',
      'Legend',
    ]);
    expect(heatmapMetrics.rows).toBe(7);
    expect(heatmapMetrics.columns).toBe(53);
    expect(spacing.md).toBe(16);
    expect(radii.pill).toBe(999);
    expect(typography.monoStat.fontVariant).toContain('tabular-nums');
  });
});
