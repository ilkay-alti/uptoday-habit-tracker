import { describe, expect, it } from 'vitest';
import { resolveLocale, translate } from '../core';
import { en } from '../en';
import { tr } from '../tr';

function flattenKeys(obj: Record<string, unknown>, prefix = ''): string[] {
  const out: string[] = [];
  for (const [k, v] of Object.entries(obj)) {
    const path = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === 'object' && !Array.isArray(v)) {
      out.push(...flattenKeys(v as Record<string, unknown>, path));
    } else {
      out.push(path);
    }
  }
  return out.sort();
}

describe('i18n dictionaries', () => {
  it('keeps 100% key parity between EN and TR dictionaries', () => {
    const enKeys = flattenKeys(en as unknown as Record<string, unknown>);
    const trKeys = flattenKeys(tr as unknown as Record<string, unknown>);
    expect(enKeys.length).toBeGreaterThan(80);
    expect(trKeys).toEqual(enKeys);
  });

  it('resolves device locales and interpolates parameters cleanly', () => {
    expect(resolveLocale('tr-TR')).toBe('tr');
    expect(resolveLocale('en-US')).toBe('en');
    expect(resolveLocale(undefined)).toBe('en');
    expect(translate('en', 'vault.levelLabel', { level: 4, rank: 'SYSTEM ARCHITECT' })).toBe(
      'LEVEL 4 · SYSTEM ARCHITECT'
    );
    expect(translate('tr', 'home.maxBadge', { value: '30m' })).toBe('MAKS 30m');
  });
});
