import { NextRequest } from 'next/server';
import { applyCacheControl, CACHE_CONTROL } from '@/lib/cache/policies';
import { methodNotAllowed } from '@/app/api/_lib/methodNotAllowed';
import {
    getCurrencyPreferenceController,
    updateCurrencyPreferenceController,
} from '@/server/controllers/currencyPreference';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
    const response = await getCurrencyPreferenceController(request);
    applyCacheControl(response.headers, CACHE_CONTROL.PRIVATE_SHORT_LIVED, 'Cookie');
    return response;
}

export async function PUT(request: NextRequest) {
    const response = await updateCurrencyPreferenceController(request);
    applyCacheControl(response.headers, CACHE_CONTROL.PRIVATE_SHORT_LIVED, 'Cookie');
    return response;
}

export const POST = methodNotAllowed('POST');
export const DELETE = methodNotAllowed('DELETE');
