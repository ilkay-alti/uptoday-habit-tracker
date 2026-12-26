export type SupportedLocale = 'en' | 'tr';

export function resolveSupportedLocale(rawCode: string | null | undefined): SupportedLocale {
  if (!rawCode) {
    return 'en';
  }
  const normalized = rawCode.trim().toLowerCase();
  if (normalized === 'tr' || normalized.startsWith('tr-') || normalized.startsWith('tr_')) {
    return 'tr';
  }
  return 'en';
}
