import { NextRequest } from 'next/server';
import { requireServicesManage } from '@/app/api/procedures/auth';
import {
    createProcedureDoctorPrice,
    listProcedureDoctorPrices,
} from '@/server/controllers/procedureDoctorPrices';
import { methodNotAllowed } from '@/app/api/_lib/methodNotAllowed';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
    const auth = await requireServicesManage(request);
    if (!auth.allowed) return auth.response;

    return listProcedureDoctorPrices(request);
}

export async function POST(request: NextRequest) {
    const auth = await requireServicesManage(request);
    if (!auth.allowed) return auth.response;

    return createProcedureDoctorPrice(request);
}

export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
