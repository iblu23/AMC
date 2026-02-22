import { NextRequest } from 'next/server';
import { PERMISSIONS, requirePermission } from './auth';
import { createStaff, listStaff } from '@/server/controllers/staff';
import { methodNotAllowed } from '../_lib/methodNotAllowed';
export const runtime = 'nodejs';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
    return listStaff(request);
}

export async function POST(request: NextRequest) {
    const auth = await requirePermission(request, PERMISSIONS.STAFF_MANAGE);
    if (!auth.allowed) return auth.response;
    return createStaff(request);
}

export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
