import { describe, expect, it } from 'vitest';
import en from '../locales/en.json';
import tr from '../locales/tr.json';
import { resolveSupportedLocale } from '../localeResolver';

function flattenKeys(obj: Record<string, unknown>, prefix = ''): string[] {
  const keys: string[] = [];
  for (const [k, v] of Object.entries(obj)) {
    const path = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === 'object' && !Array.isArray(v)) {
      keys.push(...flattenKeys(v as Record<string, unknown>, path));
    } else {
      keys.push(path);
    }
  }
  return keys.sort();
}

function getValueByPath(obj: Record<string, unknown>, path: string): unknown {
  return path.split('.').reduce<unknown>((acc, key) => {
    if (acc && typeof acc === 'object') {
      return (acc as Record<string, unknown>)[key];
    }
    return undefined;
  }, obj);
}

describe('i18n locales (en & tr)', () => {
  it('keeps 100% key parity and non-empty strings between en.json and tr.json', () => {
    const enKeys = flattenKeys(en);
    const trKeys = flattenKeys(tr);

    expect(enKeys.length).toBeGreaterThan(20);
    expect(trKeys).toEqual(enKeys);

    for (const key of enKeys) {
      const enVal = getValueByPath(en, key);
      const trVal = getValueByPath(tr, key);
      expect(typeof enVal).toBe('string');
      expect(typeof trVal).toBe('string');
      expect((enVal as string).trim().length).toBeGreaterThan(0);
      expect((trVal as string).trim().length).toBeGreaterThan(0);
    }
  });

  it('resolves supported locales with English-first default', () => {
    expect(resolveSupportedLocale('tr')).toBe('tr');
    expect(resolveSupportedLocale('tr-TR')).toBe('tr');
    expect(resolveSupportedLocale('en-US')).toBe('en');
    expect(resolveSupportedLocale('de-DE')).toBe('en');
    expect(resolveSupportedLocale(undefined)).toBe('en');
    expect(resolveSupportedLocale(null)).toBe('en');
  });
});
