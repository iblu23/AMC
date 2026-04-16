import { NextRequest } from 'next/server';
import { withErrorHandling } from '@/lib/withErrorHandling';
import { methodNotAllowed } from '@/app/api/_lib/methodNotAllowed';
import { requireProceduresManage } from '../../../../auth';
import { initiateProcedureMediaUploadController } from '@/server/controllers/procedureMedia';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

async function POSTHandler(
    request: NextRequest,
    { params }: { params: Promise<{ slugOrId: string }> }
) {
    const auth = await requireProceduresManage(request);
    if (!auth.allowed) return auth.response;

    const { slugOrId } = await params;
    return initiateProcedureMediaUploadController(request, slugOrId);
}

export const POST = withErrorHandling(POSTHandler, {
    route: '/api/procedures/[slugOrId]/media/uploads/initiate',
});

export const GET = methodNotAllowed('GET');
export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
