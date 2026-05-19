/**
 * SEO Command Center v3 - Procedure Override API
 *
 * Handles CRUD operations for procedure-specific SEO overrides.
 * This enables Command Center v3 to manage procedure SEO as single source of truth.
 *
 * @route GET /api/admin/seo-command-center-v3/overrides/procedure?slug={slug}&locale={locale}
 * @route POST /api/admin/seo-command-center-v3/overrides/procedure
 */

import { NextRequest } from 'next/server';
import { revalidateTag } from 'next/cache';
import { requireSuperAdminOnly } from '@/app/api/_lib/adminAuth';
import { success, error } from '@/db/drizzle';
import { log } from '@/lib/logger';
import { withErrorHandling } from '@/lib/withErrorHandling';
import { PAGE_SEO_CACHE_TAG } from '@/lib/pageSeoOverrides.server';
import {
    getProcedureSeoEntry,
    saveProcedureCommandCenterOverride,
    isProcedurePageKey,
    getProcedureSlugFromPageKey,
} from '@/lib/procedureSeoCommandCenterIntegration';
import type { SupportedLocale } from '@/features/seo/types/seoCommandCenter';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const ROUTE = '/api/admin/seo-command-center-v3/overrides/procedure';

/**
 * GET handler fetches procedure SEO with Command Center override applied
 */
async function GETHandler(request: NextRequest) {
    const auth = await requireSuperAdminOnly(request);
    if (!auth.allowed) return auth.response;

    const { searchParams } = new URL(request.url);
    const slug = searchParams.get('slug');
    const locale = (searchParams.get('locale') as SupportedLocale) || 'pl';

    if (!slug) {
        return error('Missing slug parameter', 400);
    }

    try {
        const entry = await getProcedureSeoEntry(slug, locale);

        if (!entry) {
            return error('Procedure not found', 404);
        }

        // Build the response with merged data
        // Command Center override takes precedence (single source of truth)
        const override = entry.commandCenterOverride;
        const response = {
            id: entry.procedureId,
            pageKey: `procedure:${entry.slug}`,
            slug: entry.slug,
            name: entry.name,
            locale,
            type: 'procedure' as const,
            // Core SEO (Command Center override takes precedence)
            core: {
                titleTag: override?.titleTag || entry.metaTitle || '',
                metaDescription: override?.metaDescription || entry.metaDescription || '',
                metaKeywords: override?.focusKeywords || entry.seoKeywords || '',
                canonicalUrl: override?.canonicalUrl || entry.canonicalUrl || `/zabiegi/${entry.slug}`,
                metaRobots: override?.metaRobots || 'index, follow',
                h1Override: override?.h1Override || '',
                focusKeywords: (override?.focusKeywords || entry.seoKeywords || '')
                    .split(',')
                    .map((k: string) => k.trim())
                    .filter(Boolean),
            },
            // Open Graph (Command Center override takes precedence)
            openGraph: {
                ogTitle: override?.ogTitle || entry.ogTitle || entry.metaTitle || '',
                ogDescription: override?.ogDescription || entry.ogDescription || entry.metaDescription || '',
                ogImageUrl: override?.ogImageUrl || entry.ogImageUrl || '',
                ogImageAlt: override?.ogImageAlt || entry.ogImageAlt || '',
                ogType: 'website',
                ogLocale: locale,
                ogSiteName: 'ART MEDICAL CENTER',
            },
            // Twitter (Command Center override takes precedence)
            twitter: {
                twitterCard: override?.twitterCard || 'summary_large_image',
                twitterTitle: override?.twitterTitle || entry.ogTitle || entry.metaTitle || '',
                twitterDescription: override?.twitterDescription || entry.ogDescription || entry.metaDescription || '',
                twitterImageUrl: override?.ogImageUrl || entry.ogImageUrl || '',
                twitterImageAlt: override?.ogImageAlt || entry.ogImageAlt || '',
            },
            // Flags
            hasCommandCenterOverride: entry.hasCommandCenterOverride,
            seoScore: override?.seoScore || entry.seoScore || 0,
            breadcrumbsEnabled: override?.breadcrumbsEnabled ?? true,
            // Timestamps
            updatedAt: entry.updatedAt?.toISOString() || null,
            category: entry.category,
        };

        return success(response);
    } catch (e) {
        log.error('Failed to fetch procedure SEO', { route: ROUTE, error: e, slug, locale });
        return error('Failed to fetch procedure SEO', 500);
    }
}

/**
 * POST handler saves Command Center override for a procedure
 * This makes Command Center v3 the single source of truth
 */
async function POSTHandler(request: NextRequest) {
    const auth = await requireSuperAdminOnly(request);
    if (!auth.allowed) return auth.response;

    try {
        const body = await request.json();

        if (!body.slug || !body.locale) {
            return error('Missing required fields: slug, locale', 400);
        }

        const slug = body.slug as string;
        const locale = body.locale as SupportedLocale;
        const adminId = auth.user.id;

        // Validate procedure exists
        const entry = await getProcedureSeoEntry(slug, locale);
        if (!entry) {
            return error('Procedure not found', 404);
        }

        // Save the override (single source of truth)
        const result = await saveProcedureCommandCenterOverride(
            slug,
            locale,
            {
                titleTag: body.core?.titleTag,
                metaDescription: body.core?.metaDescription,
                focusKeywords: body.core?.focusKeywords,
                canonicalUrl: body.core?.canonicalUrl,
                metaRobots: body.core?.metaRobots,
                h1Override: body.core?.h1Override,
                ogTitle: body.openGraph?.ogTitle,
                ogDescription: body.openGraph?.ogDescription,
                ogImageUrl: body.openGraph?.ogImageUrl,
                ogImageAlt: body.openGraph?.ogImageAlt,
                twitterCard: body.twitter?.twitterCard,
                twitterTitle: body.twitter?.twitterTitle,
                twitterDescription: body.twitter?.twitterDescription,
                breadcrumbsEnabled: body.breadcrumbsEnabled,
                seoScore: body.seoScore,
            },
            adminId
        );

        if (!result.success) {
            return error(result.error || 'Failed to save override', 500);
        }

        // Revalidate cache
        revalidateTag(PAGE_SEO_CACHE_TAG, { expire: 0 });
        revalidateTag(`${PAGE_SEO_CACHE_TAG}:procedure:${slug}`, { expire: 0 });

        log.info('Procedure SEO override saved', {
            route: ROUTE,
            adminId,
            slug,
            locale,
        });

        return success({
            success: true,
            message: 'Procedure SEO override saved successfully',
            pageKey: `procedure:${slug}`,
            locale,
        });
    } catch (e) {
        log.error('Failed to save procedure SEO override', { route: ROUTE, error: e });
        return error('Failed to save override', 500);
    }
}

export const GET = withErrorHandling(GETHandler, { route: ROUTE });
export const POST = withErrorHandling(POSTHandler, { route: ROUTE });
