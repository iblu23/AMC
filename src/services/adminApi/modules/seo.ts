import type {
    GlobalSeoConfig,
    RobotsTxtConfig,
    SitemapConfig,
} from '@/lib/globalSeoConfig';
import type { PageSeoKey, PageSeoLocale, PageSeoOverride } from '@/lib/pageSeoOverrides';
import type { PriceListSeoConfig } from '@/lib/priceListSeoConfig';
import type { HttpStatusAuditResult } from '@/lib/httpStatusAudit';
import type { StructuredDataAuditResult } from '@/lib/structuredDataValidator';
import type { SslAuditResult } from '@/lib/sslAudit';
import type { RedirectAuditResult } from '@/lib/redirectAudit';

import type {
    ListAssessmentsResponse,
    TriggerScoringRequest,
    TriggerScoringResponse,
} from '@/lib/seoQualityScoring';

import type { AdminApiRequestClient } from '../core/types';
import type {
    ContentLocationItem,
    ContentLocationRevision,
    ContentLocationUpdatePayload,
    DoctorProcedureLandingPagesReport,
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
        brokenLinks: number;
        orphanPages: number;
        openLinkIssues: number;
        hreflangIssueCount: number;
        hreflangSourcesWithIssues: number;
        globalsConfigured: boolean;
        robotsRulesCount: number;
    };
    hreflangAudit?: {
        auditedSources: number;
        issueCount: number;
        errorCount: number;
        warningCount: number;
        sourcesWithIssues: number;
        issues: {
            sourceType: string;
            sourceKey: string;
            sourceLabel: string;
            code: string;
            severity: 'warning' | 'error';
            locale: string | null;
            targetLocale: string | null;
            url: string | null;
            message: string;
        }[];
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

export interface SitemapPreviewResponse {
    segment: string;
    generatedXml: string;
    customXml: string | null;
    customUpdatedAt: string | null;
    hasCustomOverride: boolean;
}

export interface SitemapDryRunResponse {
    segment: string;
    total: number;
    remaining: number;
    excludedCount: number;
    excludedUrls: string[];
    patternsUsed: string[];
}

export interface SitemapValidationIssue {
    severity: 'error' | 'warning';
    code: string;
    message: string;
    detail?: string;
}

export interface SitemapSegmentValidation {
    valid: boolean;
    urlCount: number;
    byteSize: number;
    issues: SitemapValidationIssue[];
}

export interface SitemapValidateResponse {
    allValid?: boolean;
    segment?: string;
    segments?: Record<string, SitemapSegmentValidation>;
    valid?: boolean;
    urlCount?: number;
    byteSize?: number;
    issues?: SitemapValidationIssue[];
}

export interface SitemapPingResponse {
    success: boolean;
    status: number;
    urlCount: number;
    message: string;
}

export interface HreflangAuditIssue {
    sourceType: string;
    sourceKey: string;
    sourceLabel: string;
    code: string;
    severity: 'warning' | 'error';
    locale: string | null;
    targetLocale: string | null;
    url: string | null;
    message: string;
}

export interface HreflangAuditResponse {
    summary: {
        auditedSources: number;
        issueCount: number;
        errorCount: number;
        warningCount: number;
        sourcesWithIssues: number;
    };
    issues: HreflangAuditIssue[];
    sources: Array<{
        sourceType: string;
        sourceKey: string;
        sourceLabel: string;
        canonicalUrl: string | null;
        hreflang: Record<string, string>;
    }>;
}

export type BulkEntity = 'procedures' | 'staff' | 'news' | 'patient_content';

export type SeoBulkAction =
    | { action: 'find_replace_titles'; entity: BulkEntity; find: string; replace: string; useRegex?: boolean; dryRun?: boolean }
    | { action: 'find_replace_descriptions'; entity: BulkEntity; find: string; replace: string; useRegex?: boolean; dryRun?: boolean }
    | { action: 'set_noindex_draft_pages'; dryRun?: boolean }
    | { action: 'clear_all_overrides'; confirm: true }
    | { action: 'revalidate_seo_caches'; tags?: string[]; paths?: string[]; template?: 'procedures' | 'staff' | 'news' | 'patients' | 'all' }
    | { action: 'hreflang_resync'; entity: 'procedures' | 'staff' | 'news'; dryRun?: boolean };

export interface BulkPreviewRow {
    id: number;
    slug: string;
    current_val: string;
}

export interface SeoBulkActionResponse {
    action: string;
    affectedCount?: number;
    dryRun?: boolean;
    ok?: boolean;
    requiresApproval?: boolean;
    approvalId?: number;
    previewRows?: BulkPreviewRow[];
    message?: string;
}

export interface BulkChangelogRow {
    id: number;
    action: string;
    entity: string | null;
    params: Record<string, unknown> | null;
    affectedCount: number;
    dryRun: number;
    changeset: unknown;
    triggeredBy: number | null;
    approvedBy: number | null;
    createdAt: string;
}

export interface BulkPreset {
    id: string;
    name: string;
    description?: string;
    action: Record<string, unknown>;
    createdAt: string;
    createdBy?: number;
}

export interface BulkApprovalRow {
    id: number;
    action: string;
    entity: string | null;
    params: Record<string, unknown>;
    affectedCount: number;
    preview: unknown;
    status: string;
    requestedBy: number | null;
    reviewedBy: number | null;
    reviewNote: string | null;
    expiresAt: string;
    createdAt: string;
    updatedAt: string;
}

// ─── Link Health + Weekly Digest ─────────────────────────────────────────────

export interface LinkIssueRow {
    id: number;
    sourceEntity: string;
    sourceId: number;
    sourceSlug: string | null;
    sourceTitle: string | null;
    issueType: 'broken_internal_link' | 'soft_404' | 'orphan_page';
    href: string | null;
    httpStatus: number | null;
    isResolved: number;
    resolvedAt: string | null;
    firstSeenAt: string;
    lastSeenAt: string;
    lastScanAt: string;
    createdAt: string;
    updatedAt: string;
}

export interface LinkHealthSummary {
    brokenLinks: number;
    orphanPages: number;
    byEntity: Record<string, number>;
}

export interface LinkHealthResponse {
    issues: LinkIssueRow[];
    total: number;
    offset: number;
    limit: number;
    summary: LinkHealthSummary;
}

export interface LinkScanResult {
    scannedAt: string;
    durationMs: number;
    brokenLinks: number;
    orphanPages: number;
    totalIssues: number;
    newIssues: number;
    resolvedIssues: number;
}

export interface DigestRow {
    id: number;
    digestPeriodStart: string;
    digestPeriodEnd: string;
    totalIssues: number;
    newIssues: number;
    resolvedIssues: number;
    brokenLinks: number;
    soft404s: number;
    orphanPages: number;
    topAffectedEntities: { entity: string; count: number }[] | null;
    triggeredBy: string;
    createdAt: string;
}

export interface WeeklyDigestResponse {
    current: {
        periodStart: string;
        periodEnd: string;
        total: number;
        newCount: number;
        resolvedCount: number;
        brokenLinks: number;
        soft404s: number;
        orphanPages: number;
        topAffectedEntities: { entity: string; count: number }[];
    };
    history: DigestRow[];
}

// ─── Search Console + GA4 Performance ────────────────────────────────────────

export interface SearchPerformanceRow {
    pageKey: string;
    url: string;
    impressions: number;
    clicks: number;
    ctr: number;
    avgPosition: number;
    sessions: number | null;
    bounceRate: number | null;
}

export interface SearchPerformanceResponse {
    rows: SearchPerformanceRow[];
    dateRange: { startDate: string; endDate: string } | null;
    siteUrl: string | null;
    configured: { gsc: boolean; ga4: boolean };
    fetchedAt: string;
}

// ─── Core Web Vitals (CrUX) ───────────────────────────────────────────────────

export type CruxRating = 'good' | 'needs_improvement' | 'poor';

export interface CruxMetricValue {
    p75: number;
    rating: CruxRating;
    histogram: { start: number; end?: number; density: number }[];
}

export interface CruxPageRecord {
    pageKey: string;
    url: string;
    lcp: CruxMetricValue | null;
    inp: CruxMetricValue | null;
    cls: CruxMetricValue | null;
    fcp: CruxMetricValue | null;
    formFactor: string;
    dataAvailable: boolean;
}

export interface CruxOriginRecord {
    origin: string;
    lcp: CruxMetricValue | null;
    inp: CruxMetricValue | null;
    cls: CruxMetricValue | null;
    fcp: CruxMetricValue | null;
    dataAvailable: boolean;
}

export interface CoreWebVitalsResponse {
    origin: CruxOriginRecord | null;
    pages: CruxPageRecord[];
    configured: boolean;
    fetchedAt: string;
}

// ─── Mobile Usability (GSC URL Inspection) ──────────────────────────────────

export type GscMobileVerdict = 'MOBILE_FRIENDLY' | 'NOT_MOBILE_FRIENDLY' | 'VERDICT_UNSPECIFIED';

export type GscMobileIssueSeverity = 'SEVERITY_UNSPECIFIED' | 'WARNING' | 'ERROR';

export interface GscMobileIssue {
    issueType: string;
    severity: GscMobileIssueSeverity;
    message: string;
}

export interface GscMobileUsabilityRow {
    pageKey: string;
    url: string;
    verdict: GscMobileVerdict;
    issues: GscMobileIssue[];
}

export interface MobileUsabilityResponse {
    rows: GscMobileUsabilityRow[];
    configured: boolean;
    fetchedAt: string;
}

// ─── Index Status (GSC URL Inspection) ─────────────────────────────────────

export interface IndexStatusRow {
    pageKey: string;
    url: string;
    indexStatus: 'submitted' | 'indexed' | 'not_indexed' | 'error' | 'unknown';
    coverageState: string | null;
    lastCrawl: string | null;
    sitemapSubmitted: boolean;
    robotsTxtState: string | null;
    googlebotBlocked: boolean;
    pageFetchState: string | null;
    crawledAs: string | null;
    userDeclaredCanonical: string | null;
    googleSelectedCanonical: string | null;
    mobileUsability: string | null;
    richResults: unknown[] | null;
    enhancements: unknown[] | null;
    gscLastUpdated: string | null;
    syncedAt: string;
}

export interface IndexStatusStats {
    total: number;
    indexed: number;
    submitted: number;
    notIndexed: number;
    error: number;
    unknown: number;
}

export interface IndexStatusResponse {
    rows: IndexStatusRow[];
    row?: IndexStatusRow;
    stats?: IndexStatusStats;
    source?: 'cache' | 'gsc' | 'none';
    configured: boolean;
    fetchedAt: string;
}

export interface IndexingRequestResponse {
    pageKey: string;
    url: string;
    requested: boolean;
    message: string;
}

// ─── CWV Budget Report ────────────────────────────────────────────────────────

export interface CwvBudgetThresholds {
    lcpMs: number;
    inpMs: number;
    cls: number;
    fcpMs: number;
    tbtMs: number;
    ttfbMs: number | null;
}

export interface CwvBudgetActual {
    auditId: string;
    auditTitle: string;
    expected: number;
    actual: number;
    passed: boolean;
    level: string;
    url: string;
}

export interface CwvBudgetReport {
    budgets: CwvBudgetThresholds | null;
    lastRun: CwvBudgetActual[];
    hasLastRun: boolean;
    fetchedAt: string;
}

// ─── Mobile UX Config ─────────────────────────────────────────────────────────

export type LazyLoadPolicy = 'eager' | 'lazy' | 'auto';

export interface MobileUxBreakpointFontSizes {
    sm: number;
    md: number;
    lg: number;
}

export interface MobileUxLazyLoadConfig {
    aboveFold: LazyLoadPolicy;
    belowFold: LazyLoadPolicy;
    hero: LazyLoadPolicy;
}

export interface MobileUxConfig {
    viewportContent: string;
    baseFontSizes: MobileUxBreakpointFontSizes;
    lazyLoad: MobileUxLazyLoadConfig;
    updatedAt?: string;
}

export interface MobileUxConfigResponse {
    config: MobileUxConfig;
}

// ─── Keyword Cannibalization ───────────────────────────────────────────────────

export interface CannibalizationPage {
    entityType: string;
    entityId: number | string;
    label: string;
    path: string;
}

export interface CannibalizationGroup {
    keyword: string;
    pages: CannibalizationPage[];
}

export interface CannibalizationReport {
    groups: CannibalizationGroup[];
    totalKeywords: number;
    fetchedAt: string;
}

// ─── Image Alts ───────────────────────────────────────────────────────────────

export type ImageAltTable = 'images' | 'news' | 'procedures' | 'gallery_section_photos';

export interface ImageAltRow {
    table: ImageAltTable;
    id: number;
    imageUrl: string;
    altText: string | null;
    label: string;
    missingAlt: boolean;
}

export interface ImageAltsResponse {
    rows: ImageAltRow[];
    missingCount: number;
    fetchedAt: string;
}

export interface AltSavePayload {
    table: ImageAltTable;
    id: number;
    altText: string;
}

export interface AltSuggestPayload {
    imageUrl: string;
    context?: string;
}

export interface AltSuggestResponse {
    altText: string;
    provider: 'gemini' | 'hf';
}

// ─── Content Freshness ────────────────────────────────────────────────────────

export interface FreshnessRow {
    entityType: 'procedure' | 'news' | 'page_override';
    entityId: number | string;
    label: string;
    path: string;
    updatedAt: string;
    daysSinceUpdate: number;
    stale: boolean;
}

export interface ContentFreshnessResponse {
    rows: FreshnessRow[];
    staleCount: number;
    thresholdDays: number;
    fetchedAt: string;
}

// ─── Readability ──────────────────────────────────────────────────────────────

export interface ReadabilityRow {
    entityType: 'procedure' | 'news';
    entityId: number;
    label: string;
    path: string;
    score: number;
    grade: string;
    wordCount: number;
    sentenceCount: number;
    avgWordsPerSentence: number;
}

export interface ReadabilityResponse {
    rows: ReadabilityRow[];
    fetchedAt: string;
}

// ─── Link Suggestions ─────────────────────────────────────────────────────────

export interface LinkSuggestion {
    anchor: string;
    targetPath: string;
    targetLabel: string;
    reason: string;
}

export interface LinkSuggestionsResponse {
    suggestions: LinkSuggestion[];
    provider: 'gemini' | 'hf';
    fetchedAt: string;
}

export interface LinkSuggestPayload {
    entityType: 'procedure' | 'news';
    entityId: number;
    locale?: string;
}

// ─── Content SEO Config ───────────────────────────────────────────────────────

export interface ContentSeoConfig {
    freshnessThresholdDays: number;
    updatedAt?: string;
}

export interface ContentSeoConfigResponse {
    config: ContentSeoConfig;
}

// ─── PageSpeed Live (PSI proxy) ──────────────────────────────────────────────

export interface PsiLighthouseAudit {
    id: string;
    title: string;
    score: number | null;
    displayValue?: string;
}

export interface PsiPageResult {
    url: string;
    strategy: 'mobile' | 'desktop';
    performanceScore: number;
    lcpMs: number | null;
    fcpMs: number | null;
    clsValue: number | null;
    tbtMs: number | null;
    siMs: number | null;
    audits: PsiLighthouseAudit[];
    fetchedAt: string;
}

export interface PageSpeedLiveResponse {
    results: PsiPageResult[];
    fetchedAt: string;
}

// ─────────────────────────────────────────────────────────────────────────────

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

    generateDoctorProcedureLandingPages() {
        return client.request<DoctorProcedureLandingPagesReport>(
            '/doctor-procedure-landing-pages/generate',
            { method: 'POST' }
        );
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

    getHreflangAudit() {
        return client.request<HreflangAuditResponse>('/admin/seo-command-center/hreflang');
    },

    updateSitemapConfig(config: SitemapConfig) {
        return client.request<{ config: SitemapConfig }>('/admin/seo-command-center/sitemap', {
            method: 'PUT',
            body: JSON.stringify({ config }),
        });
    },

    previewSitemapXml(segment: string) {
        return client.request<SitemapPreviewResponse>(
            `/admin/seo-command-center/sitemap/preview?segment=${encodeURIComponent(segment)}`
        );
    },

    saveCustomSitemapXml(segment: string, xml: string) {
        return client.request<{ segment: string; updatedAt: string }>(
            '/admin/seo-command-center/sitemap/preview',
            { method: 'PUT', body: JSON.stringify({ segment, xml }) }
        );
    },

    deleteCustomSitemapXml(segment: string) {
        return client.request<{ segment: string; deleted: boolean }>(
            `/admin/seo-command-center/sitemap/preview?segment=${encodeURIComponent(segment)}`,
            { method: 'DELETE' }
        );
    },

    sitemapDryRun(segment: string, patterns?: string[]) {
        const params = new URLSearchParams({ segment });
        if (patterns && patterns.length > 0) {
            params.set('patterns', patterns.join('\n'));
        }
        return client.request<SitemapDryRunResponse>(
            `/admin/seo-command-center/sitemap/dry-run?${params.toString()}`
        );
    },

    validateSitemap(payload: { segment?: string; xml?: string; all?: boolean }) {
        return client.request<SitemapValidateResponse>(
            '/admin/seo-command-center/sitemap/validate',
            { method: 'POST', body: JSON.stringify(payload) }
        );
    },

    pingSitemapIndexNow() {
        return client.request<SitemapPingResponse>(
            '/admin/seo-command-center/sitemap/ping',
            { method: 'POST', body: JSON.stringify({}) }
        );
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

    getBulkChangelog(offset = 0) {
        return client.request<{ rows: BulkChangelogRow[]; offset: number; pageSize: number }>(
            `/admin/seo-command-center/bulk/changelog?offset=${offset}`
        );
    },

    exportBulkChangelog() {
        return '/api/admin/seo-command-center/bulk/changelog?format=json';
    },

    getBulkPresets() {
        return client.request<{ presets: BulkPreset[] }>(
            '/admin/seo-command-center/bulk/presets'
        );
    },

    saveBulkPreset(payload: { name: string; description?: string; action: Record<string, unknown> }) {
        return client.request<{ preset: BulkPreset }>(
            '/admin/seo-command-center/bulk/presets',
            { method: 'POST', body: JSON.stringify(payload) }
        );
    },

    deleteBulkPreset(id: string) {
        return client.request<{ deleted: boolean; id: string }>(
            `/admin/seo-command-center/bulk/presets?id=${encodeURIComponent(id)}`,
            { method: 'DELETE' }
        );
    },

    getBulkApprovals(status = 'pending') {
        return client.request<{ approvals: BulkApprovalRow[] }>(
            `/admin/seo-command-center/bulk/approvals?status=${status}`
        );
    },

    decideBulkApproval(id: number, decision: 'approve' | 'reject', note?: string) {
        return client.request<{ decision: string; id: number; affectedCount?: number }>(
            '/admin/seo-command-center/bulk/approvals',
            { method: 'POST', body: JSON.stringify({ id, decision, note }) }
        );
    },

    // ─── Link Health ──────────────────────────────────────────────────────────

    getLinkHealth(opts?: {
        issueType?: string;
        entity?: string;
        resolved?: boolean;
        limit?: number;
        offset?: number;
    }) {
        const params = new URLSearchParams();
        if (opts?.issueType) params.set('issueType', opts.issueType);
        if (opts?.entity) params.set('entity', opts.entity);
        if (opts?.resolved) params.set('resolved', '1');
        if (opts?.limit) params.set('limit', String(opts.limit));
        if (opts?.offset) params.set('offset', String(opts.offset));
        const qs = params.toString();
        return client.request<LinkHealthResponse>(
            `/admin/seo-command-center/link-health${qs ? `?${qs}` : ''}`
        );
    },

    runLinkScan() {
        return client.request<LinkScanResult>('/admin/seo-command-center/link-health', {
            method: 'POST',
            body: JSON.stringify({}),
        });
    },

    resolveLinkIssue(issueId: number) {
        return client.request<{ resolved: boolean; issueId: number }>(
            '/admin/seo-command-center/link-health',
            {
                method: 'POST',
                body: JSON.stringify({ action: 'resolve', issueId }),
            }
        );
    },

    resolveAllLinkIssues() {
        return client.request<{ resolved: boolean }>(
            '/admin/seo-command-center/link-health',
            {
                method: 'POST',
                body: JSON.stringify({ action: 'resolve_all' }),
            }
        );
    },

    // ─── Weekly Digest ────────────────────────────────────────────────────────

    getWeeklyDigest() {
        return client.request<WeeklyDigestResponse>('/admin/seo-command-center/weekly-digest');
    },

    triggerWeeklyDigest() {
        return client.request<{ digest: DigestRow; scan: LinkScanResult }>(
            '/admin/seo-command-center/weekly-digest',
            { method: 'POST' }
        );
    },

    // ─── Search Console + GA4 Performance ────────────────────────────────────

    getSearchPerformance() {
        return client.request<SearchPerformanceResponse>(
            '/admin/seo-command-center/search-performance'
        );
    },

    // ─── Core Web Vitals (CrUX) ───────────────────────────────────────────────

    getCoreWebVitals() {
        return client.request<CoreWebVitalsResponse>(
            '/admin/seo-command-center/core-web-vitals'
        );
    },

    // ─── Mobile Usability (GSC) ───────────────────────────────────────────────

    getMobileUsability() {
        return client.request<MobileUsabilityResponse>(
            '/admin/seo-command-center/mobile-usability'
        );
    },

    // ─── Index Status (GSC URL Inspection) ────────────────────────────────────

    getIndexStatus(opts?: { refresh?: boolean; pageKey?: string }) {
        const params = new URLSearchParams();
        if (opts?.refresh) params.set('refresh', '1');
        if (opts?.pageKey) params.set('pageKey', opts.pageKey);
        const qs = params.toString();
        return client.request<IndexStatusResponse>(
            `/admin/seo-command-center/index-status${qs ? `?${qs}` : ''}`
        );
    },

    requestIndexing(pageKey: string, url: string) {
        return client.request<IndexingRequestResponse>(
            '/admin/seo-command-center/index-status',
            {
                method: 'POST',
                body: JSON.stringify({ pageKey, url }),
            }
        );
    },

    // ─── CWV Budget Report ────────────────────────────────────────────────────

    getCwvBudgets() {
        return client.request<CwvBudgetReport>(
            '/admin/seo-command-center/cwv-budgets'
        );
    },

    // ─── Mobile UX Config ─────────────────────────────────────────────────────

    getMobileUxConfig() {
        return client.request<MobileUxConfigResponse>(
            '/admin/seo-command-center/mobile-ux-config'
        );
    },

    saveMobileUxConfig(config: MobileUxConfig) {
        return client.request<MobileUxConfigResponse>(
            '/admin/seo-command-center/mobile-ux-config',
            { method: 'PUT', body: JSON.stringify({ config }) }
        );
    },

    // ─── Keyword Cannibalization ────────────────────────────────────────────

    getCannibalizationReport() {
        return client.request<CannibalizationReport>(
            '/admin/seo-command-center/keyword-cannibalization'
        );
    },

    // ─── Image Alts ─────────────────────────────────────────────────────────

    getImageAlts(missingOnly = false) {
        const q = missingOnly ? '?missing=1' : '';
        return client.request<ImageAltsResponse>(
            `/admin/seo-command-center/image-alts${q}`
        );
    },

    saveImageAlt(payload: AltSavePayload) {
        return client.request<{ saved: boolean }>(
            '/admin/seo-command-center/image-alts',
            { method: 'POST', body: JSON.stringify(payload) }
        );
    },

    suggestImageAlt(payload: AltSuggestPayload) {
        return client.request<AltSuggestResponse>(
            '/admin/seo-command-center/image-alts/suggest',
            { method: 'POST', body: JSON.stringify(payload) }
        );
    },

    // ─── Content Freshness ──────────────────────────────────────────────────

    getContentFreshness() {
        return client.request<ContentFreshnessResponse>(
            '/admin/seo-command-center/content-freshness'
        );
    },

    // ─── Readability ────────────────────────────────────────────────────────

    getReadabilityReport() {
        return client.request<ReadabilityResponse>(
            '/admin/seo-command-center/readability'
        );
    },

    // ─── Internal Link Suggestions ──────────────────────────────────────────

    getLinkSuggestions(payload: LinkSuggestPayload) {
        return client.request<LinkSuggestionsResponse>(
            '/admin/seo-command-center/link-suggestions',
            { method: 'POST', body: JSON.stringify(payload) }
        );
    },

    // ─── Content SEO Config ─────────────────────────────────────────────────

    getContentSeoConfig() {
        return client.request<ContentSeoConfigResponse>(
            '/admin/seo-command-center/content-seo-config'
        );
    },

    saveContentSeoConfig(config: ContentSeoConfig) {
        return client.request<ContentSeoConfigResponse>(
            '/admin/seo-command-center/content-seo-config',
            { method: 'PUT', body: JSON.stringify({ config }) }
        );
    },

    // ─── HTTP Status Audit ────────────────────────────────────────────────────

    getHttpStatusAudit() {
        return client.request<HttpStatusAuditResult>(
            '/admin/seo-command-center/http-status-audit'
        );
    },

    // ─── Redirect Audit ──────────────────────────────────────────────────────

    getRedirectAudit() {
        return client.request<RedirectAuditResult>(
            '/admin/seo-command-center/redirect-audit'
        );
    },

    // ─── Structured Data Validator ───────────────────────────────────────────

    getStructuredDataAudit() {
        return client.request<StructuredDataAuditResult>(
            '/admin/seo-command-center/structured-data'
        );
    },

    // ─── SSL/HSTS Audit ──────────────────────────────────────────────────────

    getSslAudit() {
        return client.request<SslAuditResult>(
            '/admin/seo-command-center/ssl-audit'
        );
    },

    // ─── PageSpeed Insights Live ─────────────────────────────────────────────

    getPageSpeedLive(url: string, strategy: 'mobile' | 'desktop' = 'mobile') {
        const params = new URLSearchParams({ url, strategy });
        return client.request<PsiPageResult>(
            `/admin/seo-command-center/pagespeed-live?${params}`
        );
    },

    // ─── SEO Quality Scoring (virtual local SEO assessments) ─────────────────

    listSeoQualityAssessments(opts?: {
        minScore?: number;
        maxScore?: number;
        tier?: string;
        reviewStatus?: string;
        limit?: number;
        offset?: number;
    }) {
        const params = new URLSearchParams();
        if (opts?.minScore !== undefined) params.set('minScore', String(opts.minScore));
        if (opts?.maxScore !== undefined) params.set('maxScore', String(opts.maxScore));
        if (opts?.tier) params.set('tier', opts.tier);
        if (opts?.reviewStatus) params.set('reviewStatus', opts.reviewStatus);
        if (opts?.limit !== undefined) params.set('limit', String(opts.limit));
        if (opts?.offset !== undefined) params.set('offset', String(opts.offset));
        const qs = params.toString();
        return client.request<ListAssessmentsResponse>(
            `/admin/seo-quality-scoring/assessments${qs ? `?${qs}` : ''}`
        );
    },

    triggerSeoQualityAssessment(payload: TriggerScoringRequest) {
        return client.request<TriggerScoringResponse>('/admin/seo-quality-scoring/assess', {
            method: 'POST',
            body: JSON.stringify(payload),
        });
    },
});
