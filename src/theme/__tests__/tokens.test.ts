import { describe, expect, it } from 'vitest';
import { APP_THEMES, SHARE_CARD_THEMES } from '../themes';
import { hexToRgba, MATRIX_INK_COLORS, radii, SIGNALS } from '../tokens';

describe('Calm OLED Precision theme tokens', () => {
  it('enforces calm OLED palette tokens and rounded radii without neon hexes', () => {
    const t = APP_THEMES.obsidian_telemetry;
    expect(t.canvas).toBe('#000000');
    expect(t.surface).toBe('#141417');
    expect(t.recessed).toBe('#1C1C21');
    expect(t.border).toBe('rgba(255, 255, 255, 0.06)');
    expect(t.textPrimary).toBe('#F4F4F6');
    expect(t.textSecondary).toBe('#8E8E93');
    expect(t.textMuted).toBe('#5C5C66');
    expect(SIGNALS.mint).toBe('#10B981');
    expect(SIGNALS.cyan).toBe('#38BDF8');
    expect(SIGNALS.coral).toBe('#F43F5E');
    expect(SIGNALS.amber).toBe('#F59E0B');
    expect(radii.card).toBe(16);
    expect(radii.well).toBe(10);
    expect(radii.cell).toBe(2.5);
  });

  it('defines exactly 21 unique calm habit color swatches (3x7) with zero duplicates', () => {
    expect(MATRIX_INK_COLORS).toHaveLength(21);
    const hexes = new Set(MATRIX_INK_COLORS.map((c) => c.hex.toUpperCase()));
    expect(hexes.size).toBe(21);
    for (const c of MATRIX_INK_COLORS) {
      expect(c.hex).toMatch(/^#[0-9A-Fa-f]{6}$/);
    }
  });

  it('defines 4 app themes, 3 share card themes, and hexToRgba helper', () => {
    expect(Object.keys(APP_THEMES)).toHaveLength(4);
    expect(Object.keys(SHARE_CARD_THEMES)).toEqual(['obsidian', 'carbon', 'chalk']);
    expect(hexToRgba('#10B981', 0.12)).toBe('rgba(16, 185, 129, 0.12)');
    expect(hexToRgba('#10B981', 1.5)).toBe('rgba(16, 185, 129, 1)');
  });
});
