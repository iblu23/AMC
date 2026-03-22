import { NextRequest } from 'next/server';
import { deleteProcedureStep, updateProcedureStep } from '@/server/controllers/procedures';
import { methodNotAllowed } from '../../../../_lib/methodNotAllowed';
import { requireProceduresManage } from '../../../auth';
import { withErrorHandling } from '@/lib/withErrorHandling';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

async function PUTHandler(
    request: NextRequest,
    { params }: { params: Promise<{ slugOrId: string; stepId: string }> }
) {
    const auth = await requireProceduresManage(request);
    if (!auth.allowed) return auth.response;
    const { slugOrId, stepId } = await params;
    return updateProcedureStep(request, slugOrId, stepId);
}

export const PUT = withErrorHandling(PUTHandler, { route: '/api/procedures/[slugOrId]/steps/[stepId]' });

async function DELETEHandler(
    request: NextRequest,
    { params }: { params: Promise<{ slugOrId: string; stepId: string }> }
) {
    const auth = await requireProceduresManage(request);
    if (!auth.allowed) return auth.response;
    const { slugOrId, stepId } = await params;
    return deleteProcedureStep(request, slugOrId, stepId);
}

export const DELETE = withErrorHandling(DELETEHandler, { route: '/api/procedures/[slugOrId]/steps/[stepId]' });

export const GET = methodNotAllowed('GET');
export const POST = methodNotAllowed('POST');
