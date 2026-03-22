import { NextRequest } from 'next/server';
import { PERMISSIONS, requirePermission } from '../auth';
import { getStaffById, removeStaff, updateStaff } from '@/server/controllers/staff';
import { methodNotAllowed } from '../../_lib/methodNotAllowed';
import { withErrorHandling } from '@/lib/withErrorHandling';
export const runtime = 'nodejs';

export const dynamic = 'force-dynamic';

async function GETHandler(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;
    const staffId = Number.parseInt(id, 10);
    return getStaffById(request, staffId);
}

export const GET = withErrorHandling(GETHandler, { route: '/api/staff/[id]' });

async function PUTHandler(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    const auth = await requirePermission(request, PERMISSIONS.STAFF_MANAGE);
    if (!auth.allowed) return auth.response;
    const { id } = await params;
    const staffId = Number.parseInt(id, 10);
    return updateStaff(request, staffId);
}

export const PUT = withErrorHandling(PUTHandler, { route: '/api/staff/[id]' });

async function DELETEHandler(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    const auth = await requirePermission(request, PERMISSIONS.STAFF_MANAGE);
    if (!auth.allowed) return auth.response;
    const { id } = await params;
    const staffId = Number.parseInt(id, 10);
    return removeStaff(staffId);
}

export const DELETE = withErrorHandling(DELETEHandler, { route: '/api/staff/[id]' });

export const POST = methodNotAllowed('POST');
