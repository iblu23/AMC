import { NextRequest } from 'next/server';

import { requireAdminRole, requireSuperAdminOnly } from '@/app/api/_lib/adminAuth';
import { success, error } from '@/db/drizzle';
import { log } from '@/lib/logger';
import { withErrorHandling } from '@/lib/withErrorHandling';
import {
    loadCustomSitemapXml,
    saveCustomSitemapXml,
    deleteCustomSitemapXml,
} from '@/lib/globalSeoConfig.server';
import {
    buildLocaleSitemapXml,
    buildNewsSitemapXml,
    buildImageSitemapXml,
    buildVideoSitemapXml,
    buildProceduresSitemapXml,
    buildStaffSitemapXml,
} from '@/app/sitemap-shared';
import { looksLikeFlattenedSitemapText } from '@/lib/sitemapFormat';
import { isServeableSitemapXml } from '@/lib/sitemapServe';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const ROUTE = '/api/admin/seo-command-center/sitemap/preview';

const LOCALE_SEGMENTS = new Set(['pl', 'en', 'de']);
const ALLOWED_SEGMENTS = new Set([
    'pl',
    'en',
    'de',
    'procedures-sitemap',
    'staff-sitemap',
    'news-sitemap',
    'image-sitemap',
    'video-sitemap',
]);

async function generateXmlForSegment(segment: string): Promise<string> {
    if (LOCALE_SEGMENTS.has(segment)) {
        return buildLocaleSitemapXml(segment as 'pl' | 'en' | 'de');
    }
    if (segment === 'news-sitemap') return buildNewsSitemapXml();
    if (segment === 'image-sitemap') return buildImageSitemapXml();
    if (segment === 'video-sitemap') return buildVideoSitemapXml();
    if (segment === 'procedures-sitemap') return buildProceduresSitemapXml();
    if (segment === 'staff-sitemap') return buildStaffSitemapXml();
    throw new Error(`Unsupported segment: ${segment}`);
}

async function GETHandler(request: NextRequest) {
    const auth = await requireAdminRole(request);
    if (!auth.allowed) return auth.response;

    const segment = request.nextUrl.searchParams.get('segment') ?? 'pl';
    if (!ALLOWED_SEGMENTS.has(segment)) {
        return error(
            `Unknown segment "${segment}". Allowed: ${[...ALLOWED_SEGMENTS].join(', ')}`,
            400
        );
    }

    try {
        const [generatedXml, custom] = await Promise.all([
            generateXmlForSegment(segment),
            loadCustomSitemapXml(segment),
        ]);

        return success({
            segment,
            generatedXml,
            customXml: custom?.xml ?? null,
            customUpdatedAt: custom?.updatedAt ?? null,
            hasCustomOverride: custom !== null,
        });
    } catch (e) {
        log.error('Failed to generate sitemap preview', { route: ROUTE, segment, error: e });
        return error(`Failed to generate sitemap preview for "${segment}"`, 500);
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
        return error('Expected { segment, xml }', 400);
    }
    const { segment, xml } = body as Record<string, unknown>;
    if (typeof segment !== 'string' || !ALLOWED_SEGMENTS.has(segment)) {
        return error(`Invalid segment. Allowed: ${[...ALLOWED_SEGMENTS].join(', ')}`, 400);
    }
    if (typeof xml !== 'string' || xml.trim().length === 0) {
        return error('xml must be a non-empty string', 400);
    }
    if (looksLikeFlattenedSitemapText(xml)) {
        return error(
            'xml looks like flattened plain text (URL + date + frequency + priority). Paste valid <urlset> XML instead.',
            400
        );
    }
    if (!xml.trim().startsWith('<?xml') && !xml.trim().startsWith('<urlset')) {
        return error('xml must start with <?xml or <urlset', 400);
    }
    if (!isServeableSitemapXml(xml)) {
        return error('xml failed sitemap validation (malformed or empty urlset)', 400);
    }

    try {
        const result = await saveCustomSitemapXml(segment, xml.trim());
        log.info('Custom sitemap XML saved', {
            route: ROUTE,
            segment,
            adminId: auth.user.id,
            xmlLength: xml.length,
        });
        return success({ segment, updatedAt: result.updatedAt });
    } catch (e) {
        log.error('Failed to save custom sitemap XML', { route: ROUTE, segment, error: e });
        return error('Failed to save custom sitemap XML', 500);
    }
}

async function DELETEHandler(request: NextRequest) {
    const auth = await requireSuperAdminOnly(request);
    if (!auth.allowed) return auth.response;

    const segment = request.nextUrl.searchParams.get('segment') ?? '';
    if (!ALLOWED_SEGMENTS.has(segment)) {
        return error(`Invalid segment. Allowed: ${[...ALLOWED_SEGMENTS].join(', ')}`, 400);
    }

    try {
        await deleteCustomSitemapXml(segment);
        log.info('Custom sitemap XML deleted', {
            route: ROUTE,
            segment,
            adminId: auth.user.id,
        });
        return success({ segment, deleted: true });
    } catch (e) {
        log.error('Failed to delete custom sitemap XML', { route: ROUTE, segment, error: e });
        return error('Failed to delete custom sitemap XML', 500);
    }
}

export const GET = withErrorHandling(GETHandler, { route: ROUTE });
export const PUT = withErrorHandling(PUTHandler, { route: ROUTE });
export const DELETE = withErrorHandling(DELETEHandler, { route: ROUTE });
