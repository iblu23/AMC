import { NextRequest } from 'next/server';
import { PERMISSIONS, requirePermission } from '../../../auth';
import { patchPatientBooking } from '@/server/controllers/patient';
import { methodNotAllowed } from '../../../../_lib/methodNotAllowed';
export const runtime = 'nodejs';

export const dynamic = 'force-dynamic';

export async function PATCH(
    request: NextRequest,
    { params }: { params: { patientId: string; bookingId: string } }
) {
    const auth = await requirePermission(request, PERMISSIONS.BOOKINGS_MANAGE);
    if (!auth.allowed) return auth.response;
    return patchPatientBooking(request, params.patientId, params.bookingId);
}

export const GET = methodNotAllowed('GET');
export const POST = methodNotAllowed('POST');
export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
