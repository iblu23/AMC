import { NextRequest } from 'next/server';
import { PERMISSIONS, requirePermission } from '../../auth';
import { addPatientBooking, listPatientBookings } from '@/server/controllers/patient';
import { methodNotAllowed } from '../../../_lib/methodNotAllowed';
import { withErrorHandling } from '@/lib/withErrorHandling';
export const runtime = 'nodejs';

export const dynamic = 'force-dynamic';

export const GET = withErrorHandling(
    async (request: NextRequest, { params }: { params: { patientId: string } }) => {
        const auth = await requirePermission(request, PERMISSIONS.BOOKINGS_MANAGE);
        if (!auth.allowed) return auth.response;
        return listPatientBookings(params.patientId);
    },
    {
        route: '/api/patients/[patientId]/bookings',
    }
);

export const POST = withErrorHandling(
    async (request: NextRequest, { params }: { params: { patientId: string } }) => {
        const auth = await requirePermission(request, PERMISSIONS.BOOKINGS_MANAGE);
        if (!auth.allowed) return auth.response;
        return addPatientBooking(request, params.patientId);
    },
    {
        route: '/api/patients/[patientId]/bookings',
    }
);

export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
