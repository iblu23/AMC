import { NextRequest } from 'next/server';
import { methodNotAllowed } from '../_lib/methodNotAllowed';
import { applyCacheControl, CACHE_CONTROL } from '@/lib/cache/policies';
import { getExchangeRates, updateExchangeRates } from '@/server/controllers/exchangeRates';
import { requireExchangeRatesManage } from './auth';
import { withErrorHandling } from '@/lib/withErrorHandling';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

async function GETHandler(request: NextRequest) {
    const response = await getExchangeRates(request);
    // Apply public FX cache headers only on 200 responses (skip 304 which already has headers).
    if (response.status === 200) {
        applyCacheControl(response.headers, CACHE_CONTROL.PUBLIC_SWR_FX);
    }
    return response;
}

export const GET = withErrorHandling(GETHandler, { route: '/api/exchange-rates' });

async function PUTHandler(request: NextRequest) {
    const auth = await requireExchangeRatesManage(request);
    if (!auth.allowed) return auth.response;

    return updateExchangeRates(request, auth.user);
}

export const PUT = withErrorHandling(PUTHandler, { route: '/api/exchange-rates' });

export const POST = methodNotAllowed('POST');
export const DELETE = methodNotAllowed('DELETE');
