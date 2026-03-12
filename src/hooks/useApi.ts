import { useState, useCallback, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import {
    apiService,
    type ContactFormData,
    type DataItem,
    type ApiResponse,
    type PriceCategory,
} from '../services/api';
import { getPriceList } from '@/domains/procedures/services/client';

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

export function usePriceList(currency?: 'PLN' | 'EUR' | 'USD', staffId?: number) {
    const [state, setState] = useState<UseApiState<PriceCategory[]>>({
        data: null,
        loading: false,
        error: null,
    });
    const { i18n } = useTranslation();
    const lang = (i18n.resolvedLanguage || i18n.language || 'pl').split('-')[0];

    const fetchPriceList = useCallback(async () => {
        setState((prev) => ({ ...prev, loading: true, error: null }));

        try {
            const response = await getPriceList(lang, currency, staffId);
            setState({
                data: response.data || null,
                loading: false,
                error: null,
            });
            return response;
        } catch (error) {
            const errorMessage =
                error instanceof Error ? error.message : 'Failed to fetch price list';
            setState((prev) => ({ ...prev, loading: false, error: errorMessage }));
            throw error;
        }
    }, [currency, lang, staffId]);

    // Auto-fetch on mount and when language changes
    useEffect(() => {
        fetchPriceList();
    }, [fetchPriceList]);

    return {
        ...state,
        refetch: fetchPriceList,
    };
}
