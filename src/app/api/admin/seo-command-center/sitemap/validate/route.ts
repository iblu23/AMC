import { NextRequest } from 'next/server';

import { requireAdminRole } from '@/app/api/_lib/adminAuth';
import { success, error } from '@/db/drizzle';
import { log } from '@/lib/logger';
import { withErrorHandling } from '@/lib/withErrorHandling';
import { validateSitemapXml, type SitemapValidationResult } from '@/lib/sitemapValidator';
import {
    buildLocaleSitemapXml,
    buildNewsSitemapXml,
    buildImageSitemapXml,
    buildVideoSitemapXml,
} from '@/app/sitemap-shared';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const ROUTE = '/api/admin/seo-command-center/sitemap/validate';

const LOCALE_SEGMENTS = new Set(['pl', 'en', 'de']);
const SUPPORTED_SEGMENTS = new Set([
    'pl', 'en', 'de',
    'news-sitemap', 'image-sitemap', 'video-sitemap',
]);

async function generateXmlForSegment(segment: string): Promise<string> {
    if (LOCALE_SEGMENTS.has(segment)) {
        return buildLocaleSitemapXml(segment as 'pl' | 'en' | 'de');
    }
    if (segment === 'news-sitemap') return buildNewsSitemapXml();
    if (segment === 'image-sitemap') return buildImageSitemapXml();
    if (segment === 'video-sitemap') return buildVideoSitemapXml();
    throw new Error(`Unsupported segment: ${segment}`);
}

async function POSTHandler(request: NextRequest) {
    const auth = await requireAdminRole(request);
    if (!auth.allowed) return auth.response;

    let body: unknown;
    try {
        body = await request.json();
    } catch {
        return error('Invalid JSON body', 400);
    }

    if (!body || typeof body !== 'object' || Array.isArray(body)) {
        return error('Expected { segment } or { xml }', 400);
    }

    const b = body as Record<string, unknown>;

    // Validate a specific segment
    if (typeof b.segment === 'string' && SUPPORTED_SEGMENTS.has(b.segment)) {
        try {
            const xml = await generateXmlForSegment(b.segment);
            const result = validateSitemapXml(xml);
            return success({ segment: b.segment, ...result });
        } catch (e) {
            log.error('Validation failed for segment', { route: ROUTE, segment: b.segment, error: e });
            return error(`Failed to validate segment "${b.segment}"`, 500);
        }
    }

    // Validate raw XML
    if (typeof b.xml === 'string' && b.xml.trim().length > 0) {
        const result = validateSitemapXml(b.xml);
        return success({ segment: 'custom', ...result });
    }

    // Validate all segments
    if (b.all === true) {
        const results: Record<string, SitemapValidationResult> = {};
        for (const seg of SUPPORTED_SEGMENTS) {
            try {
                const xml = await generateXmlForSegment(seg);
                results[seg] = validateSitemapXml(xml);
            } catch {
                results[seg] = {
                    valid: false,
                    urlCount: 0,
                    byteSize: 0,
                    issues: [{
                        severity: 'error',
                        code: 'GENERATION_FAILED',
                        message: `Failed to generate ${seg} sitemap for validation`,
                    }],
                };
            }
        }
        const allValid = Object.values(results).every((r) => r.valid);
        return success({ allValid, segments: results });
    }

    return error('Provide { segment }, { xml }, or { all: true }', 400);
}

export const POST = withErrorHandling(POSTHandler, { route: ROUTE });
