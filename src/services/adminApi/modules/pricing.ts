import { normalizeListResponse } from '../core/client';
import type { AdminApiRequestClient, ApiResponse } from '../core/types';
import type {
    ExchangeRateSettingsSnapshot,
    ExchangeRatesSnapshot,
    PriceAuditLogEntry,
    PriceCategoryInfo,
    PriceDropdownOptions,
    PriceExportData,
    PriceHistory,
    PriceManagerEntry,
    PriceManagerStatsData,
    ProcedureDoctorPriceOverride,
    ProcedurePricingConfig,
    ProcedurePricingResponse,
    ProcedurePricingSelectionValue,
    Staff,
    ManagedCategoryOption,
    ManagedProcedureNameOption,
    ManagedAdditionalCostLabelOption,
    ManagedSubcategoryOption,
} from '../types';
import type { ManagedTaxonomyLocaleLabels } from '@/lib/pricing/taxonomyTranslation';

export const createPricingModule = (client: Pick<AdminApiRequestClient, 'request'>) => ({
    getPriceHistory(procedureId: number) {
        return client.request<PriceHistory[]>(`/procedures/${procedureId}/price-history`);
    },

    getPricingDoctors() {
        return client.request<Staff[]>('/procedures/doctors');
    },

    getProcedureDoctorPrices(params?: { staffId?: number; procedureId?: number }) {
        const searchParams = new URLSearchParams();
        if (params?.staffId) searchParams.append('staff_id', String(params.staffId));
        if (params?.procedureId) searchParams.append('procedure_id', String(params.procedureId));

        const query = searchParams.toString();
        return client.request<ProcedureDoctorPriceOverride[]>(
            `/procedures/doctor-prices${query ? `?${query}` : ''}`
        );
    },

    createProcedureDoctorPrice(payload: {
        procedure_id: number;
        staff_id: number;
        price: number;
        price_text?: string | null;
        pricing_config?: ProcedurePricingConfig | null;
        price_mode?: 'exact' | 'range';
        price_range_min?: number | null;
        price_range_max?: number | null;
    }) {
        return client.request<ProcedureDoctorPriceOverride>('/procedures/doctor-prices', {
            method: 'POST',
            body: JSON.stringify(payload),
        });
    },

    updateProcedureDoctorPrice(
        id: number,
        payload: {
            procedure_id?: number;
            staff_id?: number;
            price?: number;
            price_text?: string | null;
            pricing_config?: ProcedurePricingConfig | null;
            price_mode?: 'exact' | 'range';
            price_range_min?: number | null;
            price_range_max?: number | null;
        }
    ) {
        return client.request<ProcedureDoctorPriceOverride>(`/procedures/doctor-prices/${id}`, {
            method: 'PUT',
            body: JSON.stringify(payload),
        });
    },

    deleteProcedureDoctorPrice(id: number) {
        return client.request<{ success: true }>(`/procedures/doctor-prices/${id}`, {
            method: 'DELETE',
        });
    },

    getProcedurePricing(
        slugOrId: string | number,
        params?: {
            lang?: string;
            currency?: 'PLN' | 'EUR' | 'USD';
            pricingDate?: string;
            staffId?: number;
        }
    ) {
        const searchParams = new URLSearchParams();
        if (params?.lang && params.lang !== 'pl') searchParams.append('lang', params.lang);
        if (params?.currency) searchParams.append('currency', params.currency);
        if (params?.pricingDate) searchParams.append('pricingDate', params.pricingDate);
        if (params?.staffId) searchParams.append('staffId', String(params.staffId));
        const query = searchParams.toString();
        return client.request<ProcedurePricingResponse>(
            `/procedures/${slugOrId}/pricing${query ? `?${query}` : ''}`
        );
    },

    calculateProcedurePricing(
        slugOrId: string | number,
        payload: {
            lang?: string;
            currency?: 'PLN' | 'EUR' | 'USD';
            pricingDate?: string;
            staffId?: number;
            selections?: Record<string, ProcedurePricingSelectionValue>;
        }
    ) {
        return client.request<ProcedurePricingResponse>(`/procedures/${slugOrId}/pricing`, {
            method: 'POST',
            body: JSON.stringify(payload),
        });
    },

    getExchangeRates(refresh = false) {
        const query = refresh ? '?refresh=true' : '';
        return client.request<ExchangeRatesSnapshot>(`/exchange-rates${query}`);
    },

    updateExchangeRates(data: { eur: number; usd: number; source?: string }) {
        return client.request<ExchangeRatesSnapshot>('/exchange-rates', {
            method: 'PUT',
            body: JSON.stringify(data),
        });
    },

    getExchangeRateSettings() {
        return client.request<ExchangeRateSettingsSnapshot>('/exchange-rates/settings');
    },

    updateExchangeRateSettings(data: {
        eur: {
            marginBps: number;
            roundingMode: 'HALF_UP' | 'UP' | 'DOWN';
            roundingIncrement: number;
        };
        usd: {
            marginBps: number;
            roundingMode: 'HALF_UP' | 'UP' | 'DOWN';
            roundingIncrement: number;
        };
        source?: string;
        reason?: string;
    }) {
        return client.request<ExchangeRateSettingsSnapshot>('/exchange-rates/settings', {
            method: 'PUT',
            body: JSON.stringify(data),
        });
    },

    async getPriceEntries(filters?: {
        search?: string;
        category?: string;
        status?: 'active' | 'inactive';
        minPrice?: number;
        maxPrice?: number;
        sortBy?: 'display_order' | 'name' | 'price' | 'category' | 'updated_at' | 'created_at';
        sortOrder?: 'asc' | 'desc';
        page?: number;
        limit?: number;
    }) {
        const searchParams = new URLSearchParams();
        if (filters) {
            for (const [key, value] of Object.entries(filters)) {
                if (value == null) continue;
                if (typeof value === 'string' && value.trim().length === 0) continue;
                searchParams.append(key, String(value));
            }
        }
        const query = searchParams.toString();
        const response = await client.request<PriceManagerEntry[]>(
            `/price-management${query ? `?${query}` : ''}`
        );
        const normalized = normalizeListResponse(
            response as ApiResponse<PriceManagerEntry[]> & {
                page?: number;
                limit?: number;
                total?: number;
                totalPages?: number;
            }
        );
        return normalized.pagination ? { ...response, ...normalized } : response;
    },

    getPriceManagerStats() {
        return client.request<PriceManagerStatsData>('/price-management?action=stats');
    },

    getPriceCategories() {
        return client.request<PriceCategoryInfo[]>('/price-management?action=categories');
    },

    getPriceDropdownOptions() {
        return client.request<PriceDropdownOptions>('/price-management?action=dropdown-options');
    },

    createPriceEntry(data: {
        name: string;
        procedure_id?: number | null;
        procedure_name?: string | null;
        slug?: string;
        category?: string | null;
        subcategory?: string | null;
        subcategory_id?: number | null;
        short_description?: string | null;
        description?: string | null;
        additional_fields?: Record<string, string> | null;
        additional_costs?: Array<{
            label: string;
            amountMode?: 'exact' | 'range';
            amount: number;
            amountMin?: number;
            amountMax?: number;
            required?: boolean;
            countsTowardMax?: boolean;
        }> | null;
        exact_price?: number | null;
        price_range_min?: number | null;
        price_range_max?: number | null;
        price: number;
        price_text?: string | null;
        pricing_config?: unknown;
        duration_minutes?: number;
        is_active?: boolean;
    }) {
        return client.request<{ id: number }>('/price-management', {
            method: 'POST',
            body: JSON.stringify(data),
        });
    },

    updatePriceEntry(
        id: number,
        data: {
            procedure_id?: number | null;
            procedure_name?: string | null;
            name?: string;
            price?: number;
            price_text?: string | null;
            pricing_config?: unknown;
            is_active?: boolean;
            category?: string | null;
            subcategory?: string | null;
            subcategory_id?: number | null;
            short_description?: string | null;
            description?: string | null;
            additional_fields?: Record<string, string> | null;
            additional_costs?: Array<{
                label: string;
                amountMode?: 'exact' | 'range';
                amount: number;
                amountMin?: number;
                amountMax?: number;
                required?: boolean;
                countsTowardMax?: boolean;
            }> | null;
            exact_price?: number | null;
            price_range_min?: number | null;
            price_range_max?: number | null;
            reason?: string;
        }
    ) {
        return client.request<void>(`/price-management/${id}`, {
            method: 'PATCH',
            body: JSON.stringify(data),
        });
    },

    bulkUpdatePriceEntries(data: {
        updates: { id: number; price: number; price_text?: string | null }[];
        reason?: string;
    }) {
        return client.request<{ updated: number }>('/price-management/bulk-update', {
            method: 'PATCH',
            body: JSON.stringify(data),
        });
    },

    duplicatePriceEntry(data: {
        source_id: number;
        name: string;
        slug?: string;
        price_multiplier?: number;
    }) {
        return client.request<{ id: number }>('/price-management/duplicate', {
            method: 'POST',
            body: JSON.stringify(data),
        });
    },

    batchDeletePriceEntries(ids: number[]) {
        return client.request<{ deleted: number }>('/price-management/delete', {
            method: 'DELETE',
            body: JSON.stringify({ ids }),
        });
    },

    async getPriceAuditLog(filters?: {
        procedure_id?: number;
        staff_id?: number;
        change_type?: string;
        changed_by?: number;
        from_date?: string;
        to_date?: string;
        page?: number;
        limit?: number;
    }) {
        const searchParams = new URLSearchParams();
        if (filters) {
            for (const [key, value] of Object.entries(filters)) {
                if (value == null) continue;
                if (typeof value === 'string' && value.trim().length === 0) continue;
                searchParams.append(key, String(value));
            }
        }
        const query = searchParams.toString();
        const response = await client.request<PriceAuditLogEntry[]>(
            `/price-management/audit${query ? `?${query}` : ''}`
        );
        const normalized = normalizeListResponse(
            response as ApiResponse<PriceAuditLogEntry[]> & {
                page?: number;
                limit?: number;
                total?: number;
                totalPages?: number;
            }
        );
        return normalized.pagination ? { ...response, ...normalized } : response;
    },

    exportPriceData(params?: {
        format?: 'csv' | 'json';
        category?: string;
        status?: string;
        currency?: 'PLN' | 'EUR' | 'USD';
    }) {
        const searchParams = new URLSearchParams();
        if (params) {
            for (const [key, value] of Object.entries(params)) {
                if (value != null) searchParams.append(key, String(value));
            }
        }
        const query = searchParams.toString();
        return client.request<PriceExportData[]>(
            `/price-management/export${query ? `?${query}` : ''}`
        );
    },

    // ─── Managed Category CRUD ─────────────

    getManagedCategories() {
        return client.request<ManagedCategoryOption[]>(
            '/price-management?action=manage-categories'
        );
    },

    createManagedCategory(name: string) {
        return client.request<ManagedCategoryOption>('/price-management', {
            method: 'POST',
            body: JSON.stringify({ action: 'create-category', name }),
        });
    },

    updateManagedCategory(id: number, name: string) {
        return client.request<ManagedCategoryOption>('/price-management', {
            method: 'POST',
            body: JSON.stringify({ action: 'update-category', id, name }),
        });
    },

    deleteManagedCategory(id: number) {
        return client.request<void>('/price-management', {
            method: 'POST',
            body: JSON.stringify({ action: 'delete-category', id }),
        });
    },

    reorderManagedCategories(ids: number[]) {
        return client.request<ManagedCategoryOption[]>('/price-management', {
            method: 'POST',
            body: JSON.stringify({ action: 'reorder-categories', ids }),
        });
    },

    reorderCategoryEntries(category: string, ids: number[], subcategory?: string | null) {
        return client.request<void>('/price-management', {
            method: 'POST',
            body: JSON.stringify({
                action: 'reorder-category-entries',
                category,
                subcategory: subcategory ?? null,
                ids,
            }),
        });
    },

    // ─── Managed Procedure Name CRUD ─────────────

    getManagedProcedureNames() {
        return client.request<ManagedProcedureNameOption[]>(
            '/price-management?action=manage-procedure-names'
        );
    },

    createManagedProcedureName(name: string, procedureId?: number | null) {
        return client.request<ManagedProcedureNameOption>('/price-management', {
            method: 'POST',
            body: JSON.stringify({
                action: 'create-procedure-name',
                name,
                procedure_id: procedureId ?? null,
            }),
        });
    },

    updateManagedProcedureName(id: number, name: string) {
        return client.request<ManagedProcedureNameOption>('/price-management', {
            method: 'POST',
            body: JSON.stringify({ action: 'update-procedure-name', id, name }),
        });
    },

    deleteManagedProcedureName(id: number) {
        return client.request<void>('/price-management', {
            method: 'POST',
            body: JSON.stringify({ action: 'delete-procedure-name', id }),
        });
    },

    // ─── Managed Additional Cost Label CRUD ─────────────

    getManagedAdditionalCostLabels() {
        return client.request<ManagedAdditionalCostLabelOption[]>(
            '/price-management?action=manage-additional-cost-labels'
        );
    },

    createManagedAdditionalCostLabel(name: string) {
        return client.request<ManagedAdditionalCostLabelOption>('/price-management', {
            method: 'POST',
            body: JSON.stringify({ action: 'create-additional-cost-label', name }),
        });
    },

    updateManagedAdditionalCostLabel(id: number, name: string) {
        return client.request<ManagedAdditionalCostLabelOption>('/price-management', {
            method: 'POST',
            body: JSON.stringify({ action: 'update-additional-cost-label', id, name }),
        });
    },

    // ─── Managed Subcategory CRUD ─────────────

    getManagedSubcategories() {
        return client.request<ManagedSubcategoryOption[]>(
            '/price-management?action=manage-subcategories'
        );
    },

    createManagedSubcategory(payload: {
        name: string;
        description?: string | null;
        is_visible?: boolean;
        localized_labels?: ManagedTaxonomyLocaleLabels | null;
    }) {
        return client.request<ManagedSubcategoryOption>('/price-management', {
            method: 'POST',
            body: JSON.stringify({ action: 'create-subcategory', ...payload }),
        });
    },

    updateManagedSubcategory(
        id: number,
        payload: {
            name: string;
            description?: string | null;
            is_visible?: boolean;
            localized_labels?: ManagedTaxonomyLocaleLabels | null;
        }
    ) {
        return client.request<ManagedSubcategoryOption>('/price-management', {
            method: 'POST',
            body: JSON.stringify({ action: 'update-subcategory', id, ...payload }),
        });
    },

    deleteManagedSubcategory(id: number, replacementSubcategoryId?: number | null) {
        return client.request<void>('/price-management', {
            method: 'POST',
            body: JSON.stringify({
                action: 'delete-subcategory',
                id,
                replacement_subcategory_id: replacementSubcategoryId ?? null,
            }),
        });
    },

    reorderManagedSubcategories(ids: number[]) {
        return client.request<ManagedSubcategoryOption[]>('/price-management', {
            method: 'POST',
            body: JSON.stringify({ action: 'reorder-subcategories', ids }),
        });
    },
});
