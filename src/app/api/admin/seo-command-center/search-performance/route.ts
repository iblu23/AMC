import { NextRequest } from 'next/server';

import { requireAdminRole } from '@/app/api/_lib/adminAuth';
import { success, error } from '@/db/drizzle';
import { log } from '@/lib/logger';
import { withErrorHandling } from '@/lib/withErrorHandling';
import {
    isGscConfigured,
    isGa4Configured,
    queryGscSearchPerformance,
    queryGa4PageMetrics,
} from '@/server/integrations/google-search-console/client';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const ROUTE = '/api/admin/seo-command-center/search-performance';

async function GETHandler(request: NextRequest) {
    const auth = await requireAdminRole(request);
    if (!auth.allowed) return auth.response;

    const requestId = request.headers.get('x-request-id') ?? undefined;

    try {
        const [gscResult, ga4Result] = await Promise.all([
            queryGscSearchPerformance(requestId),
            queryGa4PageMetrics(requestId),
        ]);

        // Merge GA4 sessions into GSC rows, keyed by pageKey
        const sessionsByKey = new Map<string, { sessions: number; bounceRate: number }>();
        for (const row of ga4Result?.rows ?? []) {
            sessionsByKey.set(row.pageKey, { sessions: row.sessions, bounceRate: row.bounceRate });
        }

        const rows = (gscResult?.rows ?? []).map((r) => ({
            ...r,
            sessions: sessionsByKey.get(r.pageKey)?.sessions ?? null,
            bounceRate: sessionsByKey.get(r.pageKey)?.bounceRate ?? null,
        }));

        // Include GA4-only rows that have no GSC data (e.g. direct-nav pages)
        for (const ga4Row of ga4Result?.rows ?? []) {
            if (!rows.find((r) => r.pageKey === ga4Row.pageKey)) {
                rows.push({
                    pageKey: ga4Row.pageKey,
                    url: '',
                    impressions: 0,
                    clicks: 0,
                    ctr: 0,
                    avgPosition: 0,
                    sessions: ga4Row.sessions,
                    bounceRate: ga4Row.bounceRate,
                });
            }
        }

        return success({
            rows,
            dateRange: gscResult?.dateRange ?? null,
            siteUrl: gscResult?.siteUrl ?? null,
            configured: { gsc: isGscConfigured(), ga4: isGa4Configured() },
            fetchedAt: new Date().toISOString(),
        });
    } catch (e) {
        log.error('Failed to fetch search performance', { route: ROUTE, error: e });
        return error('Failed to fetch search performance data', 500);
    }
}

export const GET = withErrorHandling(GETHandler, { route: ROUTE });
