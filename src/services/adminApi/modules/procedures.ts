import type { AdminApiRequestClient } from '../core/types';
import type {
    Procedure,
    ProcedureCategory,
    ProcedureMediaAsset,
    ProcedureMediaQuotaOverview,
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

export const createProceduresModule = (
    client: Pick<AdminApiRequestClient, 'request' | 'requestWithUploadProgress'>
) => ({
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
        searchParams.append('admin_fresh', 'true');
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

    getProcedure(slugOrId: string | number, lang?: string, options?: { includeMedia?: boolean }) {
        // admin_fresh=true bypasses s-maxage CDN caching so saves are immediately
        // visible when the editor reloads after a PUT (see getProcedure controller).
        const searchParams = new URLSearchParams({ admin_fresh: 'true' });
        if (lang && lang !== 'pl') searchParams.append('lang', lang);
        if (options?.includeMedia) searchParams.append('include_media', 'true');
        return client.request<Procedure>(`/procedures/${slugOrId}?${searchParams}`);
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

    reorderProcedures(items: Array<{ id: number; order_index: number }>) {
        return client.request<void>('/procedures/reorder', {
            method: 'PATCH',
            body: JSON.stringify({ items }),
        });
    },

    toggleProcedureFeatured(id: number) {
        return client.request<{ id: number; is_featured: boolean }>(
            `/procedures/${id}/toggle-featured`,
            { method: 'PATCH' }
        );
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

    listProcedureMedia(
        procedureId: number,
        params?: { type?: 'image' | 'video'; status?: string; search?: string }
    ) {
        const query = new URLSearchParams();
        if (params?.type) query.set('type', params.type);
        if (params?.status) query.set('status', params.status);
        if (params?.search) query.set('search', params.search);

        const suffix = query.toString();
        return client.request<ProcedureMediaAsset[]>(
            `/procedures/${procedureId}/media${suffix ? `?${suffix}` : ''}`
        );
    },

    uploadProcedureMedia(
        procedureId: number,
        files: File[],
        onProgress?: (progressPercent: number) => void
    ) {
        const formData = new FormData();
        files.forEach((file) => formData.append('files', file));

        return client.requestWithUploadProgress<ProcedureMediaAsset[]>(
            `/procedures/${procedureId}/media`,
            formData,
            onProgress
        );
    },

    replaceProcedureMedia(procedureId: number, mediaId: number, file: File) {
        const formData = new FormData();
        formData.append('file', file);
        return client.request<ProcedureMediaAsset>(`/procedures/${procedureId}/media/${mediaId}`, {
            method: 'PUT',
            body: formData,
        });
    },

    deleteProcedureMedia(procedureId: number, mediaId: number) {
        return client.request<void>(`/procedures/${procedureId}/media/${mediaId}`, {
            method: 'DELETE',
        });
    },

    initiateProcedureMediaUpload(
        procedureId: number,
        payload: {
            mimeType: string;
            originalName: string;
            totalBytes: number;
            totalChunks: number;
            chunkSizeBytes: number;
        }
    ) {
        return client.request<{
            uploadId: string;
            chunkSizeBytes: number;
            expiresAt: string;
        }>(`/procedures/${procedureId}/media/uploads/initiate`, {
            method: 'POST',
            body: JSON.stringify(payload),
        });
    },

    uploadProcedureMediaChunk(
        procedureId: number,
        uploadId: string,
        chunkIndex: number,
        chunk: Blob
    ) {
        const formData = new FormData();
        formData.append('chunk', chunk, `chunk-${chunkIndex}.part`);

        return client.request<{
            uploadId: string;
            uploadedChunkCount: number;
            totalChunks: number;
            complete: boolean;
        }>(`/procedures/${procedureId}/media/uploads/${uploadId}/chunk/${chunkIndex}`, {
            method: 'PUT',
            body: formData,
        });
    },

    completeProcedureMediaUpload(procedureId: number, uploadId: string) {
        return client.request<ProcedureMediaAsset>(
            `/procedures/${procedureId}/media/uploads/${uploadId}/complete`,
            {
                method: 'POST',
            }
        );
    },

    abortProcedureMediaUpload(procedureId: number, uploadId: string) {
        return client.request<{ aborted: boolean }>(
            `/procedures/${procedureId}/media/uploads/${uploadId}/abort`,
            {
                method: 'POST',
            }
        );
    },

    getMediaQuotaPolicy(scopeType: 'global' | 'organization' | 'user', scopeId: string) {
        const query = new URLSearchParams({ scope_type: scopeType, scope_id: scopeId });
        return client.request<ProcedureMediaQuotaOverview>(`/admin/media/quotas?${query}`);
    },

    updateMediaQuotaPolicy(payload: {
        scopeType: 'global' | 'organization' | 'user';
        scopeId: string;
        maxAssets: number | null;
        maxBytes: number | null;
        maxFileSizeBytes: number | null;
        allowedMimeTypes: string[];
        uploadsPerMinute: number;
    }) {
        return client.request<ProcedureMediaQuotaOverview>('/admin/media/quotas', {
            method: 'PUT',
            body: JSON.stringify(payload),
        });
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

    /**
     * Persist category order sequentially to avoid production WAF/rate-limit bursts.
     * orderedIds must contain category IDs in the desired display order (index 0 = first).
     */
    async reorderProcedureCategories(orderedIds: number[]) {
        const responses: ProcedureCategory[] = [];

        for (let index = 0; index < orderedIds.length; index += 1) {
            const id = orderedIds[index];
            const response = await client.request<ProcedureCategory>(
                `/procedure-categories/${id}`,
                {
                    method: 'PUT',
                    body: JSON.stringify({ order_index: index }),
                }
            );
            if (response.data) {
                responses.push(response.data);
            }
        }

        return responses;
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
