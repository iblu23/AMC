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

i18n.use(LanguageDetector)
    .use(initReactI18next)
    .init({
        resources,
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
