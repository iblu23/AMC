import { NextRequest } from 'next/server';
import { PERMISSIONS, requirePermission } from '../../auth';
import { sendPatientEmail } from '@/server/controllers/patient';
import { methodNotAllowed } from '../../../_lib/methodNotAllowed';
import { withErrorHandling } from '@/lib/withErrorHandling';
export const runtime = 'nodejs';

export const dynamic = 'force-dynamic';

export const POST = withErrorHandling(
    async (request: NextRequest, { params }: { params: { patientId: string } }) => {
        const auth = await requirePermission(request, PERMISSIONS.BOOKINGS_MANAGE);
        if (!auth.allowed) return auth.response;
        return sendPatientEmail(request, params.patientId, auth.user.id);
    },
    {
        route: '/api/patients/[patientId]/send-email',
    }
);

export const GET = methodNotAllowed('GET');
export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
