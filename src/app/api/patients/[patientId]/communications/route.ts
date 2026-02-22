import { NextRequest } from 'next/server';
import { PERMISSIONS, requirePermission } from '../../auth';
import { addPatientCommunication, listPatientCommunications } from '@/server/controllers/patient';
import { methodNotAllowed } from '../../../_lib/methodNotAllowed';
export const runtime = 'nodejs';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest, { params }: { params: { patientId: string } }) {
    const auth = await requirePermission(request, PERMISSIONS.BOOKINGS_MANAGE);
    if (!auth.allowed) return auth.response;
    return listPatientCommunications(params.patientId);
}

export async function POST(request: NextRequest, { params }: { params: { patientId: string } }) {
    const auth = await requirePermission(request, PERMISSIONS.BOOKINGS_MANAGE);
    if (!auth.allowed) return auth.response;
    return addPatientCommunication(request, params.patientId, auth.user.id);
}

export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
