'use client';

import { useLocaleContext } from '@/contexts/LocaleContext';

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
    const { t: translate, locale, changeLanguage } = useLocaleContext();

    const t = (key: string, optionsOrDefault?: string | Record<string, unknown>): string => {
        try {
            if (optionsOrDefault && typeof optionsOrDefault === 'object') {
                return translate(key, optionsOrDefault);
            }

            return translate(key, optionsOrDefault);
        } catch {
            if (typeof optionsOrDefault === 'string') {
                return optionsOrDefault;
            }
            if (optionsOrDefault && typeof optionsOrDefault === 'object') {
                const { defaultValue } = optionsOrDefault as Record<string, unknown>;
                if (typeof defaultValue === 'string') return defaultValue;
            }
            return key;
        }
    };

    return {
        t,
        i18n: {
            language: locale,
            resolvedLanguage: locale,
            changeLanguage: (lang: string) => {
                const normalized = (lang || '').split('-')[0] as 'pl' | 'en' | 'de';
                if (normalized !== 'pl' && normalized !== 'en' && normalized !== 'de') {
                    return Promise.resolve();
                }
                return changeLanguage(normalized);
            },
        },
    };
}

export function useTranslations() {
    const { t } = useLocaleContext();
    return t;
}

// Mock initReactI18next for compatibility with legacy i18n setup
export const initReactI18next = {
    type: '3rdParty' as const,
    init: () => {},
};
