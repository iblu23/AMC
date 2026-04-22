import { NextRequest } from 'next/server';

import { requireAdminRole } from '@/app/api/_lib/adminAuth';
import { success, error } from '@/db/drizzle';
import { buildRedirectAuditReport } from '@/lib/redirectAudit';
import { log } from '@/lib/logger';
import { withErrorHandling } from '@/lib/withErrorHandling';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const ROUTE = '/api/admin/seo-command-center/redirect-audit';

async function GETHandler(request: NextRequest) {
    const auth = await requireAdminRole(request);
    if (!auth.allowed) return auth.response;

    try {
        const report = await buildRedirectAuditReport();
        return success(report);
    } catch (e) {
        log.error('Failed to build redirect audit report', { route: ROUTE, error: e });
        return error('Failed to build redirect audit report', 500);
    }
}

export const GET = withErrorHandling(GETHandler, { route: ROUTE });
