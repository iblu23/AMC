/**
 * SEO Command Center v3 - Export API
 * 
 * Exports complete SEO configuration for backup/transfer.
 * 
 * @route GET /api/admin/seo-command-center-v3/export
 */

import { NextRequest } from 'next/server';
import { requireAdminRole } from '@/app/api/_lib/adminAuth';
import { db, success, error } from '@/db/drizzle';
import { schemaRegistry } from '@/features/seo/services/schemaRegistry';
import { hreflangRegistry } from '@/features/seo/services/hreflangRegistry';
import { log } from '@/lib/logger';
import { withErrorHandling } from '@/lib/withErrorHandling';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const ROUTE = '/api/admin/seo-command-center-v3/export';

async function GETHandler(request: NextRequest) {
    const auth = await requireAdminRole(request);
    if (!auth.allowed) return auth.response;

    try {
        const [schemaStats, hreflangStats, hreflangClusters, overrides] = await Promise.all([
            schemaRegistry.getSchemaStats(),
            hreflangRegistry.getStats(),
            hreflangRegistry.getAllClusters(),
            db.query.pageSeoOverrides.findMany(),
        ]);

        const exportPackage = {
            version: '3.0.0',
            exportedAt: new Date().toISOString(),
            exportedBy: auth.user?.email || 'unknown',
            siteUrl: process.env.NEXT_PUBLIC_SITE_URL || 'https://artmedicalcenter.pl',
            stats: {
                totalSchemas: schemaStats.total,
                activeSchemas: schemaStats.active,
                totalHreflangClusters: hreflangStats.totalClusters,
                completeHreflangClusters: hreflangStats.completeClusters,
            },
            schemaTemplates: schemaRegistry.getAllTemplates(),
            schemas: [],
            hreflangClusters,
            pageOverrides: overrides.map((o) => ({
                pageKey: o.pageKey,
                locale: o.locale,
                titleTag: o.titleTag,
                metaDescription: o.metaDescription,
                canonicalUrl: o.canonicalUrl,
                metaRobots: o.metaRobots,
                ogTitle: o.ogTitle,
                ogDescription: o.ogDescription,
                ogImageUrl: o.ogImageUrl,
                seoScore: o.seoScore,
                createdAt: o.createdAt?.toISOString(),
                updatedAt: o.updatedAt?.toISOString(),
            })),
            metadata: {
                description: 'SEO Command Center v3 Configuration Export',
                includeHistory: false,
                compressed: false,
            },
        };

        log.info('SEO configuration exported', {
            route: ROUTE,
            adminId: auth.user?.id,
        });

        return success(exportPackage);
    } catch (e) {
        log.error('Failed to export', { route: ROUTE, error: e });
        return error('Failed to export', 500);
    }
}


export const GET = withErrorHandling(GETHandler, { route: ROUTE });
