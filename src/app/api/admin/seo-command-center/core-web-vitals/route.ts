import { NextRequest } from 'next/server';

import { requireAdminRole } from '@/app/api/_lib/adminAuth';
import { success, error } from '@/db/drizzle';
import { log } from '@/lib/logger';
import { withErrorHandling } from '@/lib/withErrorHandling';
import { isCruxConfigured, queryCruxData } from '@/server/integrations/crux/client';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const ROUTE = '/api/admin/seo-command-center/core-web-vitals';

async function GETHandler(request: NextRequest) {
    const auth = await requireAdminRole(request);
    if (!auth.allowed) return auth.response;

    const requestId = request.headers.get('x-request-id') ?? undefined;

    try {
        const cruxResult = await queryCruxData(requestId);

        return success({
            origin: cruxResult?.origin ?? null,
            pages: cruxResult?.pages ?? [],
            configured: isCruxConfigured(),
            fetchedAt: cruxResult?.fetchedAt ?? new Date().toISOString(),
        });
    } catch (e) {
        log.error('Failed to fetch Core Web Vitals', { route: ROUTE, error: e });
        return error('Failed to fetch Core Web Vitals data', 500);
    }
}

export const GET = withErrorHandling(GETHandler, { route: ROUTE });
