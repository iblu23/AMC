import { NextRequest } from 'next/server';
import { applyCacheControl, CACHE_CONTROL } from '@/lib/cache/policies';
import { getExchangeRates, updateExchangeRates } from '@/server/controllers/exchangeRates';
import { requireExchangeRatesManage } from './auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
    const response = await getExchangeRates(request);
    applyCacheControl(response.headers, CACHE_CONTROL.SEMI_DYNAMIC_SWR);
    return response;
}

export async function PUT(request: NextRequest) {
    // Require admin authentication
    const authResult = await requireExchangeRatesManage(request);
    if (authResult) {
        return authResult;
    }

    const response = await updateExchangeRates(request);
    applyCacheControl(response.headers, CACHE_CONTROL.PRIVATE_SHORT_LIVED);
    return response;
}
