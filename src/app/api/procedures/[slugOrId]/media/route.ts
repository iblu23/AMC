import { NextRequest } from 'next/server';
import { withErrorHandling } from '@/lib/withErrorHandling';
import { methodNotAllowed } from '@/app/api/_lib/methodNotAllowed';
import { requireProceduresManage } from '../../auth';
import {
    listProcedureMediaController,
    uploadProcedureMediaController,
} from '@/server/controllers/procedureMedia';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

async function GETHandler(
    request: NextRequest,
    { params }: { params: Promise<{ slugOrId: string }> }
) {
    const { slugOrId } = await params;
    return listProcedureMediaController(request, slugOrId);
}

export const GET = withErrorHandling(GETHandler, { route: '/api/procedures/[slugOrId]/media' });

async function POSTHandler(
    request: NextRequest,
    { params }: { params: Promise<{ slugOrId: string }> }
) {
    const auth = await requireProceduresManage(request);
    if (!auth.allowed) return auth.response;

    const { slugOrId } = await params;
    return uploadProcedureMediaController(request, slugOrId);
}

export const POST = withErrorHandling(POSTHandler, { route: '/api/procedures/[slugOrId]/media' });

export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
