import { NextRequest } from 'next/server';
import { createProcedure, listProcedures } from '@/server/controllers/procedures';
import { requireProceduresManage } from './auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
    return listProcedures(request);
}

export async function POST(request: NextRequest) {
    const auth = await requireProceduresManage(request);
    if (!auth.allowed) return auth.response;
    return createProcedure(request);
}
