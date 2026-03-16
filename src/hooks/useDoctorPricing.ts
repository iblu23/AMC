import { useCallback, useEffect, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { apiService, type PricingDoctor, type PriceCategory, type PriceItem } from '@/services/api';
import type { DisplayCurrency } from '@/lib/currency';
import { STALE } from '@/lib/queryClient';
import { logger } from '@/lib/client-logger';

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

/* ───────── Hook: Procedure Doctor Options ───────── */

export function useProcedureDoctorOptions({
    procedureId,
    currency,
    lang,
    enabled = true,
}: UseProcedureDoctorOptionsParams): UseProcedureDoctorOptionsResult {
    const [options, setOptions] = useState<DoctorPriceOption[]>([]);
    const [loading, setLoading] = useState(false);

    const { doctors, loading: doctorsLoading } = usePricingDoctors();

    useEffect(() => {
        if (!enabled || !procedureId || doctorsLoading) {
            setOptions([]);
            return;
        }

        let cancelled = false;

        const resolve = async () => {
            setLoading(true);
            const candidates: DoctorPriceOption[] = [];

            try {
                // Fetch default clinic price
                const defaultList = await apiService.getPriceList(lang, currency);
                const defaultItem = findProcedureInCategories(defaultList.data, procedureId);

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

                // Fetch each doctor's price in parallel
                const results = await Promise.allSettled(
                    doctors.map(async (doctor) => {
                        const response = await apiService.getPriceList(lang, currency, doctor.id);
                        const item = findProcedureInCategories(response.data, procedureId);
                        if (!item) return null;
                        return { doctor, item };
                    })
                );

                for (const result of results) {
                    if (result.status === 'fulfilled' && result.value) {
                        const { doctor, item } = result.value;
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

                if (cancelled) return;

                // Mark lowest price option
                const sorted = [...candidates].sort((a, b) => {
                    const aVal = a.pricePln ?? Number.POSITIVE_INFINITY;
                    const bVal = b.pricePln ?? Number.POSITIVE_INFINITY;
                    return aVal - bVal;
                });

                if (sorted.length > 0) {
                    sorted[0].isLowest = true;
                }

                setOptions(sorted);
            } catch (err) {
                if (!cancelled) {
                    logger.error('Failed to resolve doctor price options', { error: err });
                    setOptions([]);
                }
            } finally {
                if (!cancelled) {
                    setLoading(false);
                }
            }
        };

        void resolve();

        return () => {
            cancelled = true;
        };
    }, [enabled, procedureId, currency, lang, doctors, doctorsLoading]);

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
        loading: loading || doctorsLoading,
        lowestOption,
        defaultOption,
        getOptionByStaffId,
    };
}
