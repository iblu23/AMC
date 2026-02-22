import { NextRequest } from 'next/server';
import { getProceduresHandler } from '@/domains/procedures/api/handlers';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
    return getProceduresHandler(request);
}
