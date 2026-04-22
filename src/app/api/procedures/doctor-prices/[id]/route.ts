import { NextRequest } from 'next/server';
import { requireServicesManage } from '@/app/api/procedures/auth';
import {
    deleteProcedureDoctorPrice,
    updateProcedureDoctorPrice,
} from '@/server/controllers/procedureDoctorPrices';
import { methodNotAllowed } from '@/app/api/_lib/methodNotAllowed';
import { withErrorHandling } from '@/lib/withErrorHandling';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function parseId(value: string) {
    const parsed = Number.parseInt(value, 10);
    return Number.isNaN(parsed) ? null : parsed;
}

export const GET = methodNotAllowed('GET');

async function PUTHandler(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    const auth = await requireServicesManage(request);
    if (!auth.allowed) return auth.response;

    const { id } = await params;
    const parsedId = parseId(id);

    if (parsedId == null) {
        return Response.json({ success: false, error: 'Invalid doctor price id' }, { status: 400 });
    }

    return updateProcedureDoctorPrice(request, parsedId);
}

export const PUT = withErrorHandling(PUTHandler, { route: '/api/procedures/doctor-prices/[id]' });

async function DELETEHandler(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    const auth = await requireServicesManage(request);
    if (!auth.allowed) return auth.response;

    const { id } = await params;
    const parsedId = parseId(id);

    if (parsedId == null) {
        return Response.json({ success: false, error: 'Invalid doctor price id' }, { status: 400 });
    }

    return deleteProcedureDoctorPrice(request, parsedId);
}

export const DELETE = withErrorHandling(DELETEHandler, {
    route: '/api/procedures/doctor-prices/[id]',
});

export const POST = methodNotAllowed('POST');
