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
    const [isBootstrappingInitialLoad, setIsBootstrappingInitialLoad] = useState(
        initialData.length === 0
    );
    const isFetchingRef = useRef(false);
    const hasBootstrappedRef = useRef(false);
    /** Track the FX revision of the most recently fetched data to detect rate changes. */
    const lastFxRevisionRef = useRef<string | null>(initialMeta?.fxRevision ?? null);
    const initialCurrencyRef = useRef<DisplayCurrency>(
        initialMeta?.effectiveCurrency ?? initialMeta?.requestedCurrency ?? 'PLN'
    );
    const initialLangRef = useRef(lang);
    const getCacheKey = useCallback(
        (targetCurrency: DisplayCurrency = currency, targetLang: string = lang) =>
            `amc-price-list-cache:${targetLang}:${targetCurrency}`,
        [currency, lang]
    );

    const hydrateFromLocalCache = useCallback(
        (targetCurrency: DisplayCurrency = currency, targetLang: string = lang): boolean => {
            if (typeof window === 'undefined') return false;

            try {
                const raw = window.localStorage.getItem(getCacheKey(targetCurrency, targetLang));
                if (!raw) return false;

                const parsed = JSON.parse(raw) as {
                    data?: PriceCategory[];
                    meta?: PriceListMeta | null;
                } | null;

                if (!parsed || !Array.isArray(parsed.data)) return false;

                setPrices(parsed.data);
                setMeta(parsed.meta ?? null);
                return true;
            } catch (storageError) {
                logger.warn('Failed to hydrate price list from localStorage', {
                    error: storageError,
                    currency: targetCurrency,
                    lang: targetLang,
                });
                return false;
            }
        },
        [currency, lang, getCacheKey]
    );

    /**
     * Refetch the price list from the API.
     * Called explicitly by SSE handler or other event triggers.
     * Does not include currency in request — prices are always PLN base.
     */
    const refetch = useCallback(async (): Promise<boolean> => {
        if (isFetchingRef.current) return false;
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
            lastFxRevisionRef.current = payload.meta?.fxRevision ?? null;

            // Persist to localStorage for offline/fast hydration
            try {
                const cachePayload = {
                    data: payload.data ?? [],
                    meta: payload.meta ?? null,
                    timestamp: Date.now(),
                    currency,
                    lang,
                    fxRevision: payload.meta?.fxRevision ?? null,
                };
                window.localStorage.setItem(
                    getCacheKey(currency, lang),
                    JSON.stringify(cachePayload)
                );
            } catch (storageError) {
                logger.warn('Failed to persist price list to localStorage', {
                    error: storageError,
                });
            }
            return true;
        } catch (err) {
            const error = err instanceof Error ? err : new Error(String(err));
            setError(error);
            logger.error('Price list refetch failed', { error, currency, lang });
            return false;
        } finally {
            isFetchingRef.current = false;
            setIsFetching(false);
        }
    }, [currency, lang, getCacheKey]);

    useEffect(() => {
        if (hasBootstrappedRef.current || initialData.length > 0) {
            setIsBootstrappingInitialLoad(false);
            return;
        }

        hasBootstrappedRef.current = true;
        let cancelled = false;

        const bootstrap = async () => {
            const maxAttempts = 3;

            for (let attempt = 0; attempt < maxAttempts && !cancelled; attempt += 1) {
                const ok = await refetch();
                if (ok) break;
                if (attempt < maxAttempts - 1) {
                    await new Promise((resolve) => window.setTimeout(resolve, 500 * (attempt + 1)));
                }
            }

            if (!cancelled) {
                setIsBootstrappingInitialLoad(false);
            }
        };

        void bootstrap();

        return () => {
            cancelled = true;
        };
    }, [initialData.length, refetch]);

    useEffect(() => {
        const initialCurrency = initialCurrencyRef.current;
        const initialLang = initialLangRef.current;
        const shouldRefetchForCurrency = initialCurrency !== currency;
        const shouldRefetchForLang = initialLang !== lang;
        if (!shouldRefetchForCurrency && !shouldRefetchForLang) {
            return;
        }
        hydrateFromLocalCache(currency, lang);
        void refetch();
    }, [currency, lang, hydrateFromLocalCache, refetch]);

    return {
        prices,
        meta,
        isFetching,
        isBootstrappingInitialLoad,
        error,
        refetch,
        /**
         * Phase 3: Call when SSE delivers a price-list-updated event.
         * If the incoming fxRevision differs from what we last fetched,
         * we clear the localStorage cache and re-fetch to ensure price accuracy.
         */
        handleSseUpdate(payload: { revision: number; changedAt: string; fxRevision?: string }) {
            const incomingFxRevision = payload.fxRevision ?? null;
            const fxRevisionChanged =
                incomingFxRevision !== null && incomingFxRevision !== lastFxRevisionRef.current;

            if (fxRevisionChanged && typeof window !== 'undefined') {
                // Invalidate all price-list localStorage entries with stale FX rates.
                try {
                    const keysToDelete: string[] = [];
                    for (let i = 0; i < window.localStorage.length; i++) {
                        const key = window.localStorage.key(i);
                        if (key?.startsWith('amc-price-list-cache:')) {
                            try {
                                const raw = window.localStorage.getItem(key);
                                if (raw) {
                                    const parsed = JSON.parse(raw) as {
                                        fxRevision?: string | null;
                                    };
                                    if (parsed.fxRevision !== incomingFxRevision) {
                                        keysToDelete.push(key);
                                    }
                                }
                            } catch {
                                keysToDelete.push(key);
                            }
                        }
                    }
                    keysToDelete.forEach((k) => window.localStorage.removeItem(k));
                } catch {
                    // localStorage may be unavailable in some environments
                }
            }

            void refetch();
        },
    };
}
