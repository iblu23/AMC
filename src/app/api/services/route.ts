import { NextRequest } from 'next/server';
import { listServices, createService } from '@/server/controllers/services';
import { requireServicesManage } from './auth';
import { methodNotAllowed } from '../_lib/methodNotAllowed';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
    return listServices(request);
}

export async function POST(request: NextRequest) {
    const auth = await requireServicesManage(request);
    if (!auth.allowed) return auth.response;
    return createService(request);
}

export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
