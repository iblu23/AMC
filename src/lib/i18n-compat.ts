'use client';

import { useTranslations, useLocale } from 'next-intl';

/**
 * Compatibility wrapper for react-i18next's useTranslation hook
 * Bridges to next-intl for Next.js App Router compatibility
 *
 * react-i18next API:
 *   t('key')                        → simple lookup
 *   t('key', 'Default text')        → lookup with string fallback
 *   t('key', { count: 2 })          → lookup with interpolation params
 *   t('key', { defaultValue: '…' }) → lookup with defaultValue in options
 */
export function useTranslation() {
    const translations = useTranslations();
    const locale = useLocale();

    const t = (key: string, optionsOrDefault?: string | Record<string, unknown>) => {
        try {
            // If second arg is an object, it may contain interpolation params
            if (optionsOrDefault && typeof optionsOrDefault === 'object') {
                // Extract defaultValue if present (react-i18next convention)
                const { defaultValue, ...params } = optionsOrDefault as Record<string, unknown>;
                try {
                    // Pass interpolation params to next-intl
                    return translations(key, params as Record<string, string | number>);
                } catch {
                    // Suppress console errors for missing translations
                    // Key missing — use defaultValue or key
                    if (typeof defaultValue === 'string') return defaultValue;
                    return key;
                }
            }
            return translations(key);
        } catch {
            // Suppress console errors for missing translations
            // If key doesn't exist, return default value or key
            if (typeof optionsOrDefault === 'string') {
                return optionsOrDefault;
            }
            return key;
        }
    };

    return {
        t,
        i18n: {
            language: locale,
            resolvedLanguage: locale,
            changeLanguage: (_lang: string) => {
                // Language switching handled by next-intl middleware + router.push
                return Promise.resolve();
            },
        },
    };
}

// Re-export for components that import directly
export { useTranslations };

// Mock initReactI18next for compatibility with legacy i18n setup
export const initReactI18next = {
    type: '3rdParty' as const,
    init: () => {},
};
