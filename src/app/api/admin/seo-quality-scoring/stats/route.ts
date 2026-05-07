/**
 * GET /api/admin/seo-quality-scoring/stats
 *
 * Get quality scoring statistics and dashboard metrics
 * Admin only.
 */

import { NextRequest } from 'next/server';
import { requireAdminRole } from '@/app/api/_lib/adminAuth';
import { withErrorHandling } from '@/lib/withErrorHandling';
import { success } from '@/db/drizzle';
import { getScoringStats } from '@/server/services/seoScoringJobQueue';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const ROUTE = '/api/admin/seo-quality-scoring/stats';

async function GETHandler(request: NextRequest) {
    const auth = await requireAdminRole(request);
    if (!auth.allowed) return auth.response;

    const stats = await getScoringStats();
    return success({ stats });
}

export const GET = withErrorHandling(GETHandler, { route: ROUTE });
