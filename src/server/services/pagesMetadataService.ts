/**
 * Pages & Metadata Service
 *
 * CRUD operations for CMS pages with full multilingual support (pl, en, de).
 * Integrated with AI HF translation module for automatic content translation.
 *
 * @module server/services/pagesMetadataService
 * @version 3.0.0
 */

import { eq, and, desc, asc, inArray, sql as drizzleSql, isNull } from 'drizzle-orm';
import { db } from '@/db/drizzle';
import { cmsPages, pageContentTranslations, cmsPageRevisions, adminUsers } from '@/db/schema';
import { log } from '@/lib/logger';
import type { SupportedLocale } from '@/features/seo/types/seoCommandCenter';

// ============================================================================
// Types
// ============================================================================

export interface CmsPageInput {
    pageKey: string;
    pageType?: string;
    parentId?: number | null;
    orderIndex?: number;
    isPublished?: boolean;
    isVisibleInNav?: boolean;
    template?: string;
    featuredImage?: string | null;
    metaTitlePl?: string | null;
    metaTitleEn?: string | null;
    metaTitleDe?: string | null;
    metaDescriptionPl?: string | null;
    metaDescriptionEn?: string | null;
    metaDescriptionDe?: string | null;
    metaKeywordsPl?: string | null;
    metaKeywordsEn?: string | null;
    metaKeywordsDe?: string | null;
    canonicalUrlPl?: string | null;
    canonicalUrlEn?: string | null;
    canonicalUrlDe?: string | null;
    ogTitlePl?: string | null;
    ogTitleEn?: string | null;
    ogTitleDe?: string | null;
    ogDescriptionPl?: string | null;
    ogDescriptionEn?: string | null;
    ogDescriptionDe?: string | null;
    ogImageUrl?: string | null;
    twitterCardPl?: string | null;
    twitterCardEn?: string | null;
    twitterCardDe?: string | null;
    breadcrumbsEnabled?: boolean;
    speakableEnabled?: boolean;
    metaRobots?: string;
    noindex?: boolean;
}

export interface PageContentTranslationInput {
    pageId: number;
    locale: SupportedLocale;
    pageTitle?: string | null;
    pageSubtitle?: string | null;
    heroTitle?: string | null;
    heroSubtitle?: string | null;
    heroCtaText?: string | null;
    heroCtaUrl?: string | null;
    bodyContent?: string | null;
    sidebarContent?: string | null;
    footerContent?: string | null;
    sections?: unknown[] | null;
    faqItems?: unknown[] | null;
    ctaTitle?: string | null;
    ctaDescription?: string | null;
    ctaButtonText?: string | null;
    ctaButtonUrl?: string | null;
}

export interface PageWithTranslations {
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
    twitterCardPl: string | null;
    twitterCardEn: string | null;
    twitterCardDe: string | null;
    breadcrumbsEnabled: boolean;
    speakableEnabled: boolean;
    metaRobots: string;
    noindex: boolean;
    seoScorePl: number | null;
    seoScoreEn: number | null;
    seoScoreDe: number | null;
    aiTranslatedPl: boolean;
    aiTranslatedEn: boolean;
    aiTranslatedDe: boolean;
    aiTranslationProvider: string | null;
    lastAiTranslatedAt: Date | null;
    createdAt: Date;
    updatedAt: Date;
    publishedAt: Date | null;
    translations: Record<SupportedLocale, PageContentTranslation | null>;
}

export interface PageContentTranslation {
    id: number;
    pageId: number;
    locale: SupportedLocale;
    pageTitle: string | null;
    pageSubtitle: string | null;
    heroTitle: string | null;
    heroSubtitle: string | null;
    bodyContent: string | null;
    sidebarContent: string | null;
    footerContent: string | null;
    sections: unknown[];
    faqItems: unknown[];
    autoTranslated: boolean;
    humanVerified: boolean;
    translationProvider: string | null;
    translatedAt: Date | null;
    verifiedAt: Date | null;
    linguisticScore: number | null;
    culturalScore: number | null;
    seoScore: number | null;
    createdAt: Date;
    updatedAt: Date;
}

export interface TranslationBatchItem {
    field: string;
    sourceValue: string;
    targetValue: string;
    locale: SupportedLocale;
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
// CRUD Operations - CMS Pages
// ============================================================================

/**
 * Create a new CMS page with empty translations
 */
export async function createCmsPage(
    input: CmsPageInput,
    userId: number
): Promise<PageWithTranslations> {
    const now = new Date();

    const insertResult = await db
        .insert(cmsPages)
        .values({
            pageKey: input.pageKey,
            pageType: input.pageType ?? 'content',
            parentId: input.parentId ?? null,
            orderIndex: input.orderIndex ?? 0,
            isPublished: input.isPublished ? 1 : 0,
            isVisibleInNav: input.isVisibleInNav !== false ? 1 : 0,
            template: input.template ?? 'default',
            featuredImage: input.featuredImage ?? null,
            metaTitlePl: input.metaTitlePl ?? null,
            metaTitleEn: input.metaTitleEn ?? null,
            metaTitleDe: input.metaTitleDe ?? null,
            metaDescriptionPl: input.metaDescriptionPl ?? null,
            metaDescriptionEn: input.metaDescriptionEn ?? null,
            metaDescriptionDe: input.metaDescriptionDe ?? null,
            metaKeywordsPl: input.metaKeywordsPl ?? null,
            metaKeywordsEn: input.metaKeywordsEn ?? null,
            metaKeywordsDe: input.metaKeywordsDe ?? null,
            canonicalUrlPl: input.canonicalUrlPl ?? null,
            canonicalUrlEn: input.canonicalUrlEn ?? null,
            canonicalUrlDe: input.canonicalUrlDe ?? null,
            ogTitlePl: input.ogTitlePl ?? null,
            ogTitleEn: input.ogTitleEn ?? null,
            ogTitleDe: input.ogTitleDe ?? null,
            ogDescriptionPl: input.ogDescriptionPl ?? null,
            ogDescriptionEn: input.ogDescriptionEn ?? null,
            ogDescriptionDe: input.ogDescriptionDe ?? null,
            ogImageUrl: input.ogImageUrl ?? null,
            twitterCardPl: input.twitterCardPl ?? null,
            twitterCardEn: input.twitterCardEn ?? null,
            twitterCardDe: input.twitterCardDe ?? null,
            breadcrumbsEnabled: input.breadcrumbsEnabled !== false ? 1 : 0,
            speakableEnabled: input.speakableEnabled ? 1 : 0,
            metaRobots: input.metaRobots ?? 'index, follow',
            noindex: input.noindex ? 1 : 0,
            createdBy: userId,
            updatedBy: userId,
            createdAt: now,
            updatedAt: now,
            publishedAt: input.isPublished ? now : null,
        })
        .returning();

    const page = Array.isArray(insertResult) ? insertResult[0] : (insertResult as unknown as { id: number }[])[0];
    if (!page) {
        throw new Error('Failed to create page - no result returned');
    }

    // Create empty translation entries for all locales
    const locales: SupportedLocale[] = ['pl', 'en', 'de'];
    await Promise.all(
        locales.map((locale) =>
            db.insert(pageContentTranslations).values({
                pageId: page.id,
                locale,
                autoTranslated: 0,
                humanVerified: 0,
                sections: [],
                faqItems: [],
                createdAt: now,
                updatedAt: now,
            })
        )
    );

    log.info('Created CMS page', { pageId: page.id, pageKey: input.pageKey, userId });

    return getCmsPageById(page.id);
}

/**
 * Get a single CMS page by ID with all translations
 */
export async function getCmsPageById(id: number): Promise<PageWithTranslations> {
    const page = await db.query.cmsPages.findFirst({
        where: eq(cmsPages.id, id),
    });

    if (!page) {
        throw new Error(`CMS page not found: ${id}`);
    }

    const translations = await db
        .select()
        .from(pageContentTranslations)
        .where(eq(pageContentTranslations.pageId, id));

    return formatPageWithTranslations(page, translations);
}

/**
 * Get a single CMS page by pageKey with all translations
 */
export async function getCmsPageByKey(pageKey: string): Promise<PageWithTranslations | null> {
    const page = await db.query.cmsPages.findFirst({
        where: eq(cmsPages.pageKey, pageKey),
    });

    if (!page) {
        return null;
    }

    const translations = await db
        .select()
        .from(pageContentTranslations)
        .where(eq(pageContentTranslations.pageId, page.id));

    return formatPageWithTranslations(page, translations);
}

/**
 * List all CMS pages with optional filtering
 */
export async function listCmsPages(options?: {
    pageType?: string;
    isPublished?: boolean;
    parentId?: number | null;
    locale?: SupportedLocale;
    limit?: number;
    offset?: number;
}): Promise<PageWithTranslations[]> {
    const filters = [];
    if (options?.pageType) {
        filters.push(eq(cmsPages.pageType, options.pageType));
    }
    if (options?.isPublished !== undefined) {
        filters.push(eq(cmsPages.isPublished, options.isPublished ? 1 : 0));
    }
    if (options?.parentId !== undefined) {
        filters.push(
            options.parentId === null
                ? isNull(cmsPages.parentId)
                : eq(cmsPages.parentId, options.parentId)
        );
    }

    const pages = await db
        .select()
        .from(cmsPages)
        .where(filters.length > 0 ? and(...filters) : undefined)
        .orderBy(asc(cmsPages.orderIndex), desc(cmsPages.createdAt))
        .limit(options?.limit ?? 100)
        .offset(options?.offset ?? 0);

    // Fetch translations for all pages
    const pageIds = pages.map((p) => p.id);
    const translations = pageIds.length
        ? await db
              .select()
              .from(pageContentTranslations)
              .where(inArray(pageContentTranslations.pageId, pageIds))
        : [];

    return pages.map((page) =>
        formatPageWithTranslations(
            page,
            translations.filter((t) => t.pageId === page.id)
        )
    );
}

/**
 * Update a CMS page
 */
export async function updateCmsPage(
    id: number,
    input: Partial<CmsPageInput>,
    userId: number
): Promise<PageWithTranslations> {
    const existing = await getCmsPageById(id);

    // Create revision snapshot before update
    await createPageRevision(id, existing, userId);

    const now = new Date();

    const updateData: Record<string, unknown> = {
        updatedAt: now,
        updatedBy: userId,
    };

    // Map input fields to database columns
    const fieldMapping: Record<string, keyof CmsPageInput> = {
        page_key: 'pageKey',
        page_type: 'pageType',
        parent_id: 'parentId',
        order_index: 'orderIndex',
        is_published: 'isPublished',
        is_visible_in_nav: 'isVisibleInNav',
        template: 'template',
        featured_image: 'featuredImage',
        meta_title_pl: 'metaTitlePl',
        meta_title_en: 'metaTitleEn',
        meta_title_de: 'metaTitleDe',
        meta_description_pl: 'metaDescriptionPl',
        meta_description_en: 'metaDescriptionEn',
        meta_description_de: 'metaDescriptionDe',
        meta_keywords_pl: 'metaKeywordsPl',
        meta_keywords_en: 'metaKeywordsEn',
        meta_keywords_de: 'metaKeywordsDe',
        canonical_url_pl: 'canonicalUrlPl',
        canonical_url_en: 'canonicalUrlEn',
        canonical_url_de: 'canonicalUrlDe',
        og_title_pl: 'ogTitlePl',
        og_title_en: 'ogTitleEn',
        og_title_de: 'ogTitleDe',
        og_description_pl: 'ogDescriptionPl',
        og_description_en: 'ogDescriptionEn',
        og_description_de: 'ogDescriptionDe',
        og_image_url: 'ogImageUrl',
        twitter_card_pl: 'twitterCardPl',
        twitter_card_en: 'twitterCardEn',
        twitter_card_de: 'twitterCardDe',
        breadcrumbs_enabled: 'breadcrumbsEnabled',
        speakable_enabled: 'speakableEnabled',
        meta_robots: 'metaRobots',
        noindex: 'noindex',
    };

    for (const [dbField, inputField] of Object.entries(fieldMapping)) {
        if (input[inputField] !== undefined) {
            const value = input[inputField];
            updateData[dbField] = typeof value === 'boolean' ? (value ? 1 : 0) : value;
        }
    }

    // Handle publish status change
    if (input.isPublished !== undefined && input.isPublished && !existing.isPublished) {
        updateData.published_at = now;
    }

    await db.update(cmsPages).set(updateData).where(eq(cmsPages.id, id));

    log.info('Updated CMS page', { pageId: id, userId });

    return getCmsPageById(id);
}

/**
 * Delete a CMS page and all related data
 */
export async function deleteCmsPage(id: number, userId: number): Promise<void> {
    await db.delete(cmsPages).where(eq(cmsPages.id, id));

    log.info('Deleted CMS page', { pageId: id, userId });
}

// ============================================================================
// Content Translation Operations
// ============================================================================

/**
 * Update page content for a specific locale
 */
export async function updatePageContent(
    pageId: number,
    locale: SupportedLocale,
    input: Omit<PageContentTranslationInput, 'pageId' | 'locale'>,
    userId: number
): Promise<PageContentTranslation> {
    const now = new Date();

    const existing = await db
        .select()
        .from(pageContentTranslations)
        .where(and(eq(pageContentTranslations.pageId, pageId), eq(pageContentTranslations.locale, locale)))
        .limit(1);

    const data = {
        pageTitle: input.pageTitle ?? null,
        pageSubtitle: input.pageSubtitle ?? null,
        heroTitle: input.heroTitle ?? null,
        heroSubtitle: input.heroSubtitle ?? null,
        heroCtaText: input.heroCtaText ?? null,
        heroCtaUrl: input.heroCtaUrl ?? null,
        bodyContent: input.bodyContent ?? null,
        sidebarContent: input.sidebarContent ?? null,
        footerContent: input.footerContent ?? null,
        sections: input.sections ?? [],
        faqItems: input.faqItems ?? [],
        ctaTitle: input.ctaTitle ?? null,
        ctaDescription: input.ctaDescription ?? null,
        ctaButtonText: input.ctaButtonText ?? null,
        ctaButtonUrl: input.ctaButtonUrl ?? null,
        updatedAt: now,
    };

    if (existing[0]) {
        await db
            .update(pageContentTranslations)
            .set(data)
            .where(and(eq(pageContentTranslations.pageId, pageId), eq(pageContentTranslations.locale, locale)));
    } else {
        await db.insert(pageContentTranslations).values({
            pageId,
            locale,
            ...data,
            autoTranslated: 0,
            humanVerified: 0,
            createdAt: now,
        });
    }

    log.info('Updated page content', { pageId, locale, userId });

    const result = await db
        .select()
        .from(pageContentTranslations)
        .where(and(eq(pageContentTranslations.pageId, pageId), eq(pageContentTranslations.locale, locale)))
        .limit(1);

    return formatContentTranslation(result[0]);
}

/**
 * Apply AI translation results to page content
 */
export async function applyAiTranslation(
    pageId: number,
    locale: SupportedLocale,
    translations: Record<string, string>,
    provider: string,
    confidence: number,
    linguisticScore: number,
    culturalScore: number,
    sourceLocale: SupportedLocale
): Promise<PageContentTranslation> {
    const now = new Date();

    const existing = await db
        .select()
        .from(pageContentTranslations)
        .where(and(eq(pageContentTranslations.pageId, pageId), eq(pageContentTranslations.locale, locale)))
        .limit(1);

    const translationData: Record<string, unknown> = {
        autoTranslated: 1,
        humanVerified: 0,
        translationProvider: provider,
        translationConfidence: confidence,
        sourceLocale,
        translatedAt: now,
        linguisticScore,
        culturalScore,
        updatedAt: now,
    };

    // Map translated fields
    const fieldMap: Record<string, string> = {
        pageTitle: 'page_title',
        pageSubtitle: 'page_subtitle',
        heroTitle: 'hero_title',
        heroSubtitle: 'hero_subtitle',
        heroCtaText: 'hero_cta_text',
        heroCtaUrl: 'hero_cta_url',
        bodyContent: 'body_content',
        sidebarContent: 'sidebar_content',
        footerContent: 'footer_content',
        ctaTitle: 'cta_title',
        ctaDescription: 'cta_description',
        ctaButtonText: 'cta_button_text',
        ctaButtonUrl: 'cta_button_url',
    };

    for (const [field, value] of Object.entries(translations)) {
        const dbField = fieldMap[field];
        if (dbField) {
            translationData[dbField] = value;
        }
    }

    if (existing[0]) {
        await db
            .update(pageContentTranslations)
            .set(translationData)
            .where(and(eq(pageContentTranslations.pageId, pageId), eq(pageContentTranslations.locale, locale)));
    } else {
        await db.insert(pageContentTranslations).values({
            pageId,
            locale,
            ...translationData,
            sections: [],
            faqItems: [],
            createdAt: now,
        });
    }

    // Update AI translation flags on the main page
    const aiFlagField = locale === 'pl' ? 'aiTranslatedPl' : locale === 'en' ? 'aiTranslatedEn' : 'aiTranslatedDe';
    await db
        .update(cmsPages)
        .set({
            [aiFlagField]: 1,
            aiTranslationProvider: provider,
            lastAiTranslatedAt: now,
            updatedAt: now,
        })
        .where(eq(cmsPages.id, pageId));

    log.info('Applied AI translation', { pageId, locale, provider, confidence });

    const result = await db
        .select()
        .from(pageContentTranslations)
        .where(and(eq(pageContentTranslations.pageId, pageId), eq(pageContentTranslations.locale, locale)))
        .limit(1);

    return formatContentTranslation(result[0]);
}

/**
 * Mark translations as human verified
 */
export async function verifyTranslations(
    pageId: number,
    locale: SupportedLocale,
    userId: number
): Promise<void> {
    const now = new Date();

    await db
        .update(pageContentTranslations)
        .set({
            humanVerified: 1,
            verifiedAt: now,
            verifiedBy: userId,
            updatedAt: now,
        })
        .where(and(eq(pageContentTranslations.pageId, pageId), eq(pageContentTranslations.locale, locale)));

    log.info('Verified translations', { pageId, locale, userId });
}

// ============================================================================
// Revision History
// ============================================================================

async function createPageRevision(
    pageId: number,
    pageData: PageWithTranslations,
    userId: number
): Promise<void> {
    // Get next revision number
    const lastRevision = await db
        .select({ maxRev: drizzleSql`MAX(${cmsPageRevisions.revisionNumber})` })
        .from(cmsPageRevisions)
        .where(eq(cmsPageRevisions.pageId, pageId));

    const nextRevision = (lastRevision[0]?.maxRev as number) + 1 || 1;

    await db.insert(cmsPageRevisions).values({
        pageId,
        revisionNumber: nextRevision,
        snapshot: pageData as unknown as Record<string, unknown>,
        changeSummary: 'Page update',
        createdBy: userId,
        createdAt: new Date(),
    });
}

/**
 * Get revision history for a page
 */
export async function getPageRevisions(pageId: number): Promise<
    {
        id: number;
        revisionNumber: number;
        changeSummary: string | null;
        createdAt: Date;
        createdBy: number | null;
    }[]
> {
    const revisions = await db
        .select({
            id: cmsPageRevisions.id,
            revisionNumber: cmsPageRevisions.revisionNumber,
            changeSummary: cmsPageRevisions.changeSummary,
            createdAt: cmsPageRevisions.createdAt,
            createdBy: cmsPageRevisions.createdBy,
        })
        .from(cmsPageRevisions)
        .where(eq(cmsPageRevisions.pageId, pageId))
        .orderBy(desc(cmsPageRevisions.revisionNumber));

    return revisions;
}

// ============================================================================
// Formatting Helpers
// ============================================================================

function formatPageWithTranslations(
    page: typeof cmsPages.$inferSelect,
    translations: (typeof pageContentTranslations.$inferSelect)[]
): PageWithTranslations {
    const translationMap: Record<SupportedLocale, PageContentTranslation | null> = {
        pl: null,
        en: null,
        de: null,
    };

    for (const t of translations) {
        if (t.locale === 'pl' || t.locale === 'en' || t.locale === 'de') {
            translationMap[t.locale] = formatContentTranslation(t);
        }
    }

    return {
        id: page.id,
        pageKey: page.pageKey,
        pageType: page.pageType,
        parentId: page.parentId,
        orderIndex: page.orderIndex,
        isPublished: page.isPublished === 1,
        isVisibleInNav: page.isVisibleInNav === 1,
        template: page.template ?? 'default',
        featuredImage: page.featuredImage,
        metaTitlePl: page.metaTitlePl,
        metaTitleEn: page.metaTitleEn,
        metaTitleDe: page.metaTitleDe,
        metaDescriptionPl: page.metaDescriptionPl,
        metaDescriptionEn: page.metaDescriptionEn,
        metaDescriptionDe: page.metaDescriptionDe,
        metaKeywordsPl: page.metaKeywordsPl,
        metaKeywordsEn: page.metaKeywordsEn,
        metaKeywordsDe: page.metaKeywordsDe,
        canonicalUrlPl: page.canonicalUrlPl,
        canonicalUrlEn: page.canonicalUrlEn,
        canonicalUrlDe: page.canonicalUrlDe,
        ogTitlePl: page.ogTitlePl,
        ogTitleEn: page.ogTitleEn,
        ogTitleDe: page.ogTitleDe,
        ogDescriptionPl: page.ogDescriptionPl,
        ogDescriptionEn: page.ogDescriptionEn,
        ogDescriptionDe: page.ogDescriptionDe,
        ogImageUrl: page.ogImageUrl,
        twitterCardPl: page.twitterCardPl,
        twitterCardEn: page.twitterCardEn,
        twitterCardDe: page.twitterCardDe,
        breadcrumbsEnabled: page.breadcrumbsEnabled === 1,
        speakableEnabled: page.speakableEnabled === 1,
        metaRobots: page.metaRobots ?? 'index, follow',
        noindex: page.noindex === 1,
        seoScorePl: page.seoScorePl,
        seoScoreEn: page.seoScoreEn,
        seoScoreDe: page.seoScoreDe,
        aiTranslatedPl: page.aiTranslatedPl === 1,
        aiTranslatedEn: page.aiTranslatedEn === 1,
        aiTranslatedDe: page.aiTranslatedDe === 1,
        aiTranslationProvider: page.aiTranslationProvider,
        lastAiTranslatedAt: page.lastAiTranslatedAt,
        createdAt: page.createdAt,
        updatedAt: page.updatedAt,
        publishedAt: page.publishedAt,
        translations: translationMap,
    };
}

function formatContentTranslation(
    t: typeof pageContentTranslations.$inferSelect
): PageContentTranslation {
    return {
        id: t.id,
        pageId: t.pageId,
        locale: t.locale as SupportedLocale,
        pageTitle: t.pageTitle,
        pageSubtitle: t.pageSubtitle,
        heroTitle: t.heroTitle,
        heroSubtitle: t.heroSubtitle,
        bodyContent: t.bodyContent,
        sidebarContent: t.sidebarContent,
        footerContent: t.footerContent,
        sections: (t.sections as unknown[]) ?? [],
        faqItems: (t.faqItems as unknown[]) ?? [],
        autoTranslated: t.autoTranslated === 1,
        humanVerified: t.humanVerified === 1,
        translationProvider: t.translationProvider,
        translatedAt: t.translatedAt,
        verifiedAt: t.verifiedAt,
        linguisticScore: t.translationConfidence ? Number(t.translationConfidence) : null,
        culturalScore: t.culturalScore ? Number(t.culturalScore) : null,
        seoScore: t.seoScore,
        createdAt: t.createdAt,
        updatedAt: t.updatedAt,
    };
}

// ============================================================================
// SEO Scoring
// ============================================================================

/**
 * Calculate SEO score for a page in a specific locale
 */
export function calculatePageSeoScore(
    page: PageWithTranslations,
    locale: SupportedLocale
): number {
    let score = 0;
    const maxScore = 100;

    // Meta title (20 points)
    const metaTitle =
        locale === 'pl' ? page.metaTitlePl : locale === 'en' ? page.metaTitleEn : page.metaTitleDe;
    if (metaTitle) {
        score += Math.min(20, (metaTitle.length / 60) * 20);
    }

    // Meta description (20 points)
    const metaDesc =
        locale === 'pl'
            ? page.metaDescriptionPl
            : locale === 'en'
              ? page.metaDescriptionEn
              : page.metaDescriptionDe;
    if (metaDesc) {
        score += Math.min(20, (metaDesc.length / 160) * 20);
    }

    // Content translation (30 points)
    const translation = page.translations[locale];
    if (translation) {
        if (translation.pageTitle) score += 10;
        if (translation.bodyContent && translation.bodyContent.length > 100) score += 20;
    }

    // OG metadata (20 points)
    const ogTitle =
        locale === 'pl' ? page.ogTitlePl : locale === 'en' ? page.ogTitleEn : page.ogTitleDe;
    const ogDesc =
        locale === 'pl' ? page.ogDescriptionPl : locale === 'en' ? page.ogDescriptionEn : page.ogDescriptionDe;
    if (ogTitle) score += 10;
    if (ogDesc) score += 10;

    // Featured image (10 points)
    if (page.featuredImage) score += 10;

    return Math.round(Math.min(maxScore, score));
}
