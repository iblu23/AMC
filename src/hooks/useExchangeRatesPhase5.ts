/**
 * useExchangeRates — Phase 5 Premium UX Architecture
 *
 * Key changes from previous version:
 * - Uses currencyStore for state management (optimistic updates, multi-tab sync)
 * - No client-side conversion logic (server is authoritative)
 * - Revision-aware caching with automatic invalidation
 * - Prefetching support for instant currency switching
 * - SSE-triggered refresh support
 *
 * Target UX:
 * user clicks currency -> UI updates instantly (no spinner, no blocking API)
 */

'use client';

import { useCallback, useEffect, useMemo, useRef } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
    useCurrencyStore,
    getEffectiveCurrency,
} from '@/stores/currencyStore';

// =============================================================================
// Types
// =============================================================================

export interface ExchangeRate {
    code: string;
    currency: string;
    mid: number;
    multiplier: number;
}

// Re-export for convenience
export type { DisplayCurrency } from '@/lib/currency';

export interface ExchangeRatesData {
    baseCurrency: string;
    effectiveDate: string | null;
    rates: ExchangeRate[];
    fetchedAt: string | null;
    source: 'nbp' | 'backend' | 'fallback';
    revision: string | null;
}

interface ExchangeRatesApiSnapshot {
    baseCurrency: 'PLN';
    rates: Record<string, number | null>;
    effectiveRates: Record<string, number | null>;
    fetchedAt: string | null;
    source: string;
    _meta?: {
        revision: string;
        effectiveDate: string | null;
        stale: boolean;
    };
}

interface ExchangeRatesApiResponse {
    success: boolean;
    data?: ExchangeRatesApiSnapshot;
    error?: string;
}

// =============================================================================
// Constants
// =============================================================================

const CACHE_DURATION_MS = 30 * 60 * 1000; // 30 minutes
const RATES_CACHE_KEY = 'amc-exchange-rates-v3';

// Priority currencies for quick access
const PRIORITY_CURRENCIES = ['PLN', 'EUR', 'USD', 'GBP', 'CHF'];

// =============================================================================
// Storage helpers
// =============================================================================

interface CachedRates {
    data: ExchangeRatesData;
    expiresAt: number;
    revision: string | null;
}

function getCachedRates(): ExchangeRatesData | null {
    if (typeof window === 'undefined') return null;

    try {
        const cached = localStorage.getItem(RATES_CACHE_KEY);
        if (!cached) return null;

        const parsed: CachedRates = JSON.parse(cached);
        if (Date.now() > parsed.expiresAt) {
            localStorage.removeItem(RATES_CACHE_KEY);
            return null;
        }

        return parsed.data;
    } catch {
        return null;
    }
}

function setCachedRates(data: ExchangeRatesData): void {
    if (typeof window === 'undefined') return;

    try {
        const cached: CachedRates = {
            data,
            expiresAt: Date.now() + CACHE_DURATION_MS,
            revision: data.revision,
        };
        localStorage.setItem(RATES_CACHE_KEY, JSON.stringify(cached));
    } catch {
        // Silently fail if localStorage is not available
    }
}

// Read localStorage once at module init — avoids sync I/O on every render
const _moduleInitCachedRates: ExchangeRatesData | null =
    typeof window !== 'undefined' ? getCachedRates() : null;

// =============================================================================
// Currency name/symbol/flag mappings
// =============================================================================

const CURRENCY_NAME_MAP: Record<string, string> = {
    PLN: 'Polish Złoty',
    EUR: 'Euro',
    USD: 'US Dollar',
    GBP: 'British Pound',
    CHF: 'Swiss Franc',
    CZK: 'Czech Koruna',
    SEK: 'Swedish Krona',
    NOK: 'Norwegian Krone',
    DKK: 'Danish Krone',
    JPY: 'Japanese Yen',
    CAD: 'Canadian Dollar',
    AUD: 'Australian Dollar',
    HUF: 'Hungarian Forint',
    TRY: 'Turkish Lira',
    RON: 'Romanian Leu',
    BGN: 'Bulgarian Lev',
    ISK: 'Icelandic Króna',
    BRL: 'Brazilian Real',
    MXN: 'Mexican Peso',
    SGD: 'Singapore Dollar',
    HKD: 'Hong Kong Dollar',
    NZD: 'New Zealand Dollar',
    KRW: 'South Korean Won',
    CNY: 'Chinese Yuan',
    INR: 'Indian Rupee',
    ZAR: 'South African Rand',
    ILS: 'Israeli New Shekel',
    THB: 'Thai Baht',
    UAH: 'Ukrainian Hryvnia',
    CLP: 'Chilean Peso',
    PHP: 'Philippine Peso',
    MYR: 'Malaysian Ringgit',
    IDR: 'Indonesian Rupiah',
};

const SYMBOL_MAP: Record<string, string> = {
    PLN: 'zł',
    EUR: '€',
    USD: '$',
    GBP: '£',
    CHF: 'CHF',
    CZK: 'Kč',
    SEK: 'kr',
    NOK: 'kr',
    DKK: 'kr',
    JPY: '¥',
    CAD: 'C$',
    AUD: 'A$',
    NZD: 'NZ$',
    SGD: 'S$',
    HKD: 'HK$',
    HUF: 'Ft',
    TRY: '₺',
    RON: 'lei',
    BGN: 'лв',
    ISK: 'kr',
    BRL: 'R$',
    MXN: 'MX$',
    ZAR: 'R',
    ILS: '₪',
    THB: '฿',
    CNY: '¥',
    KRW: '₩',
    INR: '₹',
    UAH: '₴',
    CLP: 'CLP$',
    PHP: '₱',
    MYR: 'RM',
    IDR: 'Rp',
    XDR: 'XDR',
};

const FLAG_MAP: Record<string, string> = {
    PLN: '🇵🇱',
    EUR: '🇪🇺',
    USD: '🇺🇸',
    GBP: '🇬🇧',
    CHF: '🇨🇭',
    CZK: '🇨🇿',
    SEK: '🇸🇪',
    NOK: '🇳🇴',
    DKK: '🇩🇰',
    JPY: '🇯🇵',
    CAD: '🇨🇦',
    AUD: '🇦🇺',
    NZD: '🇳🇿',
    SGD: '🇸🇬',
    HKD: '🇭🇰',
    HUF: '🇭🇺',
    TRY: '🇹🇷',
    RON: '🇷🇴',
    BGN: '🇧🇬',
    ISK: '🇮🇸',
    BRL: '🇧🇷',
    MXN: '🇲🇽',
    ZAR: '🇿🇦',
    ILS: '🇮🇱',
    THB: '🇹🇭',
    CNY: '🇨🇳',
    KRW: '🇰🇷',
    INR: '🇮🇳',
    UAH: '🇺🇦',
    CLP: '🇨🇱',
    PHP: '🇵🇭',
    MYR: '🇲🇾',
    IDR: '🇮🇩',
    XDR: '🏦',
};

// =============================================================================
// API fetch
// =============================================================================

async function fetchExchangeRatesFromBackend(): Promise<ExchangeRatesData> {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10000);

    try {
        const response = await fetch('/api/exchange-rates', {
            signal: controller.signal,
            headers: {
                Accept: 'application/json',
            },
            cache: 'no-store',
        });

        clearTimeout(timeout);

        if (!response.ok) {
            throw new Error(`Exchange rates API error: ${response.status}`);
        }

        const payload = (await response.json()) as ExchangeRatesApiResponse;
        if (!payload.success || !payload.data) {
            throw new Error(payload.error || 'Invalid exchange-rates response');
        }

        const snapshot = payload.data;
        const effectiveRates = snapshot.effectiveRates ?? snapshot.rates;

        const rates: ExchangeRate[] = Object.entries(effectiveRates)
            .filter(([code, multiplier]) => {
                if (code === 'PLN') return true;
                return (
                    typeof multiplier === 'number' && Number.isFinite(multiplier) && multiplier > 0
                );
            })
            .map(([code, multiplier]) => {
                const normalizedCode = code.toUpperCase();
                const numericMultiplier =
                    normalizedCode === 'PLN'
                        ? 1
                        : typeof multiplier === 'number' && Number.isFinite(multiplier)
                            ? multiplier
                            : 0;

                return {
                    code: normalizedCode,
                    currency: CURRENCY_NAME_MAP[normalizedCode] ?? normalizedCode,
                    mid: numericMultiplier > 0 ? 1 / numericMultiplier : 0,
                    multiplier: numericMultiplier,
                };
            });

        // Always include PLN as base currency
        const hasPln = rates.some((r) => r.code === 'PLN');
        if (!hasPln) {
            rates.unshift({
                code: 'PLN',
                currency: 'Polish Złoty',
                mid: 1,
                multiplier: 1,
            });
        }

        const result: ExchangeRatesData = {
            baseCurrency: 'PLN',
            effectiveDate: snapshot.fetchedAt ? snapshot.fetchedAt.slice(0, 10) : null,
            rates: rates.sort((a, b) => a.code.localeCompare(b.code)),
            fetchedAt: snapshot.fetchedAt ?? null,
            source: 'backend',
            revision: snapshot._meta?.revision ?? null,
        };

        // Cache the result
        setCachedRates(result);

        // Update store with new revision if changed
        if (snapshot._meta?.revision) {
            const store = useCurrencyStore.getState();
            if (store.cachedFxRevision !== snapshot._meta.revision) {
                store.handleFxRevisionChange(snapshot._meta.revision);
            }
        }

        return result;
    } catch (error) {
        clearTimeout(timeout);
        throw error;
    }
}

function getFallbackRates(): ExchangeRatesData {
    return {
        baseCurrency: 'PLN',
        effectiveDate: null,
        rates: [
            { code: 'PLN', currency: 'Polish Złoty', mid: 1, multiplier: 1 },
            { code: 'EUR', currency: 'Euro', mid: 4.35, multiplier: 0.2299 },
            { code: 'USD', currency: 'US Dollar', mid: 4.05, multiplier: 0.2469 },
        ],
        fetchedAt: null,
        source: 'fallback',
        revision: null,
    };
}

// =============================================================================
// Main hook
// =============================================================================

export interface UseExchangeRatesOptions {
    /** Auto-refresh interval in ms */
    refreshInterval?: number;
    /** Enable aggressive prefetching of common currencies */
    prefetch?: boolean;
}

export function useExchangeRates(options: UseExchangeRatesOptions = {}) {
    const store = useCurrencyStore();
    const isRetryingRef = useRef(false);

    // Hydrate store on mount — use stable getState() to avoid subscribing to all store changes
    useEffect(() => {
        const storeState = useCurrencyStore.getState();
        if (!storeState.isHydrated) {
            storeState.hydrateFromStorage();
        }
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    // TanStack Query for server data
    // placeholderData uses the module-level snapshot so it never re-reads localStorage
    const query = useQuery({
        queryKey: ['exchange-rates', 'nbp', 'phase5'],
        queryFn: fetchExchangeRatesFromBackend,
        staleTime: CACHE_DURATION_MS,
        gcTime: CACHE_DURATION_MS * 2,
        placeholderData: _moduleInitCachedRates ?? undefined,
        refetchOnWindowFocus: false,
        retry: 2,
        retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 10000),
    });

    // Data with fallback
    const data = useMemo<ExchangeRatesData>(() => {
        if (query.data) {
            return query.data;
        }
        return getFallbackRates();
    }, [query.data]);

    // Prefetch common currencies on mount
    // Use stable getState() ref to avoid re-running when unrelated store fields change
    useEffect(() => {
        if (!options.prefetch) return;
        if (!query.isSuccess) return;

        const storeState = useCurrencyStore.getState();
        if (!storeState.isPrefetching) {
            void storeState.prefetchCommonCurrencies();
        }
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [options.prefetch, query.isSuccess]);

    // SSE: connect to the revision stream for push-based cache invalidation.
    // When the server pushes a new FX revision, invalidate stale price caches.
    useEffect(() => {
        if (typeof window === 'undefined' || !('EventSource' in window)) return;

        let es: EventSource | null = null;
        let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
        let reconnectDelayMs = 2_000;

        function connect() {
            es = new EventSource('/api/prices/revisions/stream');

            es.onmessage = (event) => {
                try {
                    const payload = JSON.parse(event.data) as {
                        revision: number;
                        changedAt: string;
                        fxRevision?: string;
                    };
                    store.handleSsePriceUpdate(payload);
                    reconnectDelayMs = 2_000; // reset backoff on success
                } catch {
                    // Malformed event — ignore
                }
            };

            es.onerror = () => {
                es?.close();
                es = null;
                reconnectTimer = setTimeout(() => {
                    reconnectDelayMs = Math.min(reconnectDelayMs * 2, 30_000);
                    connect();
                }, reconnectDelayMs);
            };
        }

        connect();

        return () => {
            es?.close();
            if (reconnectTimer) clearTimeout(reconnectTimer);
        };
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    // Manual refresh — stable ref, only query.refetch identity matters
    const queryRefetch = query.refetch;
    const refresh = useCallback(async () => {
        isRetryingRef.current = true;
        try {
            if (typeof window !== 'undefined') {
                localStorage.removeItem(RATES_CACHE_KEY);
            }
            await queryRefetch();
        } finally {
            isRetryingRef.current = false;
        }
    }, [queryRefetch]);

    // Auto-refresh interval
    useEffect(() => {
        if (!options.refreshInterval || options.refreshInterval <= 0) return;

        const interval = setInterval(() => {
            void refresh();
        }, options.refreshInterval);

        return () => clearInterval(interval);
    }, [options.refreshInterval, refresh]);

    // Effective currency — subscribe only to the two fields that affect this value
    const currentCurrency = useCurrencyStore((s) => s.currentCurrency);
    const pendingCurrency = useCurrencyStore((s) => s.pendingCurrency);
    const effectiveCurrency = useMemo(
        () => pendingCurrency ?? currentCurrency,
        [currentCurrency, pendingCurrency]
    );

    return {
        // Rates data
        rates: data,
        isLoading: query.isLoading,
        isError: query.isError,
        error: query.error,
        isFetching: query.isFetching,
        isRetrying: isRetryingRef.current,
        refresh,
        isStale: query.isStale,

        // Currency selection (from store)
        currentCurrency: store.currentCurrency,
        pendingCurrency: store.pendingCurrency,
        effectiveCurrency,
        setCurrency: store.setCurrency,
        confirmCurrencyChange: store.confirmCurrencyChange,
        revertCurrencyChange: store.revertCurrencyChange,
        isCurrencySwitching: store.pendingCurrency !== null,

        // Cache state
        cachedFxRevision: store.cachedFxRevision,
        handleFxRevisionChange: store.handleFxRevisionChange,
        handleSseUpdate: store.handleSsePriceUpdate,

        // Prefetch
        isPrefetching: store.isPrefetching,
        prefetchCurrency: store.prefetchCurrency,
    };
}

// =============================================================================
// Utility functions (exported for components)
// =============================================================================

export interface CurrencyOption {
    code: string;
    label: string;
    symbol: string;
    region: string;
    flag: string;
}

export function getCurrencyFlag(code: string): string {
    return FLAG_MAP[code] ?? '🏳️';
}

export function getCurrencyOption(rate: ExchangeRate): CurrencyOption {
    return {
        code: rate.code,
        label: rate.currency,
        symbol: SYMBOL_MAP[rate.code] ?? rate.code,
        region: rate.currency,
        flag: FLAG_MAP[rate.code] ?? '🏳️',
    };
}

/**
 * Get priority currencies for quick select UI
 */
export function getPriorityCurrencyOptions(rates: ExchangeRate[]): CurrencyOption[] {
    return PRIORITY_CURRENCIES.map((code) => {
        const rate = rates.find((r) => r.code === code);
        if (rate) {
            return getCurrencyOption(rate);
        }
        // Fallback for missing rates
        return {
            code,
            label: CURRENCY_NAME_MAP[code] ?? code,
            symbol: SYMBOL_MAP[code] ?? code,
            region: CURRENCY_NAME_MAP[code] ?? code,
            flag: FLAG_MAP[code] ?? '🏳️',
        };
    });
}

/**
 * Format amount with proper locale and currency
 * This is PURELY PRESENTATIONAL - no conversion happens here
 */
export function formatAmount(amount: number, currency: string, locale?: string): string {
    const localeMap: Record<string, string> = {
        PLN: 'pl-PL',
        EUR: 'de-DE',
        USD: 'en-US',
        GBP: 'en-GB',
        CHF: 'de-CH',
        CZK: 'cs-CZ',
        SEK: 'sv-SE',
        NOK: 'nb-NO',
        DKK: 'da-DK',
        JPY: 'ja-JP',
        CAD: 'en-CA',
        AUD: 'en-AU',
        HUF: 'hu-HU',
        TRY: 'tr-TR',
        RON: 'ro-RO',
        BGN: 'bg-BG',
        ISK: 'is-IS',
        BRL: 'pt-BR',
        MXN: 'es-MX',
        SGD: 'en-SG',
        HKD: 'zh-HK',
        NZD: 'en-NZ',
        KRW: 'ko-KR',
        CNY: 'zh-CN',
        INR: 'hi-IN',
        ZAR: 'en-ZA',
        ILS: 'he-IL',
        THB: 'th-TH',
        UAH: 'uk-UA',
        CLP: 'es-CL',
        PHP: 'fil-PH',
        MYR: 'ms-MY',
        IDR: 'id-ID',
    };

    const formatterLocale = locale ?? localeMap[currency] ?? 'en-US';

    try {
        return new Intl.NumberFormat(formatterLocale, {
            style: 'currency',
            currency,
            minimumFractionDigits: 0,
            maximumFractionDigits: 2,
        }).format(amount);
    } catch {
        return `${amount.toFixed(2)} ${currency}`;
    }
}

// =============================================================================
// LEGACY COMPATIBILITY EXPORTS
// =============================================================================

/**
 * @deprecated Use server-provided multi-currency prices instead.
 * Client-side conversion is no longer the source of truth.
 */
export function convertFromPln(
    amountPln: number,
    targetCurrency: string,
    rates: ExchangeRate[]
): number | null {
    if (targetCurrency === 'PLN') return amountPln;

    const rate = rates.find((r) => r.code === targetCurrency);
    if (!rate || !Number.isFinite(rate.multiplier) || rate.multiplier <= 0) {
        return null;
    }

    return amountPln * rate.multiplier;
}

/**
 * @deprecated Use formatAmount instead.
 */
export function formatConvertedAmount(amount: number, currency: string, locale?: string): string {
    return formatAmount(amount, currency, locale);
}
