import { adminApi } from '@/services/adminApi';
import { apiService } from '@/services/api';

export async function getProcedures(params?: { activeOnly?: boolean; lang?: string }) {
    return adminApi.getProcedures(params);
}

export async function getFeaturedProcedures(limit = 4, lang?: string) {
    return adminApi.getFeaturedProcedures(limit, lang);
}

export async function getPriceList(lang?: string) {
    return apiService.getPriceList(lang);
}
