import { useState, useCallback, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useQuery, useSuspenseQuery } from '@tanstack/react-query';
import {
    apiService,
    type ContactFormData,
    type DataItem,
    type ApiResponse,
    type PriceCategory,
    type PriceListMeta,
} from '../services/api';
import { getPriceList } from '@/domains/procedures/services/client';
import { STALE } from '@/lib/queryClient';
import type { DisplayCurrency } from '@/lib/currency';
import { logger } from '@/lib/client-logger';

interface UseApiState<T> {
    data: T | null;
    loading: boolean;
    error: string | null;
}

export function useContactForm() {
    const [state, setState] = useState<UseApiState<null>>({
        data: null,
        loading: false,
        error: null,
    });

    const submitForm = useCallback(async (formData: ContactFormData) => {
        setState({ data: null, loading: true, error: null });

        try {
            const response = await apiService.submitContactForm(formData);
            setState({ data: null, loading: false, error: null });
            return response;
        } catch (error) {
            const errorMessage = error instanceof Error ? error.message : 'Failed to submit form';
            setState({ data: null, loading: false, error: errorMessage });
            throw error;
        }
    }, []);

    return {
        ...state,
        submitForm,
    };
}

export function useDataItems() {
    const [state, setState] = useState<
        UseApiState<DataItem[]> & { pagination?: ApiResponse<DataItem[]>['pagination'] }
    >({
        data: null,
        loading: false,
        error: null,
    });

    const fetchItems = useCallback(
        async (params?: { page?: number; limit?: number; search?: string }) => {
            setState((prev) => ({ ...prev, loading: true, error: null }));

            try {
                const response = await apiService.getItems(params);
                setState({
                    data: response.data || null,
                    loading: false,
                    error: null,
                    pagination: response.pagination,
                });
                return response;
            } catch (error) {
                const errorMessage =
                    error instanceof Error ? error.message : 'Failed to fetch items';
                setState((prev) => ({ ...prev, loading: false, error: errorMessage }));
                throw error;
            }
        },
        []
    );

    const createItem = useCallback(
        async (data: {
            title: string;
            description?: string;
            useAI?: boolean;
            aiProvider?: 'huggingface';
        }) => {
            const response = await apiService.createItem(data);
            // Refresh the list after creating
            await fetchItems();
            return response;
        },
        [fetchItems]
    );

    const updateItem = useCallback(
        async (id: number, data: { title?: string; description?: string }) => {
            const response = await apiService.updateItem(id, data);
            // Refresh the list after updating
            await fetchItems();
            return response;
        },
        [fetchItems]
    );

    const deleteItem = useCallback(
        async (id: number) => {
            const response = await apiService.deleteItem(id);
            // Refresh the list after deleting
            await fetchItems();
            return response;
        },
        [fetchItems]
    );

    return {
        ...state,
        fetchItems,
        createItem,
        updateItem,
        deleteItem,
    };
}

export function useHealthCheck() {
    const [healthy, setHealthy] = useState<boolean | null>(null);
    const [checking, setChecking] = useState(false);

    const checkHealth = useCallback(async () => {
        setChecking(true);
        try {
            const response = await apiService.healthCheck();
            setHealthy(response.status === 'ok');
            return response;
        } catch {
            setHealthy(false);
            return null;
        } finally {
            setChecking(false);
        }
    }, []);

    return { healthy, checking, checkHealth };
}

export function usePriceList(currency?: DisplayCurrency, staffId?: number, search?: string) {
    const { i18n } = useTranslation();
    const lang = (i18n.resolvedLanguage || i18n.language || 'pl').split('-')[0];

    const query = useQuery({
        queryKey: ['price-list', lang, currency ?? 'PLN', staffId ?? null, search ?? ''],
        queryFn: () => getPriceList(lang, currency, staffId, search),
        staleTime: STALE.list,
        refetchOnWindowFocus: false,
        placeholderData: (previousData) => previousData,
    });

    const errorMessage =
        query.error instanceof Error ? query.error.message : query.error ? 'Failed to fetch' : null;

    const refetch = useCallback(async () => {
        const result = await query.refetch();
        if (result.error) {
            throw result.error;
        }

        return result.data;
    }, [query]);

    return {
        data: (query.data?.data as PriceCategory[] | undefined) ?? null,
        meta: (query.data?.meta as PriceListMeta | undefined) ?? null,
        loading: query.isLoading || query.isFetching,
        error: errorMessage,
        refetch,
    };
}

export function useSuspensePriceList(
    currency?: DisplayCurrency,
    staffId?: number,
    search?: string
) {
    const { i18n } = useTranslation();
    const lang = (i18n.resolvedLanguage || i18n.language || 'pl').split('-')[0];

    /**
     * PHASE 1: localStorage caching key
     * Format: amc-price-list:{lang}:{staffId}:{search}
     * CRITICAL: Currency is NOT included in the cache key or query key.
     * We always fetch PLN prices and apply conversion on the client.
     * This eliminates refetch delays when currency changes.
     */
    const cacheKeyBase = `amc-price-list:${lang}:${staffId ?? 'all'}`;
    const cacheKey = search ? `${cacheKeyBase}:${search}` : cacheKeyBase;

    /**
     * PHASE 2: React Query with soft-refetch strategy
     * - staleTime: 10min (soft fresh, consider data stale after 10min)
     * - gcTime: 1h (garbage collect after 1h+ unused)
     * - refetchOnWindowFocus: false (manual control, soft-refetch via background polling)
     *
     * NOTE: `currency` is deliberately omitted from the queryKey.
     * Query always requests PLN prices. Currency conversion happens client-side.
     */
    const query = useSuspenseQuery({
        queryKey: ['price-list', lang, staffId ?? null, search ?? ''], // ← currency removed
        queryFn: () => getPriceList(lang, 'PLN', staffId, search), // ← always fetch PLN
        staleTime: 10 * 60 * 1000, // 10 minutes → consider data "stale" after this
        gcTime: 60 * 60 * 1000, // 1 hour → garbage collect if not used
        refetchOnWindowFocus: false, // Disable auto-refetch; use manual soft-refetch instead
    });

    /**
     * PHASE 2.5: Persist to localStorage after each successful fetch
     * This hydrates subsequent visits instantly
     */
    useEffect(() => {
        if (query.data?.data) {
            try {
                const payload = {
                    data: query.data.data,
                    timestamp: Date.now(),
                };
                localStorage.setItem(cacheKey, JSON.stringify(payload));
            } catch (error) {
                logger.warn('Failed to persist price list to localStorage', {
                    error,
                    cacheKey,
                });
                // Storage quota exceeded or other error → silently fail, data still in memory
            }
        }
    }, [query.data?.data, cacheKey]);

    /**
     * PHASE 3: Soft-refetch (background polling)
     * Re-fetch every 5 minutes in the background
     * Does NOT trigger full component re-render; updates in background
     */
    useEffect(() => {
        // Only start polling if we have data and it's not already being fetched
        if (!query.data?.data) return;

        const pollInterval = 5 * 60 * 1000; // 5 minutes
        const timer = setInterval(() => {
            query.refetch().catch((error) => {
                logger.warn('Soft-refetch failed', { error });
                // Silently fail → retain existing data
            });
        }, pollInterval);

        return () => clearInterval(timer);
    }, [query, query.data?.data]);

    const refetch = useCallback(async () => {
        const result = await query.refetch();
        if (result.error) {
            throw result.error;
        }

        return result.data;
    }, [query]);

    return {
        data: (query.data?.data as PriceCategory[] | undefined) ?? [],
        meta: (query.data?.meta as PriceListMeta | undefined) ?? null,
        isFetching: query.isFetching,
        refetch,
    };
}
