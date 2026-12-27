import { describe, expect, it } from 'vitest';
import { APP_THEMES, SHARE_CARD_THEMES } from '../themes';
import { hexToRgba, MATRIX_INK_COLORS, radii, SIGNALS } from '../tokens';

describe('Obsidian Telemetry theme tokens', () => {
  it('enforces exact 90/8/2 obsidian palette tokens and radii', () => {
    const t = APP_THEMES.obsidian_telemetry;
    expect(t.canvas).toBe('#0E0F12');
    expect(t.surface).toBe('#16181D');
    expect(t.recessed).toBe('#101216');
    expect(t.border).toBe('#242730');
    expect(t.textPrimary).toBe('#EFEFE9');
    expect(t.textSecondary).toBe('#7E8494');
    expect(t.emptyCell).toBe('#1E2129');
    expect(SIGNALS.mint).toBe('#2EE59D');
    expect(SIGNALS.cyan).toBe('#22D3EE');
    expect(SIGNALS.coral).toBe('#FF5468');
    expect(SIGNALS.amber).toBe('#FFB020');
    expect(radii.card).toBe(10);
    expect(radii.well).toBe(6);
  });

  it('defines exactly 14 unique matrix ink swatches with zero duplicate hex values', () => {
    expect(MATRIX_INK_COLORS).toHaveLength(14);
    const hexes = new Set(MATRIX_INK_COLORS.map((c) => c.hex.toUpperCase()));
    expect(hexes.size).toBe(14);
    for (const c of MATRIX_INK_COLORS) {
      expect(c.hex).toMatch(/^#[0-9A-Fa-f]{6}$/);
    }
  });

  it('defines 4 app themes, 3 share card themes, and hexToRgba helper', () => {
    expect(Object.keys(APP_THEMES)).toHaveLength(4);
    expect(Object.keys(SHARE_CARD_THEMES)).toEqual(['obsidian', 'carbon', 'chalk']);
    expect(hexToRgba('#2EE59D', 0.3)).toBe('rgba(46, 229, 157, 0.3)');
    expect(hexToRgba('#2EE59D', 1.5)).toBe('rgba(46, 229, 157, 1)');
  });
});
