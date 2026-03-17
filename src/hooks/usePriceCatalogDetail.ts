import { useQuery } from '@tanstack/react-query';
import { apiService } from '@/services/api';
import type { DisplayCurrency } from '@/lib/currency';
import { STALE } from '@/lib/queryClient';

/**
 * React Query-backed hook for fetching price catalog detail.
 *
 * Replaces the manual fetch + component-level cache that previously lived inside
 * PriceDetailModal, ensuring that:
 *   - Identical requests are deduplicated across components.
 *   - Results are cached for `STALE.content` (10 min) — price detail rarely changes.
 *   - Currency changes only trigger a new fetch if the key actually differs.
 */
export function usePriceCatalogDetail({
    procedureId,
    currency,
    lang,
    staffId,
    enabled = true,
}: {
    procedureId: number | null;
    currency: DisplayCurrency;
    lang: string;
    staffId?: number;
    enabled?: boolean;
}) {
    const query = useQuery({
        queryKey: ['price-catalog-detail', procedureId, currency, lang, staffId ?? null],
        queryFn: async () => {
            if (!procedureId) return null;
            const response = await apiService.getPriceCatalogDetail(
                procedureId,
                currency,
                lang,
                staffId
            );
            return response.data ?? null;
        },
        enabled: enabled && procedureId != null && procedureId > 0,
        staleTime: STALE.content,
        refetchOnWindowFocus: false,
    });

    return {
        detail: query.data ?? null,
        loading: query.isLoading,
        isFetching: query.isFetching,
        error: query.error instanceof Error ? query.error.message : null,
        refetch: query.refetch,
    };
}
