'use client';

import { useTranslations, useLocale } from 'next-intl';

/**
 * Compatibility wrapper for react-i18next's useTranslation hook
 * Bridges to next-intl for Next.js App Router compatibility
 */
export function useTranslation() {
    const translations = useTranslations();
    const locale = useLocale();

    // Wrapper function that matches react-i18next API
    const t = (key: string, defaultValue?: string | Record<string, unknown>) => {
        try {
            return translations(key);
        } catch {
            // If key doesn't exist, return default value or key
            if (typeof defaultValue === 'string') {
                return defaultValue;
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
                // Language switching in Next.js App Router is handled by middleware/routing
                // This is a no-op for compatibility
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
