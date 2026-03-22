import { NextRequest } from 'next/server';
import { PERMISSIONS, requirePermission } from '../auth';
import { getPatient, removePatient, updatePatient } from '@/server/controllers/patient';
import { methodNotAllowed } from '../../_lib/methodNotAllowed';
import { withErrorHandling } from '@/lib/withErrorHandling';
export const runtime = 'nodejs';

export const dynamic = 'force-dynamic';

export const GET = withErrorHandling(
    async (request: NextRequest, { params }: { params: { patientId: string } }) => {
        const auth = await requirePermission(request, PERMISSIONS.BOOKINGS_MANAGE);
        if (!auth.allowed) return auth.response;
        return getPatient(params.patientId);
    },
    {
        route: '/api/patients/[patientId]',
    }
);

export const PUT = withErrorHandling(
    async (request: NextRequest, { params }: { params: { patientId: string } }) => {
        const auth = await requirePermission(request, PERMISSIONS.BOOKINGS_MANAGE);
        if (!auth.allowed) return auth.response;
        return updatePatient(request, params.patientId);
    },
    {
        route: '/api/patients/[patientId]',
    }
);

export const DELETE = withErrorHandling(
    async (request: NextRequest, { params }: { params: { patientId: string } }) => {
        const auth = await requirePermission(request, PERMISSIONS.BOOKINGS_MANAGE);
        if (!auth.allowed) return auth.response;
        return removePatient(params.patientId);
    },
    {
        route: '/api/patients/[patientId]',
    }
);

export const POST = methodNotAllowed('POST');
