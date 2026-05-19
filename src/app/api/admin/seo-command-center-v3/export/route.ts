/**
 * SEO Command Center v3 - Export API
 * 
 * Exports complete SEO configuration for backup/transfer.
 * 
 * @route GET /api/admin/seo-command-center-v3/export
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

const ROUTE = '/api/admin/seo-command-center-v3/export';

async function GETHandler(request: NextRequest) {
    const auth = await requireAdminRole(request);
    if (!auth.allowed) return auth.response;

    try {
        // Fetch all data
        const [schemaStats, hreflangStats] = await Promise.all([
            schemaRegistry.getSchemaStats(),
            hreflangRegistry.getStats(),
        ]);

        // Build export package
        const exportPackage = {
            version: '3.0.0',
            exportedAt: new Date().toISOString(),
            exportedBy: auth.user?.email || 'unknown',
            siteUrl: process.env.NEXT_PUBLIC_SITE_URL || 'https://artmedicalcenter.pl',
            
            // Statistics
            stats: {
                totalSchemas: schemaStats.total,
                activeSchemas: schemaStats.active,
                totalHreflangClusters: hreflangStats.totalClusters,
                completeHreflangClusters: hreflangStats.completeClusters,
            },
            
            // Templates
            schemaTemplates: schemaRegistry.getAllTemplates(),
            
            // Note: Full data export would require fetching all schemas and hreflang configs
            // This is a simplified version - expand as needed
            schemas: [], // Would need to fetch all from DB
            hreflangClusters: [], // Would need to fetch all from DB
            pageOverrides: [], // Would need to fetch all from DB
            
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
