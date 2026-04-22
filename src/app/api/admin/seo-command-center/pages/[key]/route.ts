import { NextRequest } from 'next/server';
import { revalidatePath, revalidateTag } from 'next/cache';

import { requireAdminRole, requireSuperAdminOnly } from '@/app/api/_lib/adminAuth';
import { success, error } from '@/db/drizzle';
import { log } from '@/lib/logger';
import {
    isPageSeoKey,
    isPageSeoLocale,
    parsePageHreflangOverrides,
    parsePageSchemaMarkup,
    PAGE_SEO_LOCALES,
    createEmptyPageSeoOverride,
    scorePageSeoOverride,
    type PageSeoKey,
    type PageSeoLocale,
    type PageSeoOverride,
} from '@/lib/pageSeoOverrides';
import {
    PAGE_SEO_CACHE_TAG,
    deletePageSeoOverride,
    loadPageSeoOverride,
    savePageSeoOverride,
} from '@/lib/pageSeoOverrides.server';
import { withErrorHandling } from '@/lib/withErrorHandling';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const ROUTE = '/api/admin/seo-command-center/pages/[key]';

interface Params {
    params: Promise<{ key: string }>;
}

function parseLocales(request: NextRequest): PageSeoLocale[] {
    const localeParam = request.nextUrl.searchParams.get('locale');
    if (!localeParam) return [...PAGE_SEO_LOCALES];
    const candidates = localeParam
        .split(',')
        .map((x) => x.trim())
        .filter((x) => isPageSeoLocale(x));
    return candidates.length > 0 ? (candidates as PageSeoLocale[]) : [...PAGE_SEO_LOCALES];
}

function validateOverride(override: PageSeoOverride): string | null {
    if (override.titleTag.length > 200) return 'titleTag exceeds 200 characters';
    if (override.metaDescription.length > 400) return 'metaDescription exceeds 400 characters';
    if (
        override.hreflangOverrides.trim().length > 0 &&
        parsePageHreflangOverrides(override.hreflangOverrides) === null
    ) {
        return 'hreflangOverrides must be a JSON object of { "hreflang": "url" } entries when provided';
    }
    if (
        override.schemaMarkup.trim().length > 0 &&
        parsePageSchemaMarkup(override.schemaMarkup) === null
    ) {
        return 'schemaMarkup must be valid JSON when provided';
    }
    return null;
}

async function GETHandler(request: NextRequest, ctx: Params) {
    const auth = await requireAdminRole(request);
    if (!auth.allowed) return auth.response;

    const { key } = await ctx.params;
    if (!isPageSeoKey(key)) {
        return error(`Unknown pageKey: ${key}`, 400);
    }

    try {
        const locales = parseLocales(request);
        const overrides = await Promise.all(
            locales.map((locale) => loadPageSeoOverride(key, locale))
        );
        const enriched = overrides.map((o) => ({
            ...o,
            seoScore: o.seoScore ?? scorePageSeoOverride(o),
        }));
        return success({ pageKey: key, locales, overrides: enriched });
    } catch (e) {
        log.error('Failed to load page SEO overrides', { route: ROUTE, key, error: e });
        return error('Failed to load page SEO overrides', 500);
    }
}

async function PUTHandler(request: NextRequest, ctx: Params) {
    const auth = await requireSuperAdminOnly(request);
    if (!auth.allowed) return auth.response;

    const { key } = await ctx.params;
    if (!isPageSeoKey(key)) {
        return error(`Unknown pageKey: ${key}`, 400);
    }

    let body: unknown;
    try {
        body = await request.json();
    } catch {
        return error('Invalid JSON body', 400);
    }

    if (!body || typeof body !== 'object' || Array.isArray(body)) {
        return error('Body must be an object with an "overrides" array', 400);
    }

    const src = body as Record<string, unknown>;
    const list = Array.isArray(src.overrides) ? src.overrides : [body];

    const saved: PageSeoOverride[] = [];
    for (const raw of list) {
        if (!raw || typeof raw !== 'object') continue;
        const r = raw as Record<string, unknown>;
        const locale = typeof r.locale === 'string' ? r.locale : null;
        if (!locale || !isPageSeoLocale(locale)) {
            return error(`Invalid or missing locale in override payload`, 400);
        }

        const empty = createEmptyPageSeoOverride(key as PageSeoKey, locale as PageSeoLocale);
        const merged = { ...empty, ...r, pageKey: key, locale };

        // Normalise + validate before DB hit
        const normalized = await savePageSeoOverride(
            key as PageSeoKey,
            locale as PageSeoLocale,
            merged,
            auth.user.id ?? null
        );
        const validationError = validateOverride(normalized);
        if (validationError) {
            return error(validationError, 400);
        }
        saved.push({ ...normalized, seoScore: scorePageSeoOverride(normalized) });
    }

    // Invalidate SSR caches
    revalidateTag(PAGE_SEO_CACHE_TAG, { expire: 0 });
    revalidateTag(`${PAGE_SEO_CACHE_TAG}:${key}`, { expire: 0 });
    for (const locale of PAGE_SEO_LOCALES) {
        try {
            revalidatePath(`/${locale}/${key === 'home' ? '' : key}`, 'page');
        } catch {
            /* noop — revalidatePath throws for dynamic unknown routes */
        }
    }

    log.info('Page SEO overrides saved', {
        route: ROUTE,
        pageKey: key,
        adminId: auth.user.id,
        adminEmail: auth.user.email,
        count: saved.length,
    });

    return success({ pageKey: key, overrides: saved });
}

async function DELETEHandler(request: NextRequest, ctx: Params) {
    const auth = await requireSuperAdminOnly(request);
    if (!auth.allowed) return auth.response;

    const { key } = await ctx.params;
    if (!isPageSeoKey(key)) {
        return error(`Unknown pageKey: ${key}`, 400);
    }

    const locales = parseLocales(request);
    try {
        await Promise.all(
            locales.map((locale) => deletePageSeoOverride(key as PageSeoKey, locale))
        );
        revalidateTag(PAGE_SEO_CACHE_TAG, { expire: 0 });
        revalidateTag(`${PAGE_SEO_CACHE_TAG}:${key}`, { expire: 0 });

        log.info('Page SEO overrides deleted', {
            route: ROUTE,
            pageKey: key,
            adminId: auth.user.id,
            locales,
        });
        return success({ pageKey: key, deleted: locales });
    } catch (e) {
        log.error('Failed to delete page SEO overrides', { route: ROUTE, key, error: e });
        return error('Failed to delete page SEO overrides', 500);
    }
}

export const GET = withErrorHandling(GETHandler, { route: ROUTE });
export const PUT = withErrorHandling(PUTHandler, { route: ROUTE });
export const DELETE = withErrorHandling(DELETEHandler, { route: ROUTE });
