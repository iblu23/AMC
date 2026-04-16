'use client';

import {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useMemo,
    useState,
    type ReactNode,
} from 'react';
import { useLocale, useMessages } from 'next-intl';

type SupportedLocale = 'pl' | 'en' | 'de';
type TranslationOptions = Record<string, unknown> & { defaultValue?: string };
type MessagesMap = Record<string, unknown>;

interface LocaleContextValue {
    locale: SupportedLocale;
    t: (key: string, optionsOrDefault?: string | TranslationOptions) => string;
    changeLanguage: (locale: SupportedLocale) => Promise<void>;
}

const LocaleContext = createContext<LocaleContextValue | undefined>(undefined);

function normalizeLocale(locale: string): SupportedLocale {
    if (locale === 'en' || locale === 'de' || locale === 'pl') {
        return locale;
    }
    return 'pl';
}

const localeLoaders: Record<SupportedLocale, () => Promise<MessagesMap>> = {
    pl: () => import('@/i18n/locales/pl.json').then((module) => module.default as MessagesMap),
    en: () => import('@/i18n/locales/en.json').then((module) => module.default as MessagesMap),
    de: () => import('@/i18n/locales/de.json').then((module) => module.default as MessagesMap),
};

function resolveMessage(messages: MessagesMap, key: string): string | undefined {
    const value = key.split('.').reduce<unknown>((acc, part) => {
        if (!acc || typeof acc !== 'object') {
            return undefined;
        }

        return (acc as Record<string, unknown>)[part];
    }, messages);

    return typeof value === 'string' ? value : undefined;
}

function interpolate(template: string, options?: Record<string, unknown>): string {
    if (!options) {
        return template;
    }

    return template.replace(/\{(\w+)\}/g, (match, variableName: string) => {
        const value = options[variableName];
        if (value === undefined || value === null) {
            return match;
        }
        return String(value);
    });
}

export function LocaleProvider({ children }: { children: ReactNode }) {
    const localeFromRoute = normalizeLocale(useLocale());
    const routeMessages = useMessages() as MessagesMap;

    const [locale, setLocale] = useState<SupportedLocale>(localeFromRoute);
    const [messagesByLocale, setMessagesByLocale] = useState<Record<SupportedLocale, MessagesMap>>({
        pl: localeFromRoute === 'pl' ? routeMessages : {},
        en: localeFromRoute === 'en' ? routeMessages : {},
        de: localeFromRoute === 'de' ? routeMessages : {},
    });

    useEffect(() => {
        setLocale(localeFromRoute);
        setMessagesByLocale((previous) => ({
            ...previous,
            [localeFromRoute]:
                Object.keys(previous[localeFromRoute]).length > 0
                    ? previous[localeFromRoute]
                    : routeMessages,
        }));
    }, [localeFromRoute, routeMessages]);

    const changeLanguage = useCallback(
        async (nextLocale: SupportedLocale) => {
            if (locale === nextLocale) {
                return;
            }

            if (Object.keys(messagesByLocale[nextLocale]).length === 0) {
                const loadedMessages = await localeLoaders[nextLocale]();
                setMessagesByLocale((previous) => ({
                    ...previous,
                    [nextLocale]: loadedMessages,
                }));
            }

            setLocale(nextLocale);
        },
        [locale, messagesByLocale]
    );

    const t = useCallback(
        (key: string, optionsOrDefault?: string | TranslationOptions): string => {
            const options =
                typeof optionsOrDefault === 'object'
                    ? (optionsOrDefault as TranslationOptions)
                    : undefined;
            const defaultValue =
                typeof optionsOrDefault === 'string' ? optionsOrDefault : options?.defaultValue;

            const localeMessages =
                messagesByLocale[locale] && Object.keys(messagesByLocale[locale]).length > 0
                    ? messagesByLocale[locale]
                    : messagesByLocale.pl;

            const resolved =
                resolveMessage(localeMessages, key) ?? resolveMessage(messagesByLocale.pl, key);
            if (!resolved) {
                return defaultValue ?? key;
            }

            return interpolate(resolved, options);
        },
        [locale, messagesByLocale]
    );

    const value = useMemo(
        () => ({
            locale,
            t,
            changeLanguage,
        }),
        [changeLanguage, locale, t]
    );

    return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
}

export function useLocaleContext() {
    const context = useContext(LocaleContext);
    if (!context) {
        throw new Error('useLocaleContext must be used within LocaleProvider');
    }
    return context;
}
