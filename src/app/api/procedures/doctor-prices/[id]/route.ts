import { NextRequest } from 'next/server';
import { requireServicesManage } from '@/app/api/procedures/auth';
import {
    removeProcedureDoctorPrice,
    updateProcedureDoctorPrice,
} from '@/server/controllers/procedureDoctorPrices';
import { methodNotAllowed } from '@/app/api/_lib/methodNotAllowed';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function parseId(value: string) {
    const parsed = Number.parseInt(value, 10);
    return Number.isNaN(parsed) ? null : parsed;
}

export const GET = methodNotAllowed('GET');

export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    const auth = await requireServicesManage(request);
    if (!auth.allowed) return auth.response;

    const { id } = await params;
    const parsedId = parseId(id);

    if (parsedId == null) {
        return Response.json({ success: false, error: 'Invalid doctor price id' }, { status: 400 });
    }

    return updateProcedureDoctorPrice(request, parsedId);
}

export async function DELETE(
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

    return removeProcedureDoctorPrice(parsedId, request);
}

export const POST = methodNotAllowed('POST');
