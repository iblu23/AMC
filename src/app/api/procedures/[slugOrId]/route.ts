import { NextRequest } from 'next/server';
import { getProcedure, removeProcedure, updateProcedure } from '@/server/controllers/procedures';
import { methodNotAllowed } from '@/app/api/_lib/methodNotAllowed';
import { requireProceduresManage } from '../auth';
import { withErrorHandling } from '@/lib/withErrorHandling';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

async function GETHandler(
    request: NextRequest,
    { params }: { params: Promise<{ slugOrId: string }> }
) {
    const { slugOrId } = await params;
    return getProcedure(request, slugOrId);
}

export const GET = withErrorHandling(GETHandler, { route: '/api/procedures/[slugOrId]' });

async function PUTHandler(
    request: NextRequest,
    { params }: { params: Promise<{ slugOrId: string }> }
) {
    const auth = await requireProceduresManage(request);
    if (!auth.allowed) return auth.response;
    const { slugOrId } = await params;
    return updateProcedure(request, slugOrId);
}

export const PUT = withErrorHandling(PUTHandler, { route: '/api/procedures/[slugOrId]' });

async function DELETEHandler(
    request: NextRequest,
    { params }: { params: Promise<{ slugOrId: string }> }
) {
    const auth = await requireProceduresManage(request);
    if (!auth.allowed) return auth.response;
    const { slugOrId } = await params;
    return removeProcedure(request, slugOrId);
}

export const DELETE = withErrorHandling(DELETEHandler, { route: '/api/procedures/[slugOrId]' });

export const POST = methodNotAllowed('POST');
