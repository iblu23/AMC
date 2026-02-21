/** NEXT.JS PREP: [Status: REPLACE]
 * Replace i18next with next-intl. Translation JSON files are compatible.
 * 
 * BLOCKERS:
 * - i18next + react-i18next + LanguageDetector → next-intl
 * - localStorage language cache → next-intl middleware handles locale detection
 * - useTranslation() → useTranslations() from next-intl
 * - t('key') → t('key') (same pattern, different import)
 * 
 * ACTION: Copy src/i18n/locales/*.json → messages/*.json
 * Create src/i18n.ts for next-intl config, middleware.ts for locale routing.
 */
import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import LanguageDetector from 'i18next-browser-languagedetector';

// Import translation files
import en from './locales/en.json';
import pl from './locales/pl.json';
import de from './locales/de.json';

const resources = {
    en: {
        translation: en,
    },
    pl: {
        translation: pl,
    },
    de: {
        translation: de,
    },
};

// Clear any cached language on first load to ensure Polish default
if (typeof window !== 'undefined' && !localStorage.getItem('amc-language-initialized')) {
    localStorage.removeItem('i18nextLng');
    localStorage.setItem('amc-language-initialized', 'true');
}

i18n.use(LanguageDetector)
    .use(initReactI18next)
    .init({
        resources,
        lng: 'pl', // Force Polish as default language
        fallbackLng: 'pl',
        debug: false,

        interpolation: {
            escapeValue: false,
        },

        detection: {
            order: ['localStorage', 'navigator', 'htmlTag'],
            caches: ['localStorage'],
            lookupLocalStorage: 'i18nextLng',
        },

        // Handle language variants (e.g., en-US -> en)
        load: 'languageOnly',
        supportedLngs: ['pl', 'en', 'de'],
        nonExplicitSupportedLngs: true,
    });

export default i18n;
