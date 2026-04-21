import { NextRequest } from 'next/server';
import { methodNotAllowed } from '../_lib/methodNotAllowed';
import { applyCacheControl, CACHE_CONTROL } from '@/lib/cache/policies';
import { getExchangeRates, updateExchangeRates } from '@/server/controllers/exchangeRates';
import { requireExchangeRatesManage } from './auth';
import { withErrorHandling } from '@/lib/withErrorHandling';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

async function GETHandler(request: NextRequest) {
    const refreshRequested = request.nextUrl.searchParams.get('refresh') === 'true';
    if (refreshRequested) {
        const auth = await requireExchangeRatesManage(request);
        if (!auth.allowed) return auth.response;
    }

    const response = await getExchangeRates(request);
    applyCacheControl(response.headers, CACHE_CONTROL.PRIVATE_SHORT_LIVED);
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
