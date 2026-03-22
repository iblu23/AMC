import { NextRequest } from 'next/server';
import { PERMISSIONS, requirePermission } from './auth';
import { createPatient, listPatients } from '@/server/controllers/patient';
import { methodNotAllowed } from '../_lib/methodNotAllowed';
import { withErrorHandling } from '@/lib/withErrorHandling';
export const runtime = 'nodejs';

export const dynamic = 'force-dynamic';

export const GET = withErrorHandling(
    async (request: NextRequest) => {
        const auth = await requirePermission(request, PERMISSIONS.BOOKINGS_MANAGE);
        if (!auth.allowed) return auth.response;
        return listPatients(request);
    },
    {
        route: '/api/patients',
    }
);

export const POST = withErrorHandling(
    async (request: NextRequest) => {
        const auth = await requirePermission(request, PERMISSIONS.BOOKINGS_MANAGE);
        if (!auth.allowed) return auth.response;
        return createPatient(request);
    },
    {
        route: '/api/patients',
    }
);

export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
