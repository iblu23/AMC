import { NextRequest } from 'next/server';
import { importProcedures } from '@/server/controllers/procedures';
import { withErrorHandling } from '@/lib/withErrorHandling';
import { requireProceduresManage } from '@/app/api/procedures/auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

async function POSTHandler(request: NextRequest) {
    const auth = await requireProceduresManage(request);
    if (!auth.allowed) return auth.response;
    return importProcedures(request);
}

export const POST = withErrorHandling(POSTHandler, { route: '/api/procedures/import' });
