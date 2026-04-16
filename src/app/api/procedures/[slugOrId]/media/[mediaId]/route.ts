import { NextRequest } from 'next/server';
import { withErrorHandling } from '@/lib/withErrorHandling';
import { methodNotAllowed } from '@/app/api/_lib/methodNotAllowed';
import { requireProceduresManage } from '../../../auth';
import {
    deleteProcedureMediaController,
    replaceProcedureMediaController,
} from '@/server/controllers/procedureMedia';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

async function PUTHandler(
    request: NextRequest,
    { params }: { params: Promise<{ slugOrId: string; mediaId: string }> }
) {
    const auth = await requireProceduresManage(request);
    if (!auth.allowed) return auth.response;

    const { slugOrId, mediaId } = await params;
    return replaceProcedureMediaController(request, slugOrId, mediaId);
}

export const PUT = withErrorHandling(PUTHandler, {
    route: '/api/procedures/[slugOrId]/media/[mediaId]',
});

async function DELETEHandler(
    request: NextRequest,
    { params }: { params: Promise<{ mediaId: string }> }
) {
    const auth = await requireProceduresManage(request);
    if (!auth.allowed) return auth.response;

    const { mediaId } = await params;
    return deleteProcedureMediaController(mediaId, request);
}

export const DELETE = withErrorHandling(DELETEHandler, {
    route: '/api/procedures/[slugOrId]/media/[mediaId]',
});

export const GET = methodNotAllowed('GET');
export const POST = methodNotAllowed('POST');
