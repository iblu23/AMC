import { NextRequest } from 'next/server';
import { getProcedure, removeProcedure, updateProcedure } from '@/server/controllers/procedures';
import { methodNotAllowed } from '@/app/api/_lib/methodNotAllowed';
import { requireProceduresManage } from '../auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(
    request: NextRequest,
    { params }: { params: Promise<{ slugOrId: string }> }
) {
    const { slugOrId } = await params;
    return getProcedure(request, slugOrId);
}

export async function PUT(
    request: NextRequest,
    { params }: { params: Promise<{ slugOrId: string }> }
) {
    const auth = await requireProceduresManage(request);
    if (!auth.allowed) return auth.response;
    const { slugOrId } = await params;
    return updateProcedure(request, slugOrId);
}

export async function DELETE(
    request: NextRequest,
    { params }: { params: Promise<{ slugOrId: string }> }
) {
    const auth = await requireProceduresManage(request);
    if (!auth.allowed) return auth.response;
    const { slugOrId } = await params;
    return removeProcedure(request, slugOrId);
}

export const POST = methodNotAllowed('POST');
