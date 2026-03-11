import { NextRequest } from 'next/server';
import { saveProcedureStepsBulk } from '@/server/controllers/procedures';
import { methodNotAllowed } from '../../../../_lib/methodNotAllowed';
import { requireProceduresManage } from '../../../auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function PUT(
    request: NextRequest,
    { params }: { params: Promise<{ slugOrId: string }> }
) {
    const auth = await requireProceduresManage(request);
    if (!auth.allowed) return auth.response;
    const { slugOrId } = await params;
    return saveProcedureStepsBulk(request, slugOrId);
}

export const GET = methodNotAllowed('GET');
export const POST = methodNotAllowed('POST');
export const DELETE = methodNotAllowed('DELETE');
