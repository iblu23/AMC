import { NextRequest, NextResponse } from 'next/server';
import { withErrorHandling } from '@/lib/withErrorHandling';
import { getSecurityMetrics, getWeeklyReport } from '@/server/security/securityEventAggregator';
import { requireRbacPermission, PERMISSIONS } from '@/app/api/_lib/adminAuth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

async function GETHandler(request: NextRequest) {
    // Requires security:events_read – granted to admin and superadmin
    const auth = await requireRbacPermission(request, PERMISSIONS.SECURITY_EVENTS_READ);
    if (!auth.allowed) return auth.response;

    const url = new URL(request.url);
    const view = url.searchParams.get('view') ?? 'metrics';

    if (view === 'weekly-report') {
        const report = getWeeklyReport();
        return NextResponse.json({ success: true, data: report });
    }

    const metrics = getSecurityMetrics();
    return NextResponse.json({ success: true, data: metrics });
}

export const GET = withErrorHandling(GETHandler, {
    route: '/api/admin/security/events',
});
