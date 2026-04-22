import { NextRequest } from 'next/server';

import { requireAdminRole } from '@/app/api/_lib/adminAuth';
import { success, error } from '@/db/drizzle';
import { log } from '@/lib/logger';
import { withErrorHandling } from '@/lib/withErrorHandling';
import { queryGscMobileUsability } from '@/server/integrations/google-search-console/client';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const ROUTE = '/api/admin/seo-command-center/mobile-usability';

async function GETHandler(request: NextRequest) {
    const auth = await requireAdminRole(request);
    if (!auth.allowed) return auth.response;

    const requestId = request.headers.get('x-request-id') ?? undefined;

    try {
        const result = await queryGscMobileUsability(requestId);

        if (!result) {
            return success({
                rows: [],
                configured: false,
                fetchedAt: new Date().toISOString(),
            });
        }

        return success(result);
    } catch (e) {
        log.error('Failed to fetch mobile usability data', { route: ROUTE, error: e });
        return error('Failed to fetch mobile usability data', 500);
    }
}

export const GET = withErrorHandling(GETHandler, { route: ROUTE });
