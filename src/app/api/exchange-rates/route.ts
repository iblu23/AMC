import { NextRequest } from 'next/server';
import { methodNotAllowed } from '../_lib/methodNotAllowed';
import { applyCacheControl, CACHE_CONTROL } from '@/lib/cache/policies';
import { getExchangeRates } from '@/server/controllers/exchangeRates';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
    const response = await getExchangeRates(request);
    applyCacheControl(response.headers, CACHE_CONTROL.SEMI_DYNAMIC_SWR);
    return response;
}

export const PUT = methodNotAllowed('PUT');

export const POST = methodNotAllowed('POST');
export const DELETE = methodNotAllowed('DELETE');
