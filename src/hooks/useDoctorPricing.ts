import { useCallback, useMemo } from 'react';
import { useQueries, useQuery, useSuspenseQuery } from '@tanstack/react-query';
import { apiService, type PricingDoctor, type PriceCategory, type PriceItem } from '@/services/api';
import type { DisplayCurrency } from '@/lib/currency';
import { STALE } from '@/lib/queryClient';
import { getPriceList } from '@/domains/procedures/services/client';

type PriceListCurrency = DisplayCurrency;

function toPriceListCurrency(currency: DisplayCurrency): PriceListCurrency {
    return currency;
}

/* ───────── Types ───────── */

export interface DoctorPriceOption {
    staffId: number | null;
    staffName: string;
    title: string | null;
    specialization: string | null;
    imageUrl: string | null;
    pricePln: number | null;
    formattedPrice: string;
    isDefault: boolean;
    isLowest: boolean;
}

interface UsePricingDoctorsResult {
    doctors: PricingDoctor[];
    loading: boolean;
    error: string | null;
}

interface UseProcedureDoctorOptionsParams {
    procedureId: number | null;
    currency: DisplayCurrency;
    lang: string;
    enabled?: boolean;
}

interface UseProcedureDoctorOptionsResult {
    options: DoctorPriceOption[];
    loading: boolean;
    lowestOption: DoctorPriceOption | null;
    defaultOption: DoctorPriceOption | null;
    getOptionByStaffId: (staffId: number | null) => DoctorPriceOption | null;
}

/* ───────── Helpers ───────── */

function findProcedureInCategories(
    categories: PriceCategory[] | undefined,
    procedureId: number
): PriceItem | null {
    if (!categories || categories.length === 0) return null;
    for (const category of categories) {
        const matched = category.items.find((item) => item.id === procedureId);
        if (matched) return matched;
    }
    return null;
}

/* ───────── Hook: Pricing Doctors ───────── */

export function usePricingDoctors(): UsePricingDoctorsResult {
    const query = useQuery({
        queryKey: ['pricing-doctors'],
        queryFn: async () => {
            const response = await apiService.getPricingDoctors();
            return response.data ?? [];
        },
        staleTime: STALE.content,
        refetchOnWindowFocus: false,
    });

    return {
        doctors: query.data ?? [],
        loading: query.isLoading,
        error: query.error instanceof Error ? query.error.message : null,
    };
}

export function useSuspensePricingDoctors(
    initialDoctors?: PricingDoctor[]
): { doctors: PricingDoctor[]; isFetching: boolean } {
    const query = useSuspenseQuery({
        queryKey: ['pricing-doctors'],
        queryFn: async () => {
            const response = await apiService.getPricingDoctors();
            return response.data ?? [];
        },
        staleTime: STALE.content,
        refetchOnWindowFocus: false,
        refetchOnMount: initialDoctors ? false : true,
        initialData: initialDoctors,
    });

    return {
        doctors: query.data ?? [],
        isFetching: query.isFetching,
    };
}

/* ───────── Hook: Procedure Doctor Options ───────── */

/**
 * Resolves doctor-specific pricing for a single procedure using React Query.
 *
 * All price-list fetches share the `['price-list', lang, currency, staffId]`
 * query key which is the SAME key used by the main `usePriceList` hook.
 * This means:
 *   - Identical requests are deduplicated (the default price-list fetch is shared).
 *   - Results are cached for `STALE.content` (10 min).
 *   - Switching currency only fetches if the key has not been seen before.
 */
export function useProcedureDoctorOptions({
    procedureId,
    currency,
    lang,
    enabled = true,
}: UseProcedureDoctorOptionsParams): UseProcedureDoctorOptionsResult {
    const { doctors, loading: doctorsLoading } = usePricingDoctors();
    const priceListCurrency = useMemo(() => toPriceListCurrency(currency), [currency]);

    const isReady = enabled && procedureId != null && procedureId > 0 && !doctorsLoading;

    // Build a query for default price list + one per doctor — all with the
    // shared `price-list` key so they benefit from the global React Query cache.
    const querySpecs = useMemo(() => {
        if (!isReady) return [];

        const specs: Array<{
            queryKey: readonly [string, string, string, number | null];
            queryFn: () => ReturnType<typeof getPriceList>;
            staleTime: number;
            refetchOnWindowFocus: boolean;
            enabled: boolean;
        }> = [
            {
                queryKey: ['price-list', lang, priceListCurrency, null] as const,
                queryFn: () => getPriceList(lang, priceListCurrency),
                staleTime: STALE.content,
                refetchOnWindowFocus: false,
                enabled: true,
            },
            ...doctors.map((doctor) => ({
                queryKey: ['price-list', lang, priceListCurrency, doctor.id] as const,
                queryFn: () => getPriceList(lang, priceListCurrency, doctor.id),
                staleTime: STALE.content,
                refetchOnWindowFocus: false,
                enabled: true,
            })),
        ];

        return specs;
    }, [isReady, lang, priceListCurrency, doctors]);

    const queries = useQueries({ queries: querySpecs });

    const anyLoading = queries.some((q) => q.isLoading);

    const options = useMemo<DoctorPriceOption[]>(() => {
        if (!isReady || anyLoading || queries.length === 0 || !procedureId) return [];

        const candidates: DoctorPriceOption[] = [];

        // First query is always the default (no staffId)
        const defaultData = queries[0]?.data?.data as PriceCategory[] | undefined;
        const defaultItem = findProcedureInCategories(defaultData, procedureId);
        if (defaultItem) {
            candidates.push({
                staffId: null,
                staffName: '',
                title: null,
                specialization: null,
                imageUrl: null,
                pricePln: defaultItem.pricePln,
                formattedPrice: defaultItem.price,
                isDefault: true,
                isLowest: false,
            });
        }

        // Subsequent queries correspond to doctors[]
        for (let i = 0; i < doctors.length; i++) {
            const doctor = doctors[i];
            const doctorData = queries[i + 1]?.data?.data as PriceCategory[] | undefined;
            const item = findProcedureInCategories(doctorData, procedureId);
            if (item) {
                candidates.push({
                    staffId: doctor.id,
                    staffName: doctor.name,
                    title: doctor.title ?? null,
                    specialization: doctor.specialization ?? null,
                    imageUrl: doctor.image_url ?? null,
                    pricePln: item.pricePln,
                    formattedPrice: item.price,
                    isDefault: false,
                    isLowest: false,
                });
            }
        }

        // Sort by price and mark lowest
        const sorted = [...candidates].sort((a, b) => {
            const aVal = a.pricePln ?? Number.POSITIVE_INFINITY;
            const bVal = b.pricePln ?? Number.POSITIVE_INFINITY;
            return aVal - bVal;
        });

        if (sorted.length > 0) {
            sorted[0].isLowest = true;
        }

        return sorted;
    }, [isReady, anyLoading, queries, procedureId, doctors]);

    const lowestOption = useMemo(() => options.find((opt) => opt.isLowest) ?? null, [options]);

    const defaultOption = useMemo(() => options.find((opt) => opt.isDefault) ?? null, [options]);

    const getOptionByStaffId = useCallback(
        (staffId: number | null): DoctorPriceOption | null => {
            if (staffId == null) return options.find((opt) => opt.isDefault) ?? null;
            return options.find((opt) => opt.staffId === staffId) ?? null;
        },
        [options]
    );

    return {
        options,
        loading: !isReady || anyLoading || doctorsLoading,
        lowestOption,
        defaultOption,
        getOptionByStaffId,
    };
}
