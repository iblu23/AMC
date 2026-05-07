/**
 * GET /api/admin/sitemap-intelligence/balance
 *
 * Analyze shard distribution and get rebalancing recommendations
 * Admin only.
 */

import { NextRequest } from 'next/server';
import { requireAdminRole } from '@/app/api/_lib/adminAuth';
import { withErrorHandling } from '@/lib/withErrorHandling';
import { success } from '@/db/drizzle';
import { analyzeShardBalance } from '@/server/services/sitemapIntelligenceService';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const ROUTE = '/api/admin/sitemap-intelligence/balance';

async function GETHandler(request: NextRequest) {
    const auth = await requireAdminRole(request);
    if (!auth.allowed) return auth.response;

    const analysis = await analyzeShardBalance();

    return success({ analysis });
}

export const GET = withErrorHandling(GETHandler, { route: ROUTE });
