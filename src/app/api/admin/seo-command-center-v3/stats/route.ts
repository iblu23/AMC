/**
 * SEO Command Center v3 - Stats API
 * 
 * Returns aggregated statistics for the SEO Command Center dashboard.
 * 
 * @route GET /api/admin/seo-command-center-v3/stats
 */

import { NextRequest } from 'next/server';
import { requireAdminRole } from '@/app/api/_lib/adminAuth';
import { success, error } from '@/db/drizzle';
import { schemaRegistry } from '@/features/seo/services/schemaRegistry';
import { hreflangRegistry } from '@/features/seo/services/hreflangRegistry';
import { log } from '@/lib/logger';
import { withErrorHandling } from '@/lib/withErrorHandling';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const ROUTE = '/api/admin/seo-command-center-v3/stats';

async function GETHandler(request: NextRequest) {
    const auth = await requireAdminRole(request);
    if (!auth.allowed) return auth.response;

    try {
        // Fetch stats from registries
        const [schemaStats, hreflangStats] = await Promise.all([
            schemaRegistry.getSchemaStats(),
            hreflangRegistry.getStats(),
        ]);

        // Aggregate stats
        const stats = {
            totalPages: 0, // Will be populated from pageSeoOverrides count
            pagesWithOverrides: 0,
            totalSchemas: schemaStats.total,
            activeSchemas: schemaStats.active,
            totalHreflangClusters: hreflangStats.totalClusters,
            completeHreflangClusters: hreflangStats.completeClusters,
            averageSeoScore: 0,
            criticalIssuesCount: 0,
            warningCount: hreflangStats.withErrors + hreflangStats.missingXDefault + hreflangStats.missingAlternates,
            aiGeneratedCount: schemaStats.aiGenerated,
            lastUpdated: new Date().toISOString(),
        };

        log.info('SEO Command Center stats fetched', {
            route: ROUTE,
            adminId: auth.allowed ? auth.user.id : null,
        });

        return success(stats);
    } catch (e) {
        log.error('Failed to fetch SEO stats', { route: ROUTE, error: e });
        return error('Failed to fetch statistics', 500);
    }
}

export const GET = withErrorHandling(GETHandler, { route: ROUTE });
