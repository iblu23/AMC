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

    const t = (key: string, optionsOrDefault?: string | Record<string, unknown>): string => {
        try {
            // If second arg is an object, it may contain interpolation params
            if (optionsOrDefault && typeof optionsOrDefault === 'object') {
                // Extract defaultValue if present (react-i18next convention)
                const { defaultValue, ...params } = optionsOrDefault as Record<string, unknown>;
                
                // Check if key exists by trying to access it
                // next-intl throws on missing keys, so we wrap in try-catch
                try {
                    const result = translations(key, params as Record<string, string | number>);
                    // Ensure result is a string
                    const resultStr = typeof result === 'string' ? result : String(result);
                    // If result is the key itself (not found), use default
                    if (resultStr === key && defaultValue) {
                        return typeof defaultValue === 'string' ? defaultValue : key;
                    }
                    return resultStr;
                } catch {
                    // next-intl threw an error - key missing or invalid message
                    if (typeof defaultValue === 'string') return defaultValue;
                    // For count/pluralization errors, try to return a simple fallback
                    if (params?.count !== undefined) {
                        return `${params.count} ${key}`;
                    }
                    return key;
                }
            }
            
            // Simple key lookup with string default
            try {
                const result = translations(key);
                // Ensure result is a string
                const resultStr = typeof result === 'string' ? result : String(result);
                if (resultStr === key && typeof optionsOrDefault === 'string') {
                    return optionsOrDefault;
                }
                return resultStr;
            } catch {
                // Key missing - return default or key
                if (typeof optionsOrDefault === 'string') {
                    return optionsOrDefault;
                }
                return key;
            }
        } catch {
            // Final fallback - suppress all errors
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
