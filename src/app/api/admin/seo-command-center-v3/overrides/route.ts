/**
 * SEO Command Center v3 - Overrides API
 *
 * Full CRUD for page SEO metadata overrides.
 * Covers Core, Social (OG + Twitter), Local (geographic + localBusiness),
 * Schema (linked schemaIds), Hreflang (per-locale URL overrides), Settings.
 *
 * @route GET  /api/admin/seo-command-center-v3/overrides?pageKey=&locale=
 * @route POST /api/admin/seo-command-center-v3/overrides
 */

import { NextRequest } from 'next/server';
import { revalidateTag } from 'next/cache';
import { requireAdminRole } from '@/app/api/_lib/adminAuth';
import { success, error } from '@/db/drizzle';
import { log } from '@/lib/logger';
import { withErrorHandling } from '@/lib/withErrorHandling';
import { PAGE_SEO_CACHE_TAG } from '@/lib/pageSeoOverrides.server';
import {
    fetchPageSeoOverrideForEditor,
    savePageSeoOverrideFromEditor,
} from '@/server/services/pageSeoOverrideV3Service';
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
        const payload = await fetchPageSeoOverrideForEditor(pageKey, locale);
        return success(payload);
    } catch (e) {
        log.error('Failed to fetch override', { route: ROUTE, error: e });
        return error('Failed to fetch override', 500);
    }
}

async function POSTHandler(request: NextRequest) {
    const auth = await requireAdminRole(request);
    if (!auth.allowed) return auth.response;

    try {
        const body = await request.json();

        if (!body.pageKey || !body.locale) {
            return error('Missing required fields: pageKey, locale', 400);
        }

        const { id } = await savePageSeoOverrideFromEditor(body, {
            id: auth.user.id,
            email: auth.user.email,
        });

        revalidateTag(PAGE_SEO_CACHE_TAG, { expire: 0 });
        revalidateTag(`${PAGE_SEO_CACHE_TAG}:${body.pageKey}`, { expire: 0 });

        log.info('SEO override saved', {
            route: ROUTE,
            adminId: auth.user.id,
            pageKey: body.pageKey,
            locale: body.locale,
        });

        return success({ id });
    } catch (e) {
        log.error('Failed to save override', { route: ROUTE, error: e });
        return error('Failed to save override', 500);
    }
}

export const GET = withErrorHandling(GETHandler, { route: ROUTE });
export const POST = withErrorHandling(POSTHandler, { route: ROUTE });
