/**
 * GET /api/admin/sitemap-intelligence/shards
 *
 * List sitemap shards with health metrics
 * Admin only.
 */

import { NextRequest } from 'next/server';
import { requireAdminRole } from '@/app/api/_lib/adminAuth';
import { withErrorHandling } from '@/lib/withErrorHandling';
import { success, error } from '@/db/drizzle';
import { getShards, getShardDetail } from '@/server/services/sitemapIntelligenceService';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const ROUTE = '/api/admin/sitemap-intelligence/shards';

async function GETHandler(request: NextRequest) {
    const auth = await requireAdminRole(request);
    if (!auth.allowed) return auth.response;

    const { searchParams } = new URL(request.url);
    const type = searchParams.get('type') || undefined;
    const locale = searchParams.get('locale') || undefined;
    const status = searchParams.get('status') || undefined;
    const shardId = searchParams.get('shardId') || undefined;
    const includeUrls = searchParams.get('includeUrls') === 'true';

    try {
        // Get single shard detail if shardId provided
        if (shardId) {
            const shard = await getShardDetail(shardId, includeUrls);
            if (!shard) {
                return error('Shard not found', 404);
            }
            return success({ shard });
        }

        // List shards
        const shards = await getShards({
            type,
            locale,
            status,
            limit: parseInt(searchParams.get('limit') || '50', 10),
            offset: parseInt(searchParams.get('offset') || '0', 10),
        });

        return success({ shards });
    } catch (e) {
        const errorMessage = e instanceof Error ? e.message : String(e);
        return error(errorMessage, 500);
    }
}

export const GET = withErrorHandling(GETHandler, { route: ROUTE });
