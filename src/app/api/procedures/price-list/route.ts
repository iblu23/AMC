import { NextRequest } from 'next/server';
import { listProcedurePriceList } from '@/server/controllers/procedures';
import { methodNotAllowed } from '../../_lib/methodNotAllowed';
import { applyCacheControl, CACHE_CONTROL } from '@/lib/cache/policies';
export const runtime = 'nodejs';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
    const response = await listProcedurePriceList(request);
    applyCacheControl(response.headers, CACHE_CONTROL.PRIVATE_SHORT_LIVED, 'Accept-Language');
    return response;
}

export const POST = methodNotAllowed('POST');
export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
