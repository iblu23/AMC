import { NextRequest } from 'next/server';
import { deleteProcedureStep, updateProcedureStep } from '@/server/controllers/procedures';
import { methodNotAllowed } from '../../../../_lib/methodNotAllowed';
import { requireProceduresManage } from '../../../auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function PUT(
    request: NextRequest,
    { params }: { params: Promise<{ slugOrId: string; stepId: string }> }
) {
    const auth = await requireProceduresManage(request);
    if (!auth.allowed) return auth.response;
    const { slugOrId, stepId } = await params;
    return updateProcedureStep(request, slugOrId, stepId);
}

export async function DELETE(
    request: NextRequest,
    { params }: { params: Promise<{ slugOrId: string; stepId: string }> }
) {
    const auth = await requireProceduresManage(request);
    if (!auth.allowed) return auth.response;
    const { slugOrId, stepId } = await params;
    return deleteProcedureStep(request, slugOrId, stepId);
}

export const GET = methodNotAllowed('GET');
export const POST = methodNotAllowed('POST');
