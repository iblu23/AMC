import { adminApi } from '@/services/adminApi';
import { apiService } from '@/services/api';
import type { DisplayCurrency } from '@/lib/currency';

export async function getProcedures(params?: {
    activeOnly?: boolean;
    lang?: string;
    search?: string;
}) {
    return adminApi.getProcedures(params);
}

export async function getFeaturedProcedures(limit?: number, lang?: string) {
    return adminApi.getFeaturedProcedures(limit, lang);
}

export async function getPriceList(
    lang?: string,
    currency?: DisplayCurrency,
    staffId?: number,
    search?: string
) {
    return apiService.getPriceList(lang, currency, staffId, search);
}
