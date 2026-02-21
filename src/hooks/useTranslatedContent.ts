import { useTranslation } from 'react-i18next';
import { useCallback } from 'react';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || '/api';

/**
 * Hook that returns the current language code for use in API calls.
 * Frontend components should pass `?lang=xx` to API endpoints
 * to get translated content from the database.
 */
export function useContentLang(): string {
    const { i18n } = useTranslation();
    const lang = (i18n.resolvedLanguage || i18n.language || 'pl').split('-')[0];
    return lang;
}

/**
 * Builds a URL with the lang query parameter appended.
 * If lang is 'pl' (default), no param is added (server returns Polish by default).
 */
export function useApiUrlWithLang() {
    const lang = useContentLang();

    const buildUrl = useCallback(
        (endpoint: string, extraParams?: Record<string, string>) => {
            const params = new URLSearchParams(extraParams);
            if (lang && lang !== 'pl') {
                params.set('lang', lang);
            }
            const queryString = params.toString();
            return `${API_BASE_URL}${endpoint}${queryString ? '?' + queryString : ''}`;
        },
        [lang]
    );

    return { lang, buildUrl };
}

/**
 * Helper: given a field value from the API response and a translation key fallback,
 * returns the API value if it exists, otherwise falls back to the i18n translation key.
 * This allows DB content to override static translations when available.
 */
export function useContentWithFallback() {
    const { t } = useTranslation();

    const getContent = useCallback(
        (apiValue: string | undefined | null, i18nKey: string): string => {
            if (apiValue && apiValue.trim()) return apiValue;
            return t(i18nKey);
        },
        [t]
    );

    return getContent;
}
