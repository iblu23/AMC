import { NextRequest } from 'next/server';
import { PERMISSIONS, requirePermission } from '../auth';
import { getPatient, removePatient, updatePatient } from '@/server/controllers/patient';
import { methodNotAllowed } from '../../_lib/methodNotAllowed';
export const runtime = 'nodejs';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest, { params }: { params: { patientId: string } }) {
    const auth = await requirePermission(request, PERMISSIONS.BOOKINGS_MANAGE);
    if (!auth.allowed) return auth.response;
    return getPatient(params.patientId);
}

export async function PUT(request: NextRequest, { params }: { params: { patientId: string } }) {
    const auth = await requirePermission(request, PERMISSIONS.BOOKINGS_MANAGE);
    if (!auth.allowed) return auth.response;
    return updatePatient(request, params.patientId);
}

export async function DELETE(request: NextRequest, { params }: { params: { patientId: string } }) {
    const auth = await requirePermission(request, PERMISSIONS.BOOKINGS_MANAGE);
    if (!auth.allowed) return auth.response;
    return removePatient(params.patientId);
}

export const POST = methodNotAllowed('POST');
