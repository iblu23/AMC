import { NextRequest } from 'next/server';
import { methodNotAllowed } from '@/app/api/_lib/methodNotAllowed';
import { applyCacheControl, CACHE_CONTROL } from '@/lib/cache/policies';
import {
    getExchangeRateSettingsController,
    updateExchangeRateSettingsController,
} from '@/server/controllers/exchangeRateSettings';
import { requireExchangeRatesManage } from '../auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
    const response = await getExchangeRateSettingsController();
    applyCacheControl(response.headers, CACHE_CONTROL.SEMI_DYNAMIC_SWR);
    return response;
}

export async function PUT(request: NextRequest) {
    const auth = await requireExchangeRatesManage(request);
    if (!auth.allowed) return auth.response;

    return updateExchangeRateSettingsController(request, auth.user);
}

export const POST = methodNotAllowed('POST');
export const DELETE = methodNotAllowed('DELETE');
