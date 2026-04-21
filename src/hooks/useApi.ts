import { useState, useCallback, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useQuery } from '@tanstack/react-query';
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
    search?: string,
    initialPayload?: { data: PriceCategory[]; meta: PriceListMeta | null }
) {
    const { i18n } = useTranslation();
    const lang = (i18n.resolvedLanguage || i18n.language || 'pl').split('-')[0];

    /**
     * PHASE 1: localStorage caching key
     * Format: amc-price-list:{lang}:{currency}:{staffId}:{search}
     * Currency is part of the key so each selected currency keeps a distinct snapshot.
     */
    const effectiveCurrency = currency ?? 'PLN';
    const cacheKeyBase = `amc-price-list:${lang}:${effectiveCurrency}:${staffId ?? 'all'}`;
    const cacheKey = search ? `${cacheKeyBase}:${search}` : cacheKeyBase;

    /**
     * PHASE 2: React Query with fast-switch strategy
     * - Currency is included in query key to restore exchange-rate-aware server responses.
     * - placeholderData keeps current UI rendered while the new currency fetch resolves.
     * - refetchOnMount:'always' ensures a fresh backend check when switching back to a cached currency.
     */
    const query = useQuery({
        queryKey: ['price-list', lang, effectiveCurrency, staffId ?? null, search ?? ''],
        queryFn: () => getPriceList(lang, effectiveCurrency, staffId, search),
        staleTime: 10 * 60 * 1000,
        gcTime: 60 * 60 * 1000,
        refetchOnWindowFocus: false,
        refetchOnMount: initialPayload ? false : 'always',
        initialData: initialPayload
            ? {
                  success: true,
                  data: initialPayload.data,
                  meta: initialPayload.meta ?? undefined,
              }
            : undefined,
        placeholderData: (previousData) => previousData,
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
