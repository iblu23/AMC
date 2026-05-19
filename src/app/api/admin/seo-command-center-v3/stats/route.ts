/**
 * SEO Command Center v3 - Stats API
 * 
 * Returns aggregated statistics for the SEO Command Center dashboard.
 * 
 * @route GET /api/admin/seo-command-center-v3/stats
 */

import { NextRequest } from 'next/server';
import { requireAdminRole } from '@/app/api/_lib/adminAuth';
import { db, success, error } from '@/db/drizzle';
import { pageSeoOverrides, seoLinkIssues } from '@/db/schema';
import { sql } from 'drizzle-orm';
import { schemaRegistry } from '@/features/seo/services/schemaRegistry';
import { hreflangRegistry } from '@/features/seo/services/hreflangRegistry';
import { log } from '@/lib/logger';
import { withErrorHandling } from '@/lib/withErrorHandling';
import { PAGE_SEO_KEYS, PAGE_SEO_LOCALES } from '@/lib/pageSeoOverrides';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const ROUTE = '/api/admin/seo-command-center-v3/stats';

async function GETHandler(request: NextRequest) {
    const auth = await requireAdminRole(request);
    if (!auth.allowed) return auth.response;

    try {
        const [schemaStats, hreflangStats, overrideCounts, linkIssueCount] = await Promise.all([
            schemaRegistry.getSchemaStats(),
            hreflangRegistry.getStats(),
            db
                .select({
                    total: sql<number>`count(*)::int`,
                    avgScore: sql<number>`coalesce(avg(${pageSeoOverrides.seoScore}), 0)::int`,
                })
                .from(pageSeoOverrides)
                .then((rows) => rows[0] ?? { total: 0, avgScore: 0 }),
            db
                .select({ count: sql<number>`count(*)::int` })
                .from(seoLinkIssues)
                .where(sql`${seoLinkIssues.isResolved} = 0`)
                .then((rows) => rows[0]?.count ?? 0)
                .catch(() => 0),
        ]);

        const totalPages = PAGE_SEO_KEYS.length * PAGE_SEO_LOCALES.length;

        const stats = {
            totalPages,
            pagesWithOverrides: overrideCounts.total,
            totalSchemas: schemaStats.total,
            activeSchemas: schemaStats.active,
            totalHreflangClusters: hreflangStats.totalClusters,
            completeHreflangClusters: hreflangStats.completeClusters,
            averageSeoScore: overrideCounts.avgScore,
            criticalIssuesCount: linkIssueCount,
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
