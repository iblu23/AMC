/**
 * Exchange Rates Hook - Client-side fetching and caching of NBP exchange rates
 *
 * Fetches live exchange rates from the backend exchange-rates endpoint
 * (which is backed by NBP and shared with price-list conversion logic).
 */

'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import { convertPlnAmount, type DisplayCurrency, type ExchangeRatesMap } from '@/lib/currency';

export interface ExchangeRate {
    code: string;
    currency: string;
    mid: number;
    // Calculated multiplier (1 / mid) for converting from PLN
    multiplier: number;
}

export interface ExchangeRatesData {
    baseCurrency: string;
    effectiveDate: string;
    rates: ExchangeRate[];
    fetchedAt: string;
    source: 'nbp' | 'backend' | 'fallback';
}

interface ExchangeRatesApiSnapshot {
    baseCurrency: 'PLN';
    rates: Record<string, number | null>;
    effectiveRates: Record<string, number | null>;
    fetchedAt: string | null;
    source: string;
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

// Cache key for localStorage
const RATES_CACHE_KEY = 'amc-exchange-rates-cache';
const CACHE_DURATION_MS = 30 * 60 * 1000; // 30 minutes

interface CachedRates {
    data: ExchangeRatesData;
    expiresAt: number;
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
            effectiveDate: (snapshot.fetchedAt ?? new Date().toISOString()).slice(0, 10),
            rates: rates.sort((a, b) => a.code.localeCompare(b.code)),
            fetchedAt: new Date().toISOString(),
            source: 'backend',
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
        effectiveDate: new Date().toISOString().split('T')[0],
        rates: FALLBACK_RATES,
        fetchedAt: new Date().toISOString(),
        source: 'fallback',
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
    const cachedRates = useMemo(() => getCachedRates(), []);
    const [isRetrying, setIsRetrying] = useState(false);
    const [rates, setRates] = useState<ExchangeRatesData>(() => cachedRates ?? getFallbackRates());
    const [isLoading, setIsLoading] = useState(() => cachedRates == null);
    const [isFetching, setIsFetching] = useState(false);
    const [isError, setIsError] = useState(false);
    const [error, setError] = useState<Error | null>(null);

    const fetchRates = useCallback(async (forceRefresh = false) => {
        if (typeof window === 'undefined') {
            return;
        }

        if (!forceRefresh) {
            const cached = getCachedRates();
            if (cached) {
                setRates(cached);
                setIsLoading(false);
                setIsFetching(false);
                setIsError(false);
                setError(null);
                return;
            }
        }

        setIsFetching(true);
        setIsError(false);
        setError(null);

        try {
            const nextRates = await fetchExchangeRatesFromBackend();
            setRates(nextRates);
        } catch (caughtError) {
            const normalizedError =
                caughtError instanceof Error
                    ? caughtError
                    : new Error('Failed to fetch exchange rates');
            const cached = getCachedRates();

            setIsError(true);
            setError(normalizedError);
            setRates(cached ?? getFallbackRates());
        } finally {
            setIsLoading(false);
            setIsFetching(false);
        }
    }, []);

    useEffect(() => {
        void fetchRates(false);
    }, [fetchRates]);

    // Manual refresh function
    const refresh = useCallback(async () => {
        setIsRetrying(true);
        try {
            if (typeof window !== 'undefined') {
                localStorage.removeItem(RATES_CACHE_KEY);
            }
            await fetchRates(true);
        } finally {
            setIsRetrying(false);
        }
    }, [fetchRates]);

    // Auto-refresh if interval is specified
    useEffect(() => {
        if (!options?.refreshInterval || options.refreshInterval <= 0) return;

        const interval = setInterval(() => {
            void fetchRates(true);
        }, options.refreshInterval);

        return () => clearInterval(interval);
    }, [options?.refreshInterval, fetchRates]);

    const isStale = useMemo(() => {
        const fetchedAt = Date.parse(rates.fetchedAt);
        if (!Number.isFinite(fetchedAt)) {
            return true;
        }

        return Date.now() - fetchedAt > CACHE_DURATION_MS;
    }, [rates.fetchedAt]);

    return {
        rates,
        isLoading,
        isError,
        error,
        isFetching,
        isRetrying,
        refresh,
        isStale,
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
    const ratesMap: ExchangeRatesMap = { PLN: 1, EUR: null, USD: null };

    for (const rate of rates) {
        const code = rate.code.toUpperCase();
        if (!/^[A-Z]{3}$/.test(code) || code === 'PLN') continue;
        ratesMap[code] = Number.isFinite(rate.multiplier) ? rate.multiplier : null;
    }

    return convertPlnAmount(amountPln, targetCurrency.toUpperCase() as DisplayCurrency, ratesMap);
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
