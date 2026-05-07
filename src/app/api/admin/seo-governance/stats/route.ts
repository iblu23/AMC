/**
 * GET /api/admin/seo-governance/stats
 *
 * Get governance system statistics and dashboard data
 * Admin only.
 */

import { NextRequest } from 'next/server';
import { requireAdminRole } from '@/app/api/_lib/adminAuth';
import { withErrorHandling } from '@/lib/withErrorHandling';
import { success } from '@/db/drizzle';
import { getGovernanceStats } from '@/server/services/seoGovernanceEngine';
import { query } from '@/db/drizzle';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const ROUTE = '/api/admin/seo-governance/stats';

async function GETHandler(request: NextRequest) {
    const auth = await requireAdminRole(request);
    if (!auth.allowed) return auth.response;

    const stats = await getGovernanceStats();

    // Get dashboard view data
    const { rows: [dashboard] } = await query(`
        SELECT * FROM seo_governance_dashboard
    `);

    // Get bloat monitor data
    const { rows: bloatData } = await query(`
        SELECT * FROM seo_index_bloat_monitor
    `);

    return success({
        stats,
        dashboard,
        bloatMonitor: bloatData,
    });
}

export const GET = withErrorHandling(GETHandler, { route: ROUTE });
