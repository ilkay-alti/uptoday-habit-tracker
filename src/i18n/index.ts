import { useCallback } from 'react';
import { useSettingsStore } from '@/stores/useSettingsStore';
import { getDict, resolveLocale, translate } from './core';

export { getDict, resolveLocale, translate };

export function useI18n() {
  const locale = useSettingsStore((s) => s.language);
  const dict = getDict(locale);

  const t = useCallback(
    (key: string, params?: Record<string, string | number>) =>
      translate(locale, key, params),
    [locale]
  );

  return { locale, dict, t };
}
