import * as Localization from 'expo-localization';
import { createInstance, type i18n as I18nInstance } from 'i18next';
import { initReactI18next } from 'react-i18next';
import { resolveSupportedLocale, type SupportedLocale } from './localeResolver';
import en from './locales/en.json';
import tr from './locales/tr.json';

const i18n: I18nInstance = createInstance();

export function detectDeviceLocale(): SupportedLocale {
  const locales = Localization.getLocales();
  return resolveSupportedLocale(locales[0]?.languageCode);
}

let initialized = false;

export function initI18n(preferredLocale?: SupportedLocale): I18nInstance {
  const lng = preferredLocale ?? detectDeviceLocale();

  if (!initialized) {
    initialized = true;
    void i18n.use(initReactI18next).init({
      lng,
      fallbackLng: 'en',
      resources: {
        en: { translation: en },
        tr: { translation: tr },
      },
      interpolation: {
        escapeValue: false,
      },
    });
  } else if (i18n.language !== lng) {
    void i18n.changeLanguage(lng);
  }

  return i18n;
}

export { i18n, resolveSupportedLocale, type SupportedLocale };
