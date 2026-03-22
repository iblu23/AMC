import { NextRequest } from 'next/server';
import { requireServicesManage } from '@/app/api/procedures/auth';
import {
    createProcedureDoctorPrice,
    listProcedureDoctorPrices,
} from '@/server/controllers/procedureDoctorPrices';
import { methodNotAllowed } from '@/app/api/_lib/methodNotAllowed';
import { withErrorHandling } from '@/lib/withErrorHandling';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

async function GETHandler(request: NextRequest) {
    const auth = await requireServicesManage(request);
    if (!auth.allowed) return auth.response;

    return listProcedureDoctorPrices(request);
}

export const GET = withErrorHandling(GETHandler, { route: '/api/procedures/doctor-prices' });

async function POSTHandler(request: NextRequest) {
    const auth = await requireServicesManage(request);
    if (!auth.allowed) return auth.response;

    return createProcedureDoctorPrice(request);
}

export const POST = withErrorHandling(POSTHandler, { route: '/api/procedures/doctor-prices' });

export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
