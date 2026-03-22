import { NextRequest } from 'next/server';
import { reorderProcedureSteps } from '@/server/controllers/procedures';
import { methodNotAllowed } from '../../../../_lib/methodNotAllowed';
import { requireProceduresManage } from '../../../auth';
import { withErrorHandling } from '@/lib/withErrorHandling';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

async function PATCHHandler(
    request: NextRequest,
    { params }: { params: Promise<{ slugOrId: string }> }
) {
    const auth = await requireProceduresManage(request);
    if (!auth.allowed) return auth.response;
    const { slugOrId } = await params;
    return reorderProcedureSteps(request, slugOrId);
}

export const PATCH = withErrorHandling(PATCHHandler, { route: '/api/procedures/[slugOrId]/steps/reorder' });

export const GET = methodNotAllowed('GET');
export const POST = methodNotAllowed('POST');
export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
