/**
 * GET /api/admin/sitemap-intelligence/stale
 * POST /api/admin/sitemap-intelligence/stale
 *
 * Detect and manage stale URLs
 * Admin only.
 */

import { NextRequest } from 'next/server';
import { requireAdminRole } from '@/app/api/_lib/adminAuth';
import { withErrorHandling } from '@/lib/withErrorHandling';
import { success, error } from '@/db/drizzle';
import { detectStaleUrls } from '@/server/services/sitemapIntelligenceService';
import { query } from '@/db/drizzle';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const ROUTE = '/api/admin/sitemap-intelligence/stale';

async function GETHandler(request: NextRequest) {
    const auth = await requireAdminRole(request);
    if (!auth.allowed) return auth.response;

    // Get current stale detections from DB
    const { rows: staleDetections } = await query(`
        SELECT * FROM sitemap_stale_detections
        WHERE resolved_at IS NULL
        ORDER BY detected_at DESC
        LIMIT 100
    `);

    return success({
        staleUrls: staleDetections,
        total: staleDetections.length,
    });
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

    const payload = body as {
        maxAgeDays?: number;
        minQualityScore?: number;
        checkOrphans?: boolean;
        autoTag?: boolean;
        dryRun?: boolean;
    };

    try {
        const detections = await detectStaleUrls({
            maxAgeDays: payload.maxAgeDays,
            minQualityScore: payload.minQualityScore,
            checkOrphans: payload.checkOrphans,
            autoTag: payload.autoTag,
            dryRun: payload.dryRun,
        });

        return success({
            detections,
            count: detections.length,
            dryRun: payload.dryRun ?? true,
        });
    } catch (e) {
        const errorMessage = e instanceof Error ? e.message : String(e);
        return error(errorMessage, 500);
    }
}

export const GET = withErrorHandling(GETHandler, { route: ROUTE });
export const POST = withErrorHandling(POSTHandler, { route: ROUTE });
