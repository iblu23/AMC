import { NextRequest } from 'next/server';
import { createProcedure, listProcedures } from '@/server/controllers/procedures';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
    return listProcedures(request);
}

export async function POST(request: NextRequest) {
    return createProcedure(request);
}
