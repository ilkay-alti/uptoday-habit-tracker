import type { Locale } from '@/data/types';
import { en, type TranslationSchema } from './en';
import { tr } from './tr';

const DICTS: Record<Locale, TranslationSchema> = { en, tr };

export function resolveLocale(tag: string | null | undefined): Locale {
  if (!tag) return 'en';
  return tag.toLowerCase().startsWith('tr') ? 'tr' : 'en';
}

export function getDict(locale: Locale): TranslationSchema {
  return DICTS[locale] ?? en;
}

export function translate(
  locale: Locale,
  key: string,
  params?: Record<string, string | number>
): string {
  const dict = getDict(locale) as unknown as Record<string, unknown>;
  const raw = key.split('.').reduce<unknown>((acc, part) => {
    if (acc && typeof acc === 'object' && part in (acc as Record<string, unknown>)) {
      return (acc as Record<string, unknown>)[part];
    }
    return undefined;
  }, dict);

  if (typeof raw !== 'string') {
    return key;
  }

  if (!params) {
    return raw;
  }

  return raw.replace(/\{\{(\w+)\}\}/g, (_, k: string) =>
    params[k] !== undefined ? String(params[k]) : `{{${k}}}`
  );
}
