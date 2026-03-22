import { NextRequest } from 'next/server';
import { applyCacheControl, CACHE_CONTROL } from '@/lib/cache/policies';
import { methodNotAllowed } from '@/app/api/_lib/methodNotAllowed';
import {
    getCurrencyPreferenceController,
    updateCurrencyPreferenceController,
} from '@/server/controllers/currencyPreference';
import { withErrorHandling } from '@/lib/withErrorHandling';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

async function GETHandler(request: NextRequest) {
    const response = await getCurrencyPreferenceController(request);
    applyCacheControl(response.headers, CACHE_CONTROL.PRIVATE_SHORT_LIVED, 'Cookie');
    return response;
}

export const GET = withErrorHandling(GETHandler, { route: '/api/user/preferences/currency' });

async function PUTHandler(request: NextRequest) {
    const response = await updateCurrencyPreferenceController(request);
    applyCacheControl(response.headers, CACHE_CONTROL.PRIVATE_SHORT_LIVED, 'Cookie');
    return response;
}

export const PUT = withErrorHandling(PUTHandler, { route: '/api/user/preferences/currency' });

export const POST = methodNotAllowed('POST');
export const DELETE = methodNotAllowed('DELETE');
