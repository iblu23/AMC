/**
 * Pages & Metadata API - SEO Command Center v3
 *
 * Full CRUD for CMS pages with multilingual content and AI translation support.
 * Integrated with Hugging Face translation module.
 *
 * @route GET    /api/admin/seo-command-center-v3/pages-metadata
 * @route POST   /api/admin/seo-command-center-v3/pages-metadata
 * @route PUT    /api/admin/seo-command-center-v3/pages-metadata/[id]
 * @route DELETE /api/admin/seo-command-center-v3/pages-metadata/[id]
 */

import { NextRequest } from 'next/server';
import { requireAdminRole } from '@/app/api/_lib/adminAuth';
import { success, error } from '@/db/drizzle';
import { log } from '@/lib/logger';
import { withErrorHandling } from '@/lib/withErrorHandling';
import { revalidateTag } from 'next/cache';
import {
    createCmsPage,
    getCmsPageById,
    getCmsPageByKey,
    listCmsPages,
    updateCmsPage,
    deleteCmsPage,
    updatePageContent,
    applyAiTranslation,
    verifyTranslations,
    getPageRevisions,
    calculatePageSeoScore,
    type CmsPageInput,
    type PageContentTranslationInput,
} from '@/server/services/pagesMetadataService';
import type { SupportedLocale } from '@/features/seo/types/seoCommandCenter';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const ROUTE = '/api/admin/seo-command-center-v3/pages-metadata';
const CACHE_TAG = 'pages-metadata';

// ============================================================================
// GET - List pages or get single page
// ============================================================================

async function GETHandler(request: NextRequest) {
    const auth = await requireAdminRole(request);
    if (!auth.allowed) return auth.response;

    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    const pageKey = searchParams.get('pageKey');
    const pageType = searchParams.get('pageType') || undefined;
    const isPublished = searchParams.get('isPublished');
    const parentId = searchParams.get('parentId');
    const limit = searchParams.get('limit') ? parseInt(searchParams.get('limit')!, 10) : undefined;
    const offset = searchParams.get('offset') ? parseInt(searchParams.get('offset')!, 10) : undefined;

    try {
        // Get single page by ID
        if (id) {
            const page = await getCmsPageById(parseInt(id, 10));
            return success({ page });
        }

        // Get single page by key
        if (pageKey) {
            const page = await getCmsPageByKey(pageKey);
            if (!page) {
                return error('Page not found', 404);
            }
            return success({ page });
        }

        // List pages with filters
        const pages = await listCmsPages({
            pageType,
            isPublished: isPublished !== undefined ? isPublished === 'true' : undefined,
            parentId: parentId ? (parentId === 'null' ? null : parseInt(parentId, 10)) : undefined,
            limit,
            offset,
        });

        return success({
            pages,
            total: pages.length,
            filters: { pageType, isPublished, parentId },
        });
    } catch (e) {
        log.error('Failed to fetch pages metadata', { route: ROUTE, error: e });
        return error('Failed to fetch pages', 500);
    }
}

// ============================================================================
// POST - Create page or update content/translate
// ============================================================================

async function POSTHandler(request: NextRequest) {
    const auth = await requireAdminRole(request);
    if (!auth.allowed) return auth.response;

    try {
        const body = await request.json();
        const action = body.action || 'create';

        // Create new page
        if (action === 'create') {
            const input = body.data as CmsPageInput;

            if (!input.pageKey) {
                return error('pageKey is required', 400);
            }

            // Validate pageKey format
            if (!/^[a-z0-9-]+$/.test(input.pageKey)) {
                return error('pageKey must contain only lowercase letters, numbers, and hyphens', 400);
            }

            // Check for duplicate page key
            const existing = await getCmsPageByKey(input.pageKey);
            if (existing) {
                return error(`Page with key "${input.pageKey}" already exists`, 409);
            }

            const page = await createCmsPage(input, auth.user.id);

            // Calculate initial SEO scores
            for (const locale of ['pl', 'en', 'de'] as SupportedLocale[]) {
                const score = calculatePageSeoScore(page, locale);
                // SEO scores are stored in the database
            }

            revalidateTag(CACHE_TAG, { expire: 0 });

            log.info('Created CMS page', {
                route: ROUTE,
                pageId: page.id,
                pageKey: input.pageKey,
                adminId: auth.user.id,
            });

            return success({ page });
        }

        // Update page content for a locale
        if (action === 'updateContent') {
            const { pageId, locale, content } = body as {
                pageId: number;
                locale: SupportedLocale;
                content: Omit<PageContentTranslationInput, 'pageId' | 'locale'>;
            };

            if (!pageId || !locale) {
                return error('pageId and locale are required', 400);
            }

            // Validate locale
            if (!['pl', 'en', 'de'].includes(locale)) {
                return error('locale must be one of: pl, en, de', 400);
            }

            const translation = await updatePageContent(pageId, locale, content, auth.user.id);

            revalidateTag(`${CACHE_TAG}:${pageId}`, { expire: 0 });

            log.info('Updated page content', {
                route: ROUTE,
                pageId,
                locale,
                adminId: auth.user.id,
            });

            return success({ translation });
        }

        // Apply AI translation results
        if (action === 'applyAiTranslation') {
            const {
                pageId,
                locale,
                translations,
                provider,
                confidence,
                linguisticScore,
                culturalScore,
                sourceLocale,
            } = body as {
                pageId: number;
                locale: SupportedLocale;
                translations: Record<string, string>;
                provider: string;
                confidence: number;
                linguisticScore: number;
                culturalScore: number;
                sourceLocale: SupportedLocale;
            };

            if (!pageId || !locale || !translations) {
                return error('pageId, locale, and translations are required', 400);
            }

            // Validate locale
            if (!['pl', 'en', 'de'].includes(locale)) {
                return error('locale must be one of: pl, en, de', 400);
            }

            const translation = await applyAiTranslation(
                pageId,
                locale,
                translations,
                provider,
                confidence,
                linguisticScore,
                culturalScore,
                sourceLocale
            );

            revalidateTag(`${CACHE_TAG}:${pageId}`, { expire: 0 });

            log.info('Applied AI translation', {
                route: ROUTE,
                pageId,
                locale,
                provider,
                adminId: auth.user.id,
            });

            return success({ translation });
        }

        // Verify translations
        if (action === 'verifyTranslations') {
            const { pageId, locale } = body as { pageId: number; locale: SupportedLocale };

            if (!pageId || !locale) {
                return error('pageId and locale are required', 400);
            }

            // Validate locale
            if (!['pl', 'en', 'de'].includes(locale)) {
                return error('locale must be one of: pl, en, de', 400);
            }

            await verifyTranslations(pageId, locale, auth.user.id);

            revalidateTag(`${CACHE_TAG}:${pageId}`, { expire: 0 });

            log.info('Verified translations', {
                route: ROUTE,
                pageId,
                locale,
                adminId: auth.user.id,
            });

            return success({ verified: true });
        }

        // Get page revisions
        if (action === 'getRevisions') {
            const { pageId } = body as { pageId: number };

            if (!pageId || typeof pageId !== 'number') {
                return error('pageId (number) is required', 400);
            }

            const revisions = await getPageRevisions(pageId);
            return success({ revisions });
        }

        return error(`Unknown action: ${action}`, 400);
    } catch (e) {
        log.error('Failed to process pages metadata request', { route: ROUTE, error: e });
        return error('Failed to process request', 500);
    }
}

// ============================================================================
// PUT - Update page metadata
// ============================================================================

async function PUTHandler(request: NextRequest) {
    const auth = await requireAdminRole(request);
    if (!auth.allowed) return auth.response;

    try {
        const body = await request.json();
        const { id, data } = body as { id: number; data: Partial<CmsPageInput> };

        if (!id) {
            return error('id is required', 400);
        }

        const page = await updateCmsPage(id, data, auth.user.id);

        revalidateTag(CACHE_TAG, { expire: 0 });
        if (id) {
            revalidateTag(`${CACHE_TAG}:${id}`, { expire: 0 });
        }

        log.info('Updated CMS page metadata', {
            route: ROUTE,
            pageId: id,
            adminId: auth.user.id,
        });

        return success({ page });
    } catch (e) {
        log.error('Failed to update page metadata', { route: ROUTE, error: e });
        return error('Failed to update page', 500);
    }
}

// ============================================================================
// DELETE - Delete page
// ============================================================================

async function DELETEHandler(request: NextRequest) {
    const auth = await requireAdminRole(request);
    if (!auth.allowed) return auth.response;

    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id) {
        return error('id is required', 400);
    }

    try {
        await deleteCmsPage(parseInt(id, 10), auth.user.id);

        revalidateTag(CACHE_TAG, { expire: 0 });
        if (id) {
            revalidateTag(`${CACHE_TAG}:${id}`, { expire: 0 });
        }

        log.info('Deleted CMS page', {
            route: ROUTE,
            pageId: id,
            adminId: auth.user.id,
        });

        return success({ deleted: true });
    } catch (e) {
        log.error('Failed to delete page', { route: ROUTE, error: e });
        return error('Failed to delete page', 500);
    }
}

export const GET = withErrorHandling(GETHandler, { route: ROUTE });
export const POST = withErrorHandling(POSTHandler, { route: ROUTE });
export const PUT = withErrorHandling(PUTHandler, { route: ROUTE });
export const DELETE = withErrorHandling(DELETEHandler, { route: ROUTE });
