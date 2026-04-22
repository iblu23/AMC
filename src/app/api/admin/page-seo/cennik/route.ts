import { NextRequest } from 'next/server';

import { requireAdminRole } from '@/app/api/_lib/adminAuth';
import { success, error } from '@/db/drizzle';
import { log } from '@/lib/logger';
import {
    normalizePriceListSeoConfig,
    parseHreflangOverrides,
    parseJsonLdOverride,
    type PriceListSeoConfig,
} from '@/lib/priceListSeoConfig';
import {
    loadPriceListSeoConfig,
    savePriceListSeoConfig,
} from '@/lib/priceListSeoConfig.server';
import { withErrorHandling } from '@/lib/withErrorHandling';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const ROUTE = '/api/admin/page-seo/cennik';

interface ConfigValidation {
    jsonLdValid: boolean;
    hreflangValid: boolean;
}

function validateConfig(config: PriceListSeoConfig): ConfigValidation {
    return {
        jsonLdValid: config.jsonLd.trim().length === 0 || parseJsonLdOverride(config.jsonLd) !== null,
        hreflangValid:
            config.hreflangOverrides.trim().length === 0 ||
            parseHreflangOverrides(config.hreflangOverrides) !== null,
    };
}

async function GETHandler(request: NextRequest) {
    const auth = await requireAdminRole(request);
    if (!auth.allowed) return auth.response;

    try {
        const config = await loadPriceListSeoConfig();
        const validation = validateConfig(config);
        return success({ config, validation });
    } catch (e) {
        log.error('Failed to load price list SEO config', { route: ROUTE, error: e });
        return error('Failed to load price list SEO config', 500);
    }
}

async function PUTHandler(request: NextRequest) {
    const auth = await requireAdminRole(request);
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

    const normalized = normalizePriceListSeoConfig(candidate);

    if (normalized.jsonLd.trim().length > 0 && parseJsonLdOverride(normalized.jsonLd) === null) {
        return error('jsonLd must be a valid JSON document when provided', 400);
    }

    if (
        normalized.hreflangOverrides.trim().length > 0 &&
        parseHreflangOverrides(normalized.hreflangOverrides) === null
    ) {
        return error(
            'hreflangOverrides must be a JSON object of { "hreflang": "url" } entries when provided',
            400
        );
    }

    try {
        const saved = await savePriceListSeoConfig(normalized, auth.user.id ?? null);
        log.info('Price list SEO config saved', {
            route: ROUTE,
            adminId: auth.user.id,
            adminEmail: auth.user.email,
            jsonLdBytes: saved.jsonLd.length,
            hreflangBytes: saved.hreflangOverrides.length,
        });
        return success({ config: saved, validation: validateConfig(saved) });
    } catch (e) {
        log.error('Failed to save price list SEO config', {
            route: ROUTE,
            adminId: auth.user.id,
            error: e,
        });
        return error('Failed to save price list SEO config', 500);
    }
}

export const GET = withErrorHandling(GETHandler, { route: ROUTE });
export const PUT = withErrorHandling(PUTHandler, { route: ROUTE });
