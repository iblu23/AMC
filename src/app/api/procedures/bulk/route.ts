import { NextRequest } from 'next/server';
import { deleteProceduresBulk } from '@/server/controllers/procedures';
import { methodNotAllowed } from '../../_lib/methodNotAllowed';
import { requireProceduresManage } from '../auth';
import { withErrorHandling } from '@/lib/withErrorHandling';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

async function DELETEHandler(request: NextRequest) {
    const auth = await requireProceduresManage(request);
    if (!auth.allowed) return auth.response;
    return deleteProceduresBulk(request);
}

export const DELETE = withErrorHandling(DELETEHandler, { route: '/api/procedures/bulk' });

export const GET = methodNotAllowed('GET');
export const POST = methodNotAllowed('POST');
export const PUT = methodNotAllowed('PUT');
