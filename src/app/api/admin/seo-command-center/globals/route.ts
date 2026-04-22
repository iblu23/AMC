import { NextRequest } from 'next/server';

import { requireAdminRole, requireSuperAdminOnly } from '@/app/api/_lib/adminAuth';
import { success, error } from '@/db/drizzle';
import { log } from '@/lib/logger';
import { normalizeGlobalSeoConfig, parseGlobalSchemaJsonLd } from '@/lib/globalSeoConfig';
import { loadGlobalSeoConfig, saveGlobalSeoConfig } from '@/lib/globalSeoConfig.server';
import { withErrorHandling } from '@/lib/withErrorHandling';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const ROUTE = '/api/admin/seo-command-center/globals';

async function GETHandler(request: NextRequest) {
    const auth = await requireAdminRole(request);
    if (!auth.allowed) return auth.response;

    try {
        const config = await loadGlobalSeoConfig();
        return success({
            config,
            validation: {
                organizationSchemaValid:
                    config.organizationSchemaJsonLd.trim().length === 0 ||
                    parseGlobalSchemaJsonLd(config.organizationSchemaJsonLd) !== null,
            },
        });
    } catch (e) {
        log.error('Failed to load global SEO config', { route: ROUTE, error: e });
        return error('Failed to load global SEO config', 500);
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

    const candidate =
        body && typeof body === 'object' && !Array.isArray(body)
            ? ((body as Record<string, unknown>).config ?? body)
            : body;

    const normalized = normalizeGlobalSeoConfig(candidate);

    if (
        normalized.organizationSchemaJsonLd.trim().length > 0 &&
        parseGlobalSchemaJsonLd(normalized.organizationSchemaJsonLd) === null
    ) {
        return error('organizationSchemaJsonLd must be valid JSON when provided', 400);
    }

    try {
        const saved = await saveGlobalSeoConfig(normalized);
        log.info('Global SEO config saved', {
            route: ROUTE,
            adminId: auth.user.id,
            adminEmail: auth.user.email,
        });
        return success({ config: saved });
    } catch (e) {
        log.error('Failed to save global SEO config', { route: ROUTE, error: e });
        return error('Failed to save global SEO config', 500);
    }
}

export const GET = withErrorHandling(GETHandler, { route: ROUTE });
export const PUT = withErrorHandling(PUTHandler, { route: ROUTE });
