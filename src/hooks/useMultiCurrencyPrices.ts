/**
 * useMultiCurrencyPrices — Phase 5 Premium UX Architecture
 *
 * Server-authoritative multi-currency price fetching.
 * Client renders server-provided values without conversion logic.
 *
 * Payload shape from server:
 * {
 *   prices: { PLN: 499, EUR: 120, USD: 131, GBP: 103 },
 *   formatted: { PLN: "499 zł", EUR: "€120", USD: "$131", GBP: "£103" },
 *   fxRevision: "2026-05-12-a4f0b2"
 * }
 */

'use client';

import { useCallback, useEffect, useMemo, useRef } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
    useCurrencyStore,
    type MultiCurrencyPricePayload,
} from '@/stores/currencyStore';
import { logger } from '@/lib/client-logger';
import type { DisplayCurrency } from '@/lib/currency';

// =============================================================================
// Types
// =============================================================================

export interface PriceEntity {
    id: string;
    name: string;
    prices: MultiCurrencyPricePayload;
}

export interface MultiCurrencyPriceResponse {
    entityId: string;
    payload: MultiCurrencyPricePayload;
}

// =============================================================================
// Cache configuration
// =============================================================================

const CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes
const STALE_TIME_MS = 30 * 1000; // 30 seconds

// =============================================================================
// Fetch function
// =============================================================================

async function fetchMultiCurrencyPrice(
    entityId: string,
    signal?: AbortSignal
): Promise<MultiCurrencyPriceResponse> {
    const response = await fetch(`/api/prices/${entityId}/multi-currency`, {
        method: 'GET',
        headers: {
            Accept: 'application/json',
        },
        signal,
        cache: 'no-store',
    });

    if (!response.ok) {
        throw new Error(`Failed to fetch prices: ${response.status}`);
    }

    const data = await response.json();

    if (!data.success || !data.data) {
        throw new Error(data.error || 'Invalid price response');
    }

    return {
        entityId,
        payload: data.data as MultiCurrencyPricePayload,
    };
}

// =============================================================================
// Single entity hook
// =============================================================================

export interface UseMultiCurrencyPriceOptions {
    entityId: string;
    initialData?: MultiCurrencyPricePayload;
    enabled?: boolean;
}

export function useMultiCurrencyPrice({
    entityId,
    initialData,
    enabled = true,
}: UseMultiCurrencyPriceOptions) {
    const store = useCurrencyStore();
    const lastFetchedRevisionRef = useRef<string | null>(null);

    // Check store cache first
    const cachedEntry = useMemo(() => {
        return store.priceCache.get(entityId);
    }, [store.priceCache, entityId]);

    // Determine if we need to fetch
    const shouldFetch = useMemo(() => {
        if (!enabled) return false;
        if (!cachedEntry) return true;

        const now = Date.now();
        const isExpired = now > cachedEntry.cachedAt + cachedEntry.ttlMs;
        const revisionMismatch =
            store.cachedFxRevision !== null &&
            cachedEntry.payload.fxRevision !== store.cachedFxRevision;

        return isExpired || revisionMismatch;
    }, [enabled, cachedEntry, store.cachedFxRevision]);

    // TanStack Query for server data
    const query = useQuery({
        queryKey: ['multi-currency-price', entityId, store.cachedFxRevision],
        queryFn: ({ signal }) => fetchMultiCurrencyPrice(entityId, signal),
        staleTime: STALE_TIME_MS,
        gcTime: CACHE_TTL_MS,
        enabled: shouldFetch,
        placeholderData: cachedEntry
            ? { entityId, payload: cachedEntry.payload }
            : initialData
                ? { entityId, payload: initialData }
                : undefined,
    });

    // Update store cache when data arrives
    useEffect(() => {
        if (query.data?.payload) {
            const { payload } = query.data;

            // Only update if revision changed or not cached
            if (lastFetchedRevisionRef.current !== payload.fxRevision) {
                store.setPricePayload(entityId, payload, CACHE_TTL_MS);
                lastFetchedRevisionRef.current = payload.fxRevision;

                // Handle FX revision change if needed
                if (
                    store.cachedFxRevision !== null &&
                    payload.fxRevision !== store.cachedFxRevision
                ) {
                    store.handleFxRevisionChange(payload.fxRevision);
                }
            }
        }
    }, [query.data, entityId, store]);

    // Get price for specific currency
    const getPrice = useCallback(
        (currency: DisplayCurrency) => {
            const payload = query.data?.payload ?? cachedEntry?.payload;
            if (!payload) return null;

            const value = payload.prices[currency];
            const formatted = payload.formatted[currency];

            if (typeof value !== 'number') return null;

            return {
                value,
                formatted,
                currency,
                fxRevision: payload.fxRevision,
            };
        },
        [query.data, cachedEntry]
    );

    // Get all available prices
    const getAllPrices = useCallback(() => {
        const payload = query.data?.payload ?? cachedEntry?.payload;
        if (!payload) return null;

        return Object.entries(payload.prices).map(([currency, value]) => ({
            currency: currency as DisplayCurrency,
            value,
            formatted: payload.formatted[currency] ?? `${value.toFixed(2)} ${currency}`,
        }));
    }, [query.data, cachedEntry]);

    return {
        // Data
        payload: query.data?.payload ?? cachedEntry?.payload ?? null,
        getPrice,
        getAllPrices,

        // Loading states
        isLoading: query.isLoading,
        isFetching: query.isFetching,
        isError: query.isError,
        error: query.error,

        // Actions
        refetch: query.refetch,

        // Cache status
        isCached: !!cachedEntry,
        cachedAt: cachedEntry?.cachedAt,
        fxRevision: query.data?.payload?.fxRevision ?? cachedEntry?.payload?.fxRevision ?? null,
    };
}

// =============================================================================
// Batch/entity list hook
// =============================================================================

export interface UseMultiCurrencyPricesOptions {
    entityIds: string[];
    enabled?: boolean;
}

export function useMultiCurrencyPrices({
    entityIds,
    enabled = true,
}: UseMultiCurrencyPricesOptions) {
    const store = useCurrencyStore();

    // Fetch all prices in parallel
    const query = useQuery({
        queryKey: ['multi-currency-prices', entityIds, store.cachedFxRevision],
        queryFn: async ({ signal }) => {
            const results = await Promise.all(
                entityIds.map(async (id) => {
                    try {
                        return await fetchMultiCurrencyPrice(id, signal);
                    } catch (error) {
                        logger.warn('Failed to fetch price for entity', { entityId: id, error });
                        return null;
                    }
                })
            );

            return results.filter((r): r is MultiCurrencyPriceResponse => r !== null);
        },
        staleTime: STALE_TIME_MS,
        gcTime: CACHE_TTL_MS,
        enabled: enabled && entityIds.length > 0,
    });

    // Update store cache for all results
    useEffect(() => {
        if (query.data) {
            for (const { entityId, payload } of query.data) {
                store.setPricePayload(entityId, payload, CACHE_TTL_MS);
            }
        }
    }, [query.data, store]);

    // Build lookup map
    const priceMap = useMemo(() => {
        const map = new Map<string, MultiCurrencyPricePayload>();

        // Add from query results
        if (query.data) {
            for (const { entityId, payload } of query.data) {
                map.set(entityId, payload);
            }
        }

        // Add from store cache
        for (const [id, entry] of store.priceCache.entries()) {
            if (!map.has(id)) {
                map.set(id, entry.payload);
            }
        }

        return map;
    }, [query.data, store.priceCache]);

    // Get price for specific entity and currency
    const getPrice = useCallback(
        (entityId: string, currency: DisplayCurrency) => {
            const payload = priceMap.get(entityId);
            if (!payload) return null;

            const value = payload.prices[currency];
            const formatted = payload.formatted[currency];

            if (typeof value !== 'number') return null;

            return {
                value,
                formatted,
                currency,
                fxRevision: payload.fxRevision,
            };
        },
        [priceMap]
    );

    // Check if all entities are loaded
    const isComplete = useMemo(() => {
        return entityIds.every((id) => priceMap.has(id));
    }, [entityIds, priceMap]);

    return {
        priceMap,
        getPrice,
        isLoading: query.isLoading,
        isFetching: query.isFetching,
        isComplete,
        isError: query.isError,
        error: query.error,
        refetch: query.refetch,
    };
}

// =============================================================================
// Prefetch utility
// =============================================================================

export async function prefetchMultiCurrencyPrice(
    entityId: string,
    store: ReturnType<typeof useCurrencyStore.getState>
): Promise<boolean> {
    try {
        const response = await fetchMultiCurrencyPrice(entityId);
        store.setPricePayload(entityId, response.payload, CACHE_TTL_MS);
        return true;
    } catch {
        return false;
    }
}

// =============================================================================
// Utility: Check if price is available in cache
// =============================================================================

export function isMultiCurrencyPriceCached(
    entityId: string,
    store: ReturnType<typeof useCurrencyStore.getState>
): boolean {
    return store.isPriceCached(entityId);
}
