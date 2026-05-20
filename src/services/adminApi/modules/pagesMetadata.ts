/**
 * Pages & Metadata API Module
 *
 * Client-side API methods for CMS pages with multilingual content.
 * Integrated with AI HF translation.
 *
 * @module services/adminApi/modules/pagesMetadata
 * @version 3.0.0
 */

import type { AdminApiRequestClient } from '../core/types';
import type { ApiResponse } from '../types';
import type { SupportedLocale } from '@/features/seo/types/seoCommandCenter';

// ============================================================================
// Types
// ============================================================================

export interface CmsPage {
    id: number;
    pageKey: string;
    pageType: string;
    parentId: number | null;
    orderIndex: number;
    isPublished: boolean;
    isVisibleInNav: boolean;
    template: string;
    featuredImage: string | null;
    metaTitlePl: string | null;
    metaTitleEn: string | null;
    metaTitleDe: string | null;
    metaDescriptionPl: string | null;
    metaDescriptionEn: string | null;
    metaDescriptionDe: string | null;
    metaKeywordsPl: string | null;
    metaKeywordsEn: string | null;
    metaKeywordsDe: string | null;
    canonicalUrlPl: string | null;
    canonicalUrlEn: string | null;
    canonicalUrlDe: string | null;
    ogTitlePl: string | null;
    ogTitleEn: string | null;
    ogTitleDe: string | null;
    ogDescriptionPl: string | null;
    ogDescriptionEn: string | null;
    ogDescriptionDe: string | null;
    ogImageUrl: string | null;
    breadcrumbsEnabled: boolean;
    speakableEnabled: boolean;
    metaRobots: string;
    noindex: boolean;
    aiTranslatedPl: boolean;
    aiTranslatedEn: boolean;
    aiTranslatedDe: boolean;
    seoScorePl: number | null;
    seoScoreEn: number | null;
    seoScoreDe: number | null;
    createdAt: string;
    updatedAt: string;
    translations: Record<SupportedLocale, PageTranslation | null>;
}

export interface PageTranslation {
    id: number;
    pageId: number;
    locale: SupportedLocale;
    pageTitle: string | null;
    pageSubtitle: string | null;
    heroTitle: string | null;
    heroSubtitle: string | null;
    heroCtaText: string | null;
    heroCtaUrl: string | null;
    bodyContent: string | null;
    sidebarContent: string | null;
    footerContent: string | null;
    sections: unknown[];
    faqItems: unknown[];
    ctaTitle: string | null;
    ctaDescription: string | null;
    ctaButtonText: string | null;
    ctaButtonUrl: string | null;
    autoTranslated: boolean;
    humanVerified: boolean;
    translationProvider: string | null;
    translatedAt: string | null;
    linguisticScore: number | null;
    culturalScore: number | null;
    seoScore: number | null;
}

export interface CreatePageInput {
    pageKey: string;
    pageType?: string;
    parentId?: number;
    isPublished?: boolean;
    isVisibleInNav?: boolean;
    template?: string;
    featuredImage?: string;
}

export interface UpdatePageInput {
    metaTitlePl?: string | null;
    metaTitleEn?: string | null;
    metaTitleDe?: string | null;
    metaDescriptionPl?: string | null;
    metaDescriptionEn?: string | null;
    metaDescriptionDe?: string | null;
    metaKeywordsPl?: string | null;
    metaKeywordsEn?: string | null;
    metaKeywordsDe?: string | null;
    ogTitlePl?: string | null;
    ogTitleEn?: string | null;
    ogTitleDe?: string | null;
    ogDescriptionPl?: string | null;
    ogDescriptionEn?: string | null;
    ogDescriptionDe?: string | null;
    ogImageUrl?: string | null;
    featuredImage?: string | null;
    isPublished?: boolean;
    breadcrumbsEnabled?: boolean;
    noindex?: boolean;
}

export interface UpdateContentInput {
    pageTitle?: string | null;
    pageSubtitle?: string | null;
    heroTitle?: string | null;
    heroSubtitle?: string | null;
    heroCtaText?: string | null;
    heroCtaUrl?: string | null;
    bodyContent?: string | null;
    sidebarContent?: string | null;
    footerContent?: string | null;
    ctaTitle?: string | null;
    ctaDescription?: string | null;
    ctaButtonText?: string | null;
    ctaButtonUrl?: string | null;
}

export interface AiTranslationResult {
    success: boolean;
    locale: SupportedLocale;
    translatedFields: Record<string, string>;
    confidence: number;
    linguisticScore: number;
    culturalScore: number;
    provider: string;
}

// ============================================================================
// Module Factory
// ============================================================================

export function createPagesMetadataModule(
    client: Pick<AdminApiRequestClient, 'request'>
) {
    const BASE_PATH = '/api/admin/seo-command-center-v3/pages-metadata';

    return {
        // -------------------------------------------------------------------------
        // Page CRUD
        // -------------------------------------------------------------------------

        /**
         * Get list of all CMS pages
         */
        async getPages(options?: {
            pageType?: string;
            isPublished?: boolean;
            parentId?: number | null;
            limit?: number;
            offset?: number;
        }): Promise<ApiResponse<{ pages: CmsPage[]; total: number }>> {
            const params = new URLSearchParams();
            if (options?.pageType) params.set('pageType', options.pageType);
            if (options?.isPublished !== undefined) params.set('isPublished', String(options.isPublished));
            if (options?.parentId !== undefined) params.set('parentId', options.parentId === null ? 'null' : String(options.parentId));
            if (options?.limit) params.set('limit', String(options.limit));
            if (options?.offset) params.set('offset', String(options.offset));

            const query = params.toString();
            return client.request(`${BASE_PATH}${query ? `?${query}` : ''}`);
        },

        /**
         * Get a single CMS page by ID
         */
        async getPage(id: number): Promise<ApiResponse<{ page: CmsPage }>> {
            return client.request(`${BASE_PATH}?id=${id}`);
        },

        /**
         * Get a single CMS page by key
         */
        async getPageByKey(pageKey: string): Promise<ApiResponse<{ page: CmsPage }>> {
            return client.request(`${BASE_PATH}?pageKey=${encodeURIComponent(pageKey)}`);
        },

        /**
         * Create a new CMS page
         */
        async createPage(input: CreatePageInput): Promise<ApiResponse<{ page: CmsPage }>> {
            return client.request(BASE_PATH, {
                method: 'POST',
                body: JSON.stringify({ action: 'create', data: input }),
            });
        },

        /**
         * Update page metadata
         */
        async updatePage(id: number, input: UpdatePageInput): Promise<ApiResponse<{ page: CmsPage }>> {
            return client.request(BASE_PATH, {
                method: 'PUT',
                body: JSON.stringify({ id, data: input }),
            });
        },

        /**
         * Delete a CMS page
         */
        async deletePage(id: number): Promise<ApiResponse<{ deleted: boolean }>> {
            return client.request(`${BASE_PATH}?id=${id}`, { method: 'DELETE' });
        },

        // -------------------------------------------------------------------------
        // Content Management
        // -------------------------------------------------------------------------

        /**
         * Update page content for a specific locale
         */
        async updateContent(
            pageId: number,
            locale: SupportedLocale,
            content: UpdateContentInput
        ): Promise<ApiResponse<{ translation: PageTranslation }>> {
            return client.request(BASE_PATH, {
                method: 'POST',
                body: JSON.stringify({ action: 'updateContent', pageId, locale, content }),
            });
        },

        // -------------------------------------------------------------------------
        // AI Translation
        // -------------------------------------------------------------------------

        /**
         * Auto-translate content using AI
         */
        async autoTranslate(
            pageId: number,
            sourceLocale: SupportedLocale,
            targetLocale: SupportedLocale,
            fields: Record<string, string>,
            options?: { signal?: AbortSignal }
        ): Promise<ApiResponse<AiTranslationResult>> {
            // Use the existing auto-translate endpoint
            return client.request('/api/translations/auto-translate', {
                method: 'POST',
                body: JSON.stringify({
                    entityType: 'cms_pages',
                    entityId: pageId,
                    sourceLang: sourceLocale,
                    targetLangs: [targetLocale],
                    fields,
                }),
                signal: options?.signal,
            });
        },

        /**
         * Apply AI translation results to a page
         */
        async applyAiTranslation(
            pageId: number,
            locale: SupportedLocale,
            input: {
                translations: Record<string, string>;
                provider: string;
                confidence: number;
                linguisticScore: number;
                culturalScore: number;
                sourceLocale: SupportedLocale;
            }
        ): Promise<ApiResponse<{ translation: PageTranslation }>> {
            return client.request(BASE_PATH, {
                method: 'POST',
                body: JSON.stringify({
                    action: 'applyAiTranslation',
                    pageId,
                    locale,
                    translations: input.translations,
                    provider: input.provider,
                    confidence: input.confidence,
                    linguisticScore: input.linguisticScore,
                    culturalScore: input.culturalScore,
                    sourceLocale: input.sourceLocale,
                }),
            });
        },

        /**
         * Verify AI translations as human-reviewed
         */
        async verifyTranslations(
            pageId: number,
            locale: SupportedLocale
        ): Promise<ApiResponse<{ verified: boolean }>> {
            return client.request(BASE_PATH, {
                method: 'POST',
                body: JSON.stringify({ action: 'verifyTranslations', pageId, locale }),
            });
        },

        // -------------------------------------------------------------------------
        // Revision History
        // -------------------------------------------------------------------------

        /**
         * Get revision history for a page
         */
        async getRevisions(pageId: number): Promise<
            ApiResponse<{
                revisions: {
                    id: number;
                    revisionNumber: number;
                    changeSummary: string | null;
                    createdAt: string;
                    createdBy: number | null;
                }[];
            }>
        > {
            return client.request(BASE_PATH, {
                method: 'POST',
                body: JSON.stringify({ action: 'getRevisions', pageId }),
            });
        },
    };
}

export type PagesMetadataModule = ReturnType<typeof createPagesMetadataModule>;
