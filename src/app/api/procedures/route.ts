import { NextRequest } from 'next/server';
import { getProceduresHandler } from '@/domains/procedures/api/handlers';
import { methodNotAllowed } from '../_lib/methodNotAllowed';
export const runtime = 'nodejs';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
    return getProceduresHandler(request);
}

export const POST = methodNotAllowed('POST');
export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
