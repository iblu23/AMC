import { NextRequest } from 'next/server';
import { revalidateTag } from 'next/cache';

import { requireAdminRole, requireSuperAdminOnly } from '@/app/api/_lib/adminAuth';
import { success, error } from '@/db/drizzle';
import { log } from '@/lib/logger';
import { parseGlobalSchemaJsonLd } from '@/lib/globalSeoConfig';
import {
    GLOBAL_SEO_CACHE_TAG,
    loadGlobalSeoConfig,
    saveGlobalSeoConfig,
} from '@/lib/globalSeoConfig.server';
import { withErrorHandling } from '@/lib/withErrorHandling';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const ROUTE = '/api/admin/seo-command-center/schema-defaults';

async function GETHandler(request: NextRequest) {
    const auth = await requireAdminRole(request);
    if (!auth.allowed) return auth.response;

    try {
        const globals = await loadGlobalSeoConfig();
        return success({
            organizationSchemaJsonLd: globals.organizationSchemaJsonLd,
            defaultBreadcrumbsEnabled: globals.defaultBreadcrumbsEnabled,
            valid:
                globals.organizationSchemaJsonLd.trim().length === 0 ||
                parseGlobalSchemaJsonLd(globals.organizationSchemaJsonLd) !== null,
        });
    } catch (e) {
        log.error('Failed to load schema defaults', { route: ROUTE, error: e });
        return error('Failed to load schema defaults', 500);
    }
}

async function PUTHandler(request: NextRequest) {
    const auth = await requireSuperAdminOnly(request);
    if (!auth.allowed) return auth.response;

    let body: unknown;
    try {
        body = await request.json();
    } catch {
        return error('Invalid JSON body', 400);
    }

    if (!body || typeof body !== 'object' || Array.isArray(body)) {
        return error('Body must be an object', 400);
    }
    const src = body as Record<string, unknown>;

    const rawJsonLd =
        typeof src.organizationSchemaJsonLd === 'string' ? src.organizationSchemaJsonLd : '';
    if (rawJsonLd.trim().length > 0 && parseGlobalSchemaJsonLd(rawJsonLd) === null) {
        return error('organizationSchemaJsonLd must be valid JSON when provided', 400);
    }

    try {
        const current = await loadGlobalSeoConfig();
        const next = {
            ...current,
            organizationSchemaJsonLd: rawJsonLd,
            defaultBreadcrumbsEnabled:
                typeof src.defaultBreadcrumbsEnabled === 'boolean'
                    ? src.defaultBreadcrumbsEnabled
                    : current.defaultBreadcrumbsEnabled,
        };
        const saved = await saveGlobalSeoConfig(next);
        revalidateTag(GLOBAL_SEO_CACHE_TAG, { expire: 0 });

        log.info('Schema defaults saved', {
            route: ROUTE,
            adminId: auth.user.id,
            adminEmail: auth.user.email,
        });
        return success({
            organizationSchemaJsonLd: saved.organizationSchemaJsonLd,
            defaultBreadcrumbsEnabled: saved.defaultBreadcrumbsEnabled,
            updatedAt: saved.updatedAt,
        });
    } catch (e) {
        log.error('Failed to save schema defaults', { route: ROUTE, error: e });
        return error('Failed to save schema defaults', 500);
    }
}

export const GET = withErrorHandling(GETHandler, { route: ROUTE });
export const PUT = withErrorHandling(PUTHandler, { route: ROUTE });
