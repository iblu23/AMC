import type {
    GlobalSeoConfig,
    RobotsTxtConfig,
    SitemapConfig,
} from '@/lib/globalSeoConfig';
import type { PageSeoKey, PageSeoLocale, PageSeoOverride } from '@/lib/pageSeoOverrides';
import type { PriceListSeoConfig } from '@/lib/priceListSeoConfig';

import type { AdminApiRequestClient } from '../core/types';
import type {
    ContentLocationItem,
    ContentLocationRevision,
    ContentLocationUpdatePayload,
    LocalSeoAiAssistPayload,
    LocalSeoAiGeneratedFields,
    LocalSeoAiInsights,
    LocalSeoDeleteAllReport,
    LocalSeoGenerationReport,
    LocationAdminItem,
    LocationAdminPayload,
    LocationEntityType,
    SeoQaData,
} from '../types';

export interface PriceListSeoConfigResponse {
    config: PriceListSeoConfig;
    validation: {
        jsonLdValid: boolean;
        hreflangValid: boolean;
    };
}

// ─── SEO Command Center — response shapes ───────────────────────────────────────

export interface SeoCommandCenterOverview {
    summary: {
        averageScore: number;
        pagesCoverage: number;
        totalOverrides: number;
        expectedOverrides: number;
        duplicateTitleCount: number;
        totalMissingTitles: number;
        totalMissingDescriptions: number;
        globalsConfigured: boolean;
        robotsRulesCount: number;
    };
    entityHealth: {
        entity: string;
        total: number;
        missingTitle: number;
        missingDescription: number;
        missingSchema: number;
    }[];
    schemaCoverageByEntity: {
        entity: string;
        total: number;
        withSchema: number;
        percent: number;
    }[];
    duplicateTitles: { title: string; pages: string[] }[];
    overrides: {
        pageKey: string;
        locale: string;
        titleTag: string;
        metaDescription: string;
        seoScore: number;
        hasSchema: boolean;
        updatedAt: string | null;
    }[];
}

export interface PageSeoListResponse {
    rows: PageSeoOverride[];
    total: number;
    keys: readonly string[];
    locales: readonly string[];
}

export interface PageSeoDetailResponse {
    pageKey: string;
    locales: string[];
    overrides: PageSeoOverride[];
}

export interface PageSeoAuditResponse {
    pageKey: string;
    scoreByLocale: Record<string, number>;
    averageScore: number;
    issues: {
        severity: 'error' | 'warning' | 'info';
        code: string;
        message: string;
        locale: string;
    }[];
    errorCount: number;
    warningCount: number;
}

export interface GlobalSeoConfigResponse {
    config: GlobalSeoConfig;
    validation?: {
        organizationSchemaValid: boolean;
    };
}

export interface RobotsTxtConfigResponse {
    config: RobotsTxtConfig;
    preview: string;
}

export interface SitemapSummaryResponse {
    config: SitemapConfig;
    counts: Record<string, number>;
    total: number;
}

export type SeoBulkAction =
    | { action: 'find_replace_titles'; entity: 'procedures' | 'staff'; find: string; replace: string; dryRun?: boolean }
    | { action: 'find_replace_descriptions'; entity: 'procedures' | 'staff'; find: string; replace: string; dryRun?: boolean }
    | { action: 'set_noindex_draft_pages'; dryRun?: boolean }
    | { action: 'clear_all_overrides'; confirm: true }
    | { action: 'revalidate_seo_caches' };

export interface SeoBulkActionResponse {
    action: string;
    affectedCount?: number;
    dryRun?: boolean;
    ok?: boolean;
}

export const createSeoModule = (
    client: Pick<AdminApiRequestClient, 'request' | 'requestWithSWRCache'>
) => ({
    checkSlugAvailability(slug: string, type: string, excludeId?: number) {
        const params = new URLSearchParams({ slug, type });
        if (excludeId) params.set('exclude_id', String(excludeId));
        return client.request<{ available: boolean; slug: string; type: string }>(
            `/admin/check-slug?${params}`
        );
    },

    getSeoQaDashboard(options?: { limit?: number; includeSsr?: boolean; bypassCache?: boolean }) {
        const params = new URLSearchParams();
        if (options?.limit) params.append('limit', options.limit.toString());
        if (options?.includeSsr) params.append('includeSsr', '1');

        const query = params.toString();
        const endpoint = `/dashboard/seo-qa${query ? `?${query}` : ''}`;

        return client.requestWithSWRCache<SeoQaData>(
            `dashboard:seo-qa:${query}`,
            endpoint,
            {},
            {
                ttlMs: 15_000,
                swrMs: 45_000,
            },
            options?.bypassCache ?? false
        );
    },

    refreshSeoQaDashboard(options?: { limit?: number; includeSsr?: boolean }) {
        const params = new URLSearchParams();
        if (options?.limit) params.append('limit', options.limit.toString());
        if (options?.includeSsr) params.append('includeSsr', '1');

        const query = params.toString();
        const endpoint = `/dashboard/seo-qa${query ? `?${query}` : ''}`;

        return client.request<SeoQaData>(endpoint, {
            method: 'POST',
        });
    },

    generateAllLocalSeoPages() {
        return client.request<LocalSeoGenerationReport>('/content-locations/generate-all', {
            method: 'POST',
        });
    },

    deleteAllLocalSeoPages(options?: { permanent?: boolean }) {
        const qs = options?.permanent ? '?permanent=1' : '';
        return client.request<LocalSeoDeleteAllReport>(`/content-locations/generate-all${qs}`, {
            method: 'DELETE',
        });
    },

    getLocations(opts?: {
        country?: string;
        type?: LocationEntityType;
        isPrimary?: boolean;
        isActive?: boolean;
        limit?: number;
        offset?: number;
    }) {
        const params = new URLSearchParams();
        if (opts?.country) params.set('country', opts.country);
        if (opts?.type) params.set('type', opts.type);
        if (opts?.isPrimary !== undefined) params.set('isPrimary', opts.isPrimary ? '1' : '0');
        if (opts?.isActive !== undefined) params.set('isActive', opts.isActive ? '1' : '0');
        if (opts?.limit) params.set('limit', String(opts.limit));
        if (opts?.offset) params.set('offset', String(opts.offset));
        return client.request<LocationAdminItem[]>(`/locations?${params}`);
    },

    createLocation(data: LocationAdminPayload) {
        return client.request<LocationAdminItem>('/locations', {
            method: 'POST',
            body: JSON.stringify(data),
        });
    },

    updateLocation(slug: string, data: Partial<LocationAdminPayload>) {
        return client.request<LocationAdminItem>(`/locations/${encodeURIComponent(slug)}`, {
            method: 'PUT',
            body: JSON.stringify(data),
        });
    },

    deleteLocation(slug: string) {
        return client.request<{ deleted: boolean; id: number; name: string }>(
            `/locations/${encodeURIComponent(slug)}`,
            {
                method: 'DELETE',
            }
        );
    },

    getContentLocations(opts?: {
        entityType?: string;
        aiStatus?: string;
        search?: string;
        showDeleted?: boolean;
        published?: boolean | null;
        limit?: number;
        offset?: number;
    }) {
        const params = new URLSearchParams();
        if (opts?.entityType) params.set('entityType', opts.entityType);
        if (opts?.aiStatus) params.set('aiStatus', opts.aiStatus);
        if (opts?.search) params.set('search', opts.search);
        if (opts?.showDeleted) params.set('showDeleted', 'true');
        if (opts?.published === true) params.set('published', 'true');
        if (opts?.published === false) params.set('published', 'false');
        if (opts?.limit) params.set('limit', String(opts.limit));
        if (opts?.offset) params.set('offset', String(opts.offset));
        return client.request<ContentLocationItem[]>(`/content-locations?${params}`);
    },

    getContentLocation(id: number) {
        return client.request<ContentLocationItem>(`/content-locations/${id}`);
    },

    updateContentLocation(id: number, data: Partial<ContentLocationUpdatePayload>) {
        return client.request<{ id: number; revision: number }>(`/content-locations/${id}`, {
            method: 'PUT',
            body: JSON.stringify(data),
        });
    },

    deleteContentLocation(id: number, permanent = false) {
        const qs = permanent ? '?permanent=true' : '';
        return client.request<{ id: number; permanent: boolean }>(`/content-locations/${id}${qs}`, {
            method: 'DELETE',
        });
    },

    getContentLocationRevisions(id: number) {
        return client.request<ContentLocationRevision[]>(`/content-locations/${id}/revisions`);
    },

    rollbackContentLocation(id: number, revisionNumber: number) {
        return client.request<{ id: number; rolledBackTo: number; newRevision: number }>(
            `/content-locations/${id}/revisions`,
            {
                method: 'POST',
                body: JSON.stringify({ revisionNumber }),
            }
        );
    },

    bulkContentLocationAction(action: string, ids: number[]) {
        return client.request<{ action: string; requested: number; affected: number }>(
            '/content-locations/bulk',
            {
                method: 'POST',
                body: JSON.stringify({ action, ids }),
            }
        );
    },

    generateLocalSeoWithAi(payload: LocalSeoAiAssistPayload) {
        return client.request<{
            generated: LocalSeoAiGeneratedFields;
            generatedAt: string;
        }>('/ai/local-seo-assist', {
            method: 'POST',
            body: JSON.stringify({
                mode: 'generate',
                ...payload,
            }),
        });
    },

    generateLocalSeoInsights(payload: LocalSeoAiAssistPayload) {
        return client.request<{
            insights: LocalSeoAiInsights;
            generatedAt: string;
        }>('/ai/local-seo-assist', {
            method: 'POST',
            body: JSON.stringify({
                mode: 'insights',
                ...payload,
            }),
        });
    },

    getPriceListSeoConfig() {
        return client.request<PriceListSeoConfigResponse>('/admin/page-seo/cennik');
    },

    updatePriceListSeoConfig(config: PriceListSeoConfig) {
        return client.request<PriceListSeoConfigResponse>('/admin/page-seo/cennik', {
            method: 'PUT',
            body: JSON.stringify({ config }),
        });
    },

    // ─── SEO Command Center hub ─────────────────────────────────────────────────
    getSeoCommandCenterOverview() {
        return client.request<SeoCommandCenterOverview>('/admin/seo-command-center/overview');
    },

    listPageSeoOverrides() {
        return client.request<PageSeoListResponse>('/admin/seo-command-center/pages');
    },

    getPageSeoOverride(pageKey: PageSeoKey, locale?: PageSeoLocale) {
        const qs = locale ? `?locale=${encodeURIComponent(locale)}` : '';
        return client.request<PageSeoDetailResponse>(
            `/admin/seo-command-center/pages/${encodeURIComponent(pageKey)}${qs}`
        );
    },

    updatePageSeoOverride(
        pageKey: PageSeoKey,
        overrides: Partial<PageSeoOverride>[]
    ) {
        return client.request<PageSeoDetailResponse>(
            `/admin/seo-command-center/pages/${encodeURIComponent(pageKey)}`,
            {
                method: 'PUT',
                body: JSON.stringify({ overrides }),
            }
        );
    },

    deletePageSeoOverride(pageKey: PageSeoKey, locale?: PageSeoLocale) {
        const qs = locale ? `?locale=${encodeURIComponent(locale)}` : '';
        return client.request<{ pageKey: string; deleted: string[] }>(
            `/admin/seo-command-center/pages/${encodeURIComponent(pageKey)}${qs}`,
            {
                method: 'DELETE',
            }
        );
    },

    auditPageSeo(pageKey: PageSeoKey) {
        return client.request<PageSeoAuditResponse>(
            `/admin/seo-command-center/pages/${encodeURIComponent(pageKey)}/audit`
        );
    },

    getGlobalSeoConfig() {
        return client.request<GlobalSeoConfigResponse>('/admin/seo-command-center/globals');
    },

    updateGlobalSeoConfig(config: GlobalSeoConfig) {
        return client.request<GlobalSeoConfigResponse>('/admin/seo-command-center/globals', {
            method: 'PUT',
            body: JSON.stringify({ config }),
        });
    },

    getRobotsTxtConfig() {
        return client.request<RobotsTxtConfigResponse>('/admin/seo-command-center/robots');
    },

    updateRobotsTxtConfig(config: RobotsTxtConfig) {
        return client.request<RobotsTxtConfigResponse>('/admin/seo-command-center/robots', {
            method: 'PUT',
            body: JSON.stringify({ config }),
        });
    },

    getSitemapSummary() {
        return client.request<SitemapSummaryResponse>('/admin/seo-command-center/sitemap');
    },

    updateSitemapConfig(config: SitemapConfig) {
        return client.request<{ config: SitemapConfig }>('/admin/seo-command-center/sitemap', {
            method: 'PUT',
            body: JSON.stringify({ config }),
        });
    },

    getSchemaDefaults() {
        return client.request<{
            organizationSchemaJsonLd: string;
            defaultBreadcrumbsEnabled: boolean;
            valid: boolean;
        }>('/admin/seo-command-center/schema-defaults');
    },

    updateSchemaDefaults(payload: {
        organizationSchemaJsonLd: string;
        defaultBreadcrumbsEnabled?: boolean;
    }) {
        return client.request<{
            organizationSchemaJsonLd: string;
            defaultBreadcrumbsEnabled: boolean;
            updatedAt: string | null;
        }>('/admin/seo-command-center/schema-defaults', {
            method: 'PUT',
            body: JSON.stringify(payload),
        });
    },

    runSeoBulkAction(payload: SeoBulkAction) {
        return client.request<SeoBulkActionResponse>('/admin/seo-command-center/bulk', {
            method: 'POST',
            body: JSON.stringify(payload),
        });
    },
});
