/**
 * GET /api/admin/sitemap-intelligence/dashboard
 *
 * Get sitemap dashboard summary and health metrics
 * Admin only.
 */

import { NextRequest } from 'next/server';
import { requireAdminRole } from '@/app/api/_lib/adminAuth';
import { withErrorHandling } from '@/lib/withErrorHandling';
import { success } from '@/db/drizzle';
import { getDashboardSummary, getSitemapHealthMetrics, detectAnomalies } from '@/server/services/sitemapIntelligenceService';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const ROUTE = '/api/admin/sitemap-intelligence/dashboard';

async function GETHandler(request: NextRequest) {
    const auth = await requireAdminRole(request);
    if (!auth.allowed) return auth.response;

    const { searchParams } = new URL(request.url);
    const shardId = searchParams.get('shardId') || undefined;

    const summary = await getDashboardSummary();
    const health = await getSitemapHealthMetrics(shardId);
    const anomalies = await detectAnomalies();

    return success({
        summary,
        health,
        anomalies: anomalies.filter(a => !shardId || a.affectedUrls > 0),
    });
}

export const GET = withErrorHandling(GETHandler, { route: ROUTE });
