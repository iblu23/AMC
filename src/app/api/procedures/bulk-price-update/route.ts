import { NextRequest } from 'next/server';
import { bulkUpdateProcedurePrices } from '@/server/controllers/procedures';
import { methodNotAllowed } from '../../_lib/methodNotAllowed';
import { requireProceduresManage } from '../auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function PATCH(request: NextRequest) {
    const auth = await requireProceduresManage(request);
    if (!auth.allowed) return auth.response;
    return bulkUpdateProcedurePrices(request);
}

export const GET = methodNotAllowed('GET');
export const POST = methodNotAllowed('POST');
export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
