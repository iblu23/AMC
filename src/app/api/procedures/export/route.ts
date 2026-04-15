import { NextRequest } from 'next/server';
import { exportProcedures } from '@/server/controllers/procedures';
import { withErrorHandling } from '@/lib/withErrorHandling';
import { requireProceduresManage } from '@/app/api/procedures/auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

async function GETHandler(request: NextRequest) {
    const auth = await requireProceduresManage(request);
    if (!auth.allowed) return auth.response;
    return exportProcedures(request);
}

export const GET = withErrorHandling(GETHandler, { route: '/api/procedures/export' });
