import type { AdminApiRequestClient } from '../core/types';
import type {
    Procedure,
    ProcedureCategory,
    ProcedureStep,
    ProcedureTreatmentComment,
    ProcedureTreatmentVersion,
} from '../types';

const stripPricingFieldsFromProcedureFormData = (data: FormData): FormData => {
    const sanitized = new FormData();
    data.forEach((value, key) => {
        if (key === 'price' || key === 'price_text' || key === 'pricing_config') {
            return;
        }
        sanitized.append(key, value);
    });
    return sanitized;
};

export const createProceduresModule = (client: Pick<AdminApiRequestClient, 'request'>) => ({
    getProceduresV2(params?: {
        category?: string;
        subcategory?: string;
        search?: string;
        activeOnly?: boolean;
        lang?: string;
    }) {
        return this.getProcedures(params);
    },

    getProcedures(params?: {
        category?: string;
        subcategory?: string;
        search?: string;
        activeOnly?: boolean;
        lang?: string;
    }) {
        const searchParams = new URLSearchParams();
        if (params?.category) searchParams.append('category', params.category);
        if (params?.subcategory) searchParams.append('subcategory', params.subcategory);
        if (params?.search) searchParams.append('search', params.search);
        if (params?.activeOnly !== undefined)
            searchParams.append('active_only', params.activeOnly.toString());
        if (params?.lang && params.lang !== 'pl') searchParams.append('lang', params.lang);
        return client.request<Procedure[]>(`/procedures?${searchParams}`);
    },

    getFeaturedProcedures(limit?: number, lang?: string) {
        const params = new URLSearchParams();
        if (typeof limit === 'number' && limit > 0) {
            params.append('limit', limit.toString());
        }
        if (lang && lang !== 'pl') params.append('lang', lang);

        const query = params.toString();
        return client.request<Procedure[]>(`/procedures/featured${query ? `?${query}` : ''}`);
    },

    getProcedure(slugOrId: string | number, lang?: string) {
        const params = lang && lang !== 'pl' ? `?lang=${lang}` : '';
        return client.request<Procedure>(`/procedures/${slugOrId}${params}`);
    },

    getProcedureById(id: number, lang?: string) {
        return this.getProcedure(id, lang);
    },

    getProcedureCategoryStats() {
        return client.request<{ category: string; subcategory: string; count: number }[]>(
            '/procedures/categories'
        );
    },

    createProcedure(data: FormData) {
        const sanitized = stripPricingFieldsFromProcedureFormData(data);
        return client.request<Procedure>('/procedures', { method: 'POST', body: sanitized });
    },

    createProcedureV2(data: FormData) {
        return this.createProcedure(data);
    },

    updateProcedure(id: number, data: FormData) {
        const sanitized = stripPricingFieldsFromProcedureFormData(data);
        return client.request<Procedure>(`/procedures/${id}`, { method: 'PUT', body: sanitized });
    },

    updateProcedureV2(id: number, data: FormData) {
        return this.updateProcedure(id, data);
    },

    setProcedureActiveState(id: number, isActive: boolean) {
        return client.request<Procedure>(`/procedures/${id}`, {
            method: 'PUT',
            body: JSON.stringify({ is_active: isActive }),
        });
    },

    assignStaffToProcedure(procedureId: number, staffIds: number[]) {
        return client.request<void>(`/procedures/${procedureId}/assign-staff`, {
            method: 'PATCH',
            body: JSON.stringify({ staff_ids: staffIds }),
        });
    },

    deleteProcedure(id: number) {
        return client.request<void>(`/procedures/${id}`, { method: 'DELETE' });
    },

    deleteProcedureV2(id: number) {
        return this.deleteProcedure(id);
    },

    bulkDeleteProcedures(ids: number[]) {
        return client.request<void>('/procedures/bulk', {
            method: 'DELETE',
            body: JSON.stringify({ ids }),
        });
    },

    deleteCategory(category: string, subcategory?: string) {
        const url = subcategory
            ? `/procedures/categories/${encodeURIComponent(category)}?subcategory=${encodeURIComponent(subcategory)}`
            : `/procedures/categories/${encodeURIComponent(category)}`;
        return client.request<void>(url, { method: 'DELETE' });
    },

    uploadProcedureIcon(procedureId: number, file: File) {
        const formData = new FormData();
        formData.append('icon', file);
        return client.request<{ icon_url: string }>(`/procedures/${procedureId}/upload-icon`, {
            method: 'POST',
            body: formData,
        });
    },

    uploadProcedureCardPhoto(procedureId: number, file: File) {
        const formData = new FormData();
        formData.append('image', file);
        return client.request<{ image_url: string }>(
            `/procedures/${procedureId}/upload-card-photo`,
            {
                method: 'POST',
                body: formData,
            }
        );
    },

    getProcedureSteps(procedureId: number) {
        return client.request<ProcedureStep[]>(`/procedures/${procedureId}/steps`);
    },

    createProcedureStep(procedureId: number, data: FormData) {
        return client.request<ProcedureStep>(`/procedures/${procedureId}/steps`, {
            method: 'POST',
            body: data,
        });
    },

    updateProcedureStep(procedureId: number, stepId: number, data: FormData) {
        return client.request<ProcedureStep>(`/procedures/${procedureId}/steps/${stepId}`, {
            method: 'PUT',
            body: data,
        });
    },

    deleteProcedureStep(procedureId: number, stepId: number, keepInGallery = false) {
        return client.request<void>(
            `/procedures/${procedureId}/steps/${stepId}?keep_in_gallery=${keepInGallery}`,
            {
                method: 'DELETE',
            }
        );
    },

    reorderProcedureSteps(procedureId: number, stepIds: number[]) {
        return client.request<ProcedureStep[]>(`/procedures/${procedureId}/steps/reorder`, {
            method: 'PATCH',
            body: JSON.stringify({ step_ids: stepIds }),
        });
    },

    bulkSaveProcedureSteps(procedureId: number, steps: Partial<ProcedureStep>[]) {
        return client.request<ProcedureStep[]>(`/procedures/${procedureId}/steps/bulk`, {
            method: 'PUT',
            body: JSON.stringify({ steps }),
        });
    },

    getProcedureTreatmentVersions(
        procedureId: number,
        options?: { locale?: 'pl' | 'en' | 'de'; includeComments?: boolean }
    ) {
        const params = new URLSearchParams();
        if (options?.locale) params.set('locale', options.locale);
        if (options?.includeComments) params.set('include', 'comments');

        return client.request<ProcedureTreatmentVersion[] | ProcedureTreatmentComment[]>(
            `/procedures/${procedureId}/treatment/versions?${params}`
        );
    },

    addProcedureTreatmentComment(
        procedureId: number,
        data: { locale: 'pl' | 'en' | 'de'; comment: string }
    ) {
        return client.request<ProcedureTreatmentComment>(
            `/procedures/${procedureId}/treatment/versions`,
            {
                method: 'POST',
                body: JSON.stringify(data),
            }
        );
    },

    revertProcedureTreatmentVersion(
        procedureId: number,
        versionId: number,
        locale: 'pl' | 'en' | 'de'
    ) {
        return client.request<Procedure>(
            `/procedures/${procedureId}/treatment/versions/${versionId}/revert`,
            {
                method: 'POST',
                body: JSON.stringify({ locale }),
            }
        );
    },

    exportProcedures(format: 'json' | 'csv' = 'json') {
        return client.request<unknown>(`/procedures/export?format=${format}`);
    },

    importProcedures(items: Array<Record<string, unknown>>) {
        return client.request<{ imported: number; items: unknown[] }>('/procedures/import', {
            method: 'POST',
            body: JSON.stringify({ items }),
        });
    },

    getProcedureCategories(activeOnly = false) {
        const params = new URLSearchParams();
        if (activeOnly) params.set('activeOnly', 'true');
        return client.request<ProcedureCategory[]>(`/procedure-categories?${params}`);
    },

    getProcedureCategory(id: number) {
        return client.request<ProcedureCategory>(`/procedure-categories/${id}`);
    },

    createProcedureCategory(data: {
        name: string;
        description?: string;
        order_index?: number;
        is_active?: boolean;
    }) {
        return client.request<ProcedureCategory>('/procedure-categories', {
            method: 'POST',
            body: JSON.stringify(data),
        });
    },

    updateProcedureCategory(
        id: number,
        data: {
            name?: string;
            description?: string;
            order_index?: number;
            is_active?: boolean;
        }
    ) {
        return client.request<ProcedureCategory>(`/procedure-categories/${id}`, {
            method: 'PUT',
            body: JSON.stringify(data),
        });
    },

    deleteProcedureCategory(id: number) {
        return client.request<void>(`/procedure-categories/${id}`, { method: 'DELETE' });
    },

    uploadCategoryIcon(id: number, file: File) {
        const formData = new FormData();
        formData.append('icon', file);
        return client.request<ProcedureCategory>(`/procedure-categories/${id}/icon`, {
            method: 'POST',
            body: formData,
        });
    },

    uploadCategoryBackground(id: number, file: File) {
        const formData = new FormData();
        formData.append('background', file);
        return client.request<ProcedureCategory>(`/procedure-categories/${id}/background`, {
            method: 'POST',
            body: formData,
        });
    },

    deleteCategoryIcon(id: number) {
        return client.request<ProcedureCategory>(`/procedure-categories/${id}/icon`, {
            method: 'DELETE',
        });
    },

    deleteCategoryBackground(id: number) {
        return client.request<ProcedureCategory>(`/procedure-categories/${id}/background`, {
            method: 'DELETE',
        });
    },
});
