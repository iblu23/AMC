/**
 * SEO Command Center v3 - Overrides API
 * 
 * CRUD operations for page SEO metadata overrides.
 * 
 * @route GET /api/admin/seo-command-center-v3/overrides
 * @route POST /api/admin/seo-command-center-v3/overrides
 */

import { NextRequest } from 'next/server';
import { revalidateTag } from 'next/cache';
import { requireAdminRole, requireSuperAdminOnly } from '@/app/api/_lib/adminAuth';
import { db, success, error } from '@/db/drizzle';
import { pageSeoOverrides, seoOperationLog } from '@/db/schema';
import { eq, and } from 'drizzle-orm';
import { log } from '@/lib/logger';
import { withErrorHandling } from '@/lib/withErrorHandling';
import { PAGE_SEO_CACHE_TAG } from '@/lib/pageSeoOverrides.server';
import type { SupportedLocale } from '@/features/seo/types/seoCommandCenter';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const ROUTE = '/api/admin/seo-command-center-v3/overrides';

async function GETHandler(request: NextRequest) {
    const auth = await requireAdminRole(request);
    if (!auth.allowed) return auth.response;

    const { searchParams } = new URL(request.url);
    const pageKey = searchParams.get('pageKey');
    const locale = searchParams.get('locale') as SupportedLocale | null;

    if (!pageKey || !locale) {
        return error('Missing pageKey or locale', 400);
    }

    try {
        const result = await db.query.pageSeoOverrides.findFirst({
            where: and(
                eq(pageSeoOverrides.pageKey, pageKey),
                eq(pageSeoOverrides.locale, locale)
            ),
        });

        if (!result) {
            return success(null); // No override exists yet
        }

        return success({
            id: result.id,
            pageKey: result.pageKey,
            locale: result.locale,
            core: {
                titleTag: result.titleTag ?? '',
                metaDescription: result.metaDescription ?? '',
                metaKeywords: result.focusKeywords ?? '',
                canonicalUrl: result.canonicalUrl ?? '',
                metaRobots: result.metaRobots ?? 'index, follow',
                h1Override: result.h1Override ?? '',
                focusKeywords: result.focusKeywords ? result.focusKeywords.split(',').map((k: string) => k.trim()).filter(Boolean) : [],
            },
            openGraph: {
                ogTitle: result.ogTitle ?? '',
                ogDescription: result.ogDescription ?? '',
                ogImageUrl: result.ogImageUrl ?? '',
                ogImageAlt: result.ogImageAlt ?? '',
                ogType: 'website',
                ogLocale: locale,
                ogSiteName: 'ART MEDICAL CENTER',
            },
            twitter: {
                twitterCard: result.twitterCard ?? 'summary_large_image',
                twitterTitle: result.twitterTitle ?? '',
                twitterDescription: result.twitterDescription ?? '',
                twitterImageUrl: result.ogImageUrl ?? '',
                twitterImageAlt: result.ogImageAlt ?? '',
            },
            schemaIds: result.schemaIds ?? [],
            customSchemas: [],
            hreflangOverrides: result.hreflangOverrides ?? {},
            breadcrumbsEnabled: result.breadcrumbsEnabled === 1,
            speakableEnabled: result.speakableEnabled === 1,
            ampEnabled: result.ampEnabled === 1,
            aiGenerated: result.aiGenerated === 1,
            aiPrompt: result.aiPrompt ?? '',
            lastAiGeneratedAt: result.lastAiGeneratedAt?.toISOString(),
            seoScore: result.seoScore ?? 0,
            validationErrors: result.validationErrors ?? [],
            warnings: result.warnings ?? [],
            createdAt: result.createdAt.toISOString(),
            updatedAt: result.updatedAt.toISOString(),
            updatedBy: result.updatedBy ?? undefined,
        });
    } catch (e) {
        log.error('Failed to fetch override', { route: ROUTE, error: e });
        return error('Failed to fetch override', 500);
    }
}

async function POSTHandler(request: NextRequest) {
    const auth = await requireSuperAdminOnly(request);
    if (!auth.allowed) return auth.response;

    try {
        const body = await request.json();
        
        if (!body.pageKey || !body.locale) {
            return error('Missing required fields: pageKey, locale', 400);
        }

        const now = new Date();
        const data = {
            pageKey: body.pageKey,
            locale: body.locale,
            titleTag: body.core?.titleTag || null,
            metaDescription: body.core?.metaDescription || null,
            focusKeywords: body.core?.focusKeywords?.join(', ') || null,
            canonicalUrl: body.core?.canonicalUrl || null,
            metaRobots: body.core?.metaRobots || 'index, follow',
            h1Override: body.core?.h1Override || null,
            noindex: body.core?.metaRobots?.includes('noindex') ? 1 : 0,
            ogTitle: body.openGraph?.ogTitle || null,
            ogDescription: body.openGraph?.ogDescription || null,
            ogImageUrl: body.openGraph?.ogImageUrl || null,
            ogImageAlt: body.openGraph?.ogImageAlt || null,
            twitterCard: body.twitter?.twitterCard || 'summary_large_image',
            twitterTitle: body.twitter?.twitterTitle || null,
            twitterDescription: body.twitter?.twitterDescription || null,
            hreflangOverrides: body.hreflangOverrides ?? null,
            schemaIds: body.schemaIds || [],
            breadcrumbsEnabled: body.breadcrumbsEnabled ? 1 : 0,
            speakableEnabled: body.speakableEnabled ? 1 : 0,
            ampEnabled: body.ampEnabled ? 1 : 0,
            aiGenerated: body.aiGenerated ? 1 : 0,
            aiPrompt: body.aiPrompt || null,
            lastAiGeneratedAt: body.lastAiGeneratedAt ? new Date(body.lastAiGeneratedAt) : null,
            seoScore: body.seoScore || null,
            validationErrors: body.validationErrors || [],
            warnings: body.warnings || [],
            updatedAt: now,
            updatedBy: auth.allowed ? auth.user.id : null,
        };

        // Upsert the override
        const existing = await db.query.pageSeoOverrides.findFirst({
            where: and(
                eq(pageSeoOverrides.pageKey, body.pageKey),
                eq(pageSeoOverrides.locale, body.locale)
            ),
        });

        let result;
        if (existing) {
            [result] = await db.update(pageSeoOverrides)
                .set(data)
                .where(eq(pageSeoOverrides.id, existing.id))
                .returning();
        } else {
            [result] = await db.insert(pageSeoOverrides)
                .values({ ...data, createdAt: now })
                .returning();
        }

        // Log the operation
        await db.insert(seoOperationLog).values({
            operationType: existing ? 'update_override' : 'create_override',
            entityType: 'page_seo_override',
            entityId: String(result.id),
            pageKey: body.pageKey,
            locale: body.locale,
            adminId: auth.allowed ? auth.user.id : null,
            adminEmail: auth.allowed ? auth.user.email : null,
            newValues: data,
            status: 'success',
            createdAt: now,
        });

        revalidateTag(PAGE_SEO_CACHE_TAG, { expire: 0 });
        revalidateTag(`${PAGE_SEO_CACHE_TAG}:${body.pageKey}`, { expire: 0 });

        log.info('SEO override saved', {
            route: ROUTE,
            adminId: auth.allowed ? auth.user.id : null,
            pageKey: body.pageKey,
            locale: body.locale,
        });

        return success({ id: result.id });
    } catch (e) {
        log.error('Failed to save override', { route: ROUTE, error: e });
        return error('Failed to save override', 500);
    }
}

export const GET = withErrorHandling(GETHandler, { route: ROUTE });
export const POST = withErrorHandling(POSTHandler, { route: ROUTE });
