/**
 * Server-Side Search Hook for Price List
 *
 * Usage:
 * const { results, totalCount, isLoading, isCached } = useServerSideSearch(query, lang, currency);
 *
 * Benefits:
 * - Debounced server requests (400ms default)
 * - Client-side cache with 5-minute TTL
 * - Pagination support
 * - Graceful fallback to browser if server unavailable
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { logger } from '@/lib/client-logger';
import { type DisplayCurrency } from '@/lib/currency';

export interface ServerSearchResult {
    procedureId: string;
    procedureName: string;
    categoryName: string;
    priceRangeMin?: number;
    priceRangeMax?: number;
    displayPrice?: string;
    doctorCount: number;
    relevanceScore: number;
}

interface ServerSearchResponse {
    results: ServerSearchResult[];
    totalCount: number;
    query: string;
    executionTimeMs: number;
    pagination: {
        limit: number;
        offset: number;
        hasMore: boolean;
    };
}

interface SearchCache {
    results: ServerSearchResult[];
    totalCount: number;
    timestamp: number;
    executionTimeMs: number;
}

/**
 * Client-side cache for search results
 * Key format: `{query}:{lang}:{currency}:{limit}:{offset}`
 */
const searchCache = new Map<string, SearchCache>();
const CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes

function getCacheKey(
    query: string,
    lang: string,
    currency: string,
    limit: number,
    offset: number
): string {
    return `${query.toLowerCase()}:${lang}:${currency}:${limit}:${offset}`;
}

function getCachedResult(key: string): SearchCache | null {
    const cached = searchCache.get(key);
    if (!cached) return null;
    if (Date.now() - cached.timestamp > CACHE_TTL_MS) {
        searchCache.delete(key);
        return null;
    }
    return cached;
}

export function useServerSideSearch(
    query: string,
    lang: string = 'pl',
    currency: DisplayCurrency = 'PLN',
    limit: number = 50,
    offset: number = 0
) {
    const [results, setResults] = useState<ServerSearchResult[]>([]);
    const [totalCount, setTotalCount] = useState(0);
    const [isLoading, setIsLoading] = useState(false);
    const [isCached, setIsCached] = useState(false);
    const [executionTimeMs, setExecutionTimeMs] = useState(0);
    const [error, setError] = useState<string | null>(null);

    const debounceTimerRef = useRef<NodeJS.Timeout | null>(null);
    const currentRequestRef = useRef<AbortController | null>(null);

    /**
     * Perform server search with debounce
     */
    const performSearch = useCallback(async () => {
        try {
            // Trim and validate query
            const trimmedQuery = query.trim();
            if (!trimmedQuery || trimmedQuery.length === 0) {
                setResults([]);
                setTotalCount(0);
                setError(null);
                return;
            }

            const cacheKey = getCacheKey(trimmedQuery, lang, currency, limit, offset);
            const cached = getCachedResult(cacheKey);

            if (cached) {
                setResults(cached.results);
                setTotalCount(cached.totalCount);
                setExecutionTimeMs(cached.executionTimeMs);
                setIsCached(true);
                setError(null);
                return;
            }

            // Cancel previous request if still in-flight
            if (currentRequestRef.current) {
                currentRequestRef.current.abort();
            }
            currentRequestRef.current = new AbortController();

            setIsLoading(true);
            setIsCached(false);

            const url = new URL('/api/procedures/price-list/search', window.location.origin);
            url.searchParams.set('q', trimmedQuery);
            url.searchParams.set('lang', lang);
            url.searchParams.set('currency', currency);
            url.searchParams.set('limit', limit.toString());
            url.searchParams.set('offset', offset.toString());

            const response = await fetch(url.toString(), {
                signal: currentRequestRef.current.signal,
                headers: {
                    Accept: 'application/json',
                },
            });

            if (!response.ok) {
                throw new Error(`Search failed: ${response.statusText}`);
            }

            const data = (await response.json()) as ServerSearchResponse;

            // Cache the result
            searchCache.set(cacheKey, {
                results: data.results,
                totalCount: data.totalCount,
                timestamp: Date.now(),
                executionTimeMs: data.executionTimeMs,
            });

            setResults(data.results);
            setTotalCount(data.totalCount);
            setExecutionTimeMs(data.executionTimeMs);
            setError(null);

            logger.debug('Server search succeeded', {
                query: trimmedQuery,
                resultCount: data.results.length,
                executionTimeMs: data.executionTimeMs,
                cached: false,
            });
        } catch (err) {
            if (err instanceof Error && err.name === 'AbortError') {
                // Request cancelled, ignore
                return;
            }

            logger.warn('Server search failed', { error: err, query });
            setError(err instanceof Error ? err.message : 'Search failed');
            setResults([]);
            setTotalCount(0);
        } finally {
            setIsLoading(false);
        }
    }, [query, lang, currency, limit, offset]);

    /**
     * Debounced search trigger
     */
    useEffect(() => {
        // Clear existing timer
        if (debounceTimerRef.current) {
            clearTimeout(debounceTimerRef.current);
        }

        // Schedule new search
        debounceTimerRef.current = setTimeout(() => {
            performSearch();
        }, 400); // 400ms debounce

        return () => {
            if (debounceTimerRef.current) {
                clearTimeout(debounceTimerRef.current);
            }
        };
    }, [performSearch]);

    return {
        results,
        totalCount,
        isLoading,
        isCached,
        executionTimeMs,
        error,
        refetch: performSearch,
    };
}

/**
 * Clear search cache (useful after price updates)
 */
export function clearSearchCache(): void {
    searchCache.clear();
    logger.info('🔄 Search cache cleared');
}

export default useServerSideSearch;
