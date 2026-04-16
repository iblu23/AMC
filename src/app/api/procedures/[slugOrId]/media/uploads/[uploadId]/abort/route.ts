import { NextRequest } from 'next/server';
import { withErrorHandling } from '@/lib/withErrorHandling';
import { methodNotAllowed } from '@/app/api/_lib/methodNotAllowed';
import { requireProceduresManage } from '../../../../../auth';
import { abortProcedureMediaUploadController } from '@/server/controllers/procedureMedia';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

async function POSTHandler(
    request: NextRequest,
    { params }: { params: Promise<{ uploadId: string }> }
) {
    const auth = await requireProceduresManage(request);
    if (!auth.allowed) return auth.response;

    const { uploadId } = await params;
    return abortProcedureMediaUploadController(request, uploadId);
}

export const POST = withErrorHandling(POSTHandler, {
    route: '/api/procedures/[slugOrId]/media/uploads/[uploadId]/abort',
});

export const GET = methodNotAllowed('GET');
export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
