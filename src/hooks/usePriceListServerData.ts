'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { logger } from '@/lib/client-logger';
import type { PriceCategory, PriceListMeta } from '@/services/api';
import type { DisplayCurrency } from '@/lib/currency';

/**
 * Optimized price list hook that eliminates TanStack Query overhead.
 *
 * **Key Differences from useSuspensePriceList**:
 * - No TanStack Query (removes ~15KB from bundle)
 * - Price data is passed from server (no client refetch on mount)
 * - Currency conversion happens at render time (not in query keys)
 * - Suitable only for display/filtering (not real-time updates)
 *
 * **Usage Pattern**:
 * ```tsx
 * const { prices, meta, isFetching, refetch } = usePriceListServerData({
 *     initialData: priceListData,
 *     initialMeta: priceListMeta,
 * });
 * ```
 *
 * **When to use this**:
 * - You have initial server-rendered data
 * - You only need to refetch on explicit events (e.g., SSE update)
 * - Currency selection doesn't need to trigger fetches (apply conversion at render)
 *
 * **When NOT to use this**:
 * - You need automatic refetch on prop changes
 * - You need React Query's advanced features (infinite queries, mutations)
 * - You're implementing search that requires server-side filtering
 */
export function usePriceListServerData({
    initialData = [],
    initialMeta = null,
    currency = 'PLN',
    lang = 'pl',
}: {
    initialData?: PriceCategory[];
    initialMeta?: PriceListMeta | null;
    currency?: DisplayCurrency;
    lang?: string;
} = {}) {
    const [prices, setPrices] = useState<PriceCategory[]>(initialData);
    const [meta, setMeta] = useState<PriceListMeta | null>(initialMeta);
    const [isFetching, setIsFetching] = useState(false);
    const [error, setError] = useState<Error | null>(null);
    const isFetchingRef = useRef(false);
    const initialCurrencyRef = useRef<DisplayCurrency>(
        initialMeta?.effectiveCurrency ?? initialMeta?.requestedCurrency ?? 'PLN'
    );
    const initialLangRef = useRef(lang);

    /**
     * Refetch the price list from the API.
     * Called explicitly by SSE handler or other event triggers.
     * Does not include currency in request — prices are always PLN base.
     */
    const refetch = useCallback(async () => {
        if (isFetchingRef.current) return;
        isFetchingRef.current = true;
        setIsFetching(true);
        setError(null);

        try {
            const searchParams = new URLSearchParams();
            if (currency !== 'PLN') searchParams.set('currency', currency);
            if (lang !== 'pl') searchParams.set('lang', lang);
            const query = searchParams.toString();
            const response = await fetch(`/api/procedures/price-list${query ? `?${query}` : ''}`, {
                method: 'GET',
                headers: { 'Content-Type': 'application/json' },
            });

            if (!response.ok) {
                throw new Error(`Failed to fetch price list: ${response.statusText}`);
            }

            const payload = (await response.json()) as {
                data?: PriceCategory[];
                meta?: PriceListMeta;
            };

            setPrices(payload.data ?? []);
            setMeta(payload.meta ?? null);

            // Persist to localStorage for offline/fast hydration
            try {
                const cachePayload = {
                    data: payload.data ?? [],
                    timestamp: Date.now(),
                    currency,
                    lang,
                };
                localStorage.setItem('amc-price-list-cache', JSON.stringify(cachePayload));
            } catch (storageError) {
                logger.warn('Failed to persist price list to localStorage', {
                    error: storageError,
                });
            }
        } catch (err) {
            const error = err instanceof Error ? err : new Error(String(err));
            setError(error);
            logger.error('Price list refetch failed', { error, currency, lang });
        } finally {
            isFetchingRef.current = false;
            setIsFetching(false);
        }
    }, [currency, lang]);

    useEffect(() => {
        const initialCurrency = initialCurrencyRef.current;
        const initialLang = initialLangRef.current;
        const shouldRefetchForCurrency = initialCurrency !== currency;
        const shouldRefetchForLang = initialLang !== lang;
        if (!shouldRefetchForCurrency && !shouldRefetchForLang) {
            return;
        }
        void refetch();
    }, [currency, lang, refetch]);

    return {
        prices,
        meta,
        isFetching,
        error,
        refetch,
    };
}
