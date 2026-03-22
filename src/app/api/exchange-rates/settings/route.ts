import { NextRequest } from 'next/server';
import { methodNotAllowed } from '@/app/api/_lib/methodNotAllowed';
import { applyCacheControl, CACHE_CONTROL } from '@/lib/cache/policies';
import {
    getExchangeRateSettingsController,
    updateExchangeRateSettingsController,
} from '@/server/controllers/exchangeRateSettings';
import { requireExchangeRatesManage } from '../auth';
import { withErrorHandling } from '@/lib/withErrorHandling';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

async function GETHandler() {
    const response = await getExchangeRateSettingsController();
    applyCacheControl(response.headers, CACHE_CONTROL.SEMI_DYNAMIC_SWR);
    return response;
}

export const GET = withErrorHandling(GETHandler, { route: '/api/exchange-rates/settings' });

async function PUTHandler(request: NextRequest) {
    const auth = await requireExchangeRatesManage(request);
    if (!auth.allowed) return auth.response;

    return updateExchangeRateSettingsController(request, auth.user);
}

export const PUT = withErrorHandling(PUTHandler, { route: '/api/exchange-rates/settings' });

export const POST = methodNotAllowed('POST');
export const DELETE = methodNotAllowed('DELETE');
