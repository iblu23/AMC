import { NextRequest } from 'next/server';
import { withErrorHandling } from '@/lib/withErrorHandling';
import { methodNotAllowed } from '@/app/api/_lib/methodNotAllowed';
import { requireProceduresManage } from '../../../../../auth';
import { completeProcedureMediaUploadController } from '@/server/controllers/procedureMedia';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

async function POSTHandler(
    request: NextRequest,
    { params }: { params: Promise<{ uploadId: string }> }
) {
    const auth = await requireProceduresManage(request);
    if (!auth.allowed) return auth.response;

    const { uploadId } = await params;
    return completeProcedureMediaUploadController(request, uploadId);
}

export const POST = withErrorHandling(POSTHandler, {
    route: '/api/procedures/[slugOrId]/media/uploads/[uploadId]/complete',
});

export const GET = methodNotAllowed('GET');
export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
