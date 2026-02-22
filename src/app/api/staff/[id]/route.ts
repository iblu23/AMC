import { NextRequest } from 'next/server';
import { PERMISSIONS, requirePermission } from '../auth';
import { getStaffById, removeStaff, updateStaff } from '@/server/controllers/staff';
import { methodNotAllowed } from '../../_lib/methodNotAllowed';
export const runtime = 'nodejs';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;
    const staffId = Number.parseInt(id, 10);
    return getStaffById(request, staffId);
}

export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    const auth = await requirePermission(request, PERMISSIONS.STAFF_MANAGE);
    if (!auth.allowed) return auth.response;
    const { id } = await params;
    const staffId = Number.parseInt(id, 10);
    return updateStaff(request, staffId);
}

export async function DELETE(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    const auth = await requirePermission(request, PERMISSIONS.STAFF_MANAGE);
    if (!auth.allowed) return auth.response;
    const { id } = await params;
    const staffId = Number.parseInt(id, 10);
    return removeStaff(staffId);
}

export const POST = methodNotAllowed('POST');
