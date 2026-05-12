/**
 * Exchange Rates Hook - Client-side fetching and caching of NBP exchange rates
 *
 * Fetches live exchange rates from the backend exchange-rates endpoint
 * (which is backed by NBP and shared with price-list conversion logic).
 */

'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';

export interface ExchangeRate {
    code: string;
    currency: string;
    mid: number;
    // Calculated multiplier (1 / mid) for converting from PLN
    multiplier: number;
}

export interface ExchangeRatesData {
    baseCurrency: string;
    effectiveDate: string | null;
    rates: ExchangeRate[];
    fetchedAt: string | null;
    source: 'nbp' | 'backend' | 'fallback';
    /** Phase 3: immutable FX revision token — e.g. "2026-05-12-a4f0b2". */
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

// Fallback rates in case NBP API is unavailable
const FALLBACK_RATES: ExchangeRate[] = [
    { code: 'PLN', currency: 'Polish Złoty', mid: 1, multiplier: 1 },
    { code: 'EUR', currency: 'Euro', mid: 4.35, multiplier: 0.2299 },
    { code: 'USD', currency: 'US Dollar', mid: 4.05, multiplier: 0.2469 },
];

// Cache key for localStorage — versioned so old entries are automatically ignored.
const RATES_CACHE_KEY = 'amc-exchange-rates-v2';
const CACHE_DURATION_MS = 30 * 60 * 1000; // 30 minutes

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
            throw new Error(`NBP API error: ${response.status}`);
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
        rates: FALLBACK_RATES,
        fetchedAt: null,
        source: 'fallback',
        revision: null,
    };
}

/**
 * Hook to fetch and manage exchange rates from NBP API
 *
 * Features:
 * - Fetches live rates from NBP API
 * - Client-side caching to minimize API calls
 * - Fallback to cached rates on failure
 * - Supports manual refresh
 *
 * @param options.refreshInterval - Optional interval to auto-refresh rates (in ms)
 */
export function useExchangeRates(options?: { refreshInterval?: number }) {
    const [isRetrying, setIsRetrying] = useState(false);

    const query = useQuery({
        queryKey: ['exchange-rates', 'nbp'],
        queryFn: fetchExchangeRatesFromBackend,
        staleTime: CACHE_DURATION_MS,
        gcTime: CACHE_DURATION_MS * 2,
        placeholderData: () => getCachedRates() ?? undefined,
        refetchOnWindowFocus: false,
        retry: 2,
        retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 10000),
    });

    // Handle errors with fallback
    const data = useMemo<ExchangeRatesData>(() => {
        if (query.data) {
            return query.data;
        }
        return getFallbackRates();
    }, [query.data]);

    // Manual refresh function
    const refresh = useCallback(async () => {
        setIsRetrying(true);
        try {
            // Clear cache and refetch
            if (typeof window !== 'undefined') {
                localStorage.removeItem(RATES_CACHE_KEY);
            }
            await query.refetch();
        } finally {
            setIsRetrying(false);
        }
    }, [query]);

    // Auto-refresh if interval is specified
    useEffect(() => {
        if (!options?.refreshInterval || options.refreshInterval <= 0) return;

        const interval = setInterval(() => {
            refresh();
        }, options.refreshInterval);

        return () => clearInterval(interval);
    }, [options?.refreshInterval, refresh]);

    return {
        rates: data,
        isLoading: query.isLoading,
        isError: query.isError,
        error: query.error,
        isFetching: query.isFetching,
        isRetrying,
        refresh,
        isStale: query.isStale,
    };
}

/**
 * Convert amount from PLN to target currency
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
 * Format converted amount with proper locale and currency
 */
export function formatConvertedAmount(amount: number, currency: string, locale?: string): string {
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
        // Fallback for unsupported currencies
        return `${amount.toFixed(2)} ${currency}`;
    }
}

/**
 * Get currency option for display in dropdown
 */
export function getCurrencyOption(rate: ExchangeRate): {
    code: string;
    label: string;
    symbol: string;
    region: string;
    flag: string;
} {
    const symbolMap: Record<string, string> = {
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

    const flagMap: Record<string, string> = {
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

    return {
        code: rate.code,
        label: rate.currency,
        symbol: symbolMap[rate.code] ?? rate.code,
        region: rate.currency,
        flag: flagMap[rate.code] ?? '🏳️',
    };
}

export default useExchangeRates;
