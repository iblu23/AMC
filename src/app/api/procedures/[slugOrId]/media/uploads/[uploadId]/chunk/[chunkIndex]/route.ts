import { NextRequest } from 'next/server';
import { withErrorHandling } from '@/lib/withErrorHandling';
import { methodNotAllowed } from '@/app/api/_lib/methodNotAllowed';
import { requireProceduresManage } from '../../../../../../auth';
import { uploadProcedureMediaChunkController } from '@/server/controllers/procedureMedia';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

async function PUTHandler(
    request: NextRequest,
    { params }: { params: Promise<{ uploadId: string; chunkIndex: string }> }
) {
    const auth = await requireProceduresManage(request);
    if (!auth.allowed) return auth.response;

    const { uploadId, chunkIndex } = await params;
    return uploadProcedureMediaChunkController(request, uploadId, chunkIndex);
}

export const PUT = withErrorHandling(PUTHandler, {
    route: '/api/procedures/[slugOrId]/media/uploads/[uploadId]/chunk/[chunkIndex]',
});

export const GET = methodNotAllowed('GET');
export const POST = methodNotAllowed('POST');
export const DELETE = methodNotAllowed('DELETE');
