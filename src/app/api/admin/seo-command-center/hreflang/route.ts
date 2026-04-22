import { NextRequest } from 'next/server';

import { requireAdminRole } from '@/app/api/_lib/adminAuth';
import { success, error } from '@/db/drizzle';
import { buildHreflangAuditReport } from '@/lib/hreflangAudit';
import { log } from '@/lib/logger';
import { withErrorHandling } from '@/lib/withErrorHandling';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const ROUTE = '/api/admin/seo-command-center/hreflang';

async function GETHandler(request: NextRequest) {
    const auth = await requireAdminRole(request);
    if (!auth.allowed) return auth.response;

    try {
        const report = await buildHreflangAuditReport();
        return success(report);
    } catch (e) {
        log.error('Failed to build hreflang audit report', { route: ROUTE, error: e });
        return error('Failed to build hreflang audit report', 500);
    }
}

export const GET = withErrorHandling(GETHandler, { route: ROUTE });
