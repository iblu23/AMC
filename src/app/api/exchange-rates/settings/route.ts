import { methodNotAllowed } from '@/app/api/_lib/methodNotAllowed';
import { applyCacheControl, CACHE_CONTROL } from '@/lib/cache/policies';
import { getExchangeRateSettingsController } from '@/server/controllers/exchangeRateSettings';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
    const response = await getExchangeRateSettingsController();
    applyCacheControl(response.headers, CACHE_CONTROL.SEMI_DYNAMIC_SWR);
    return response;
}

export const PUT = methodNotAllowed('PUT');

export const POST = methodNotAllowed('POST');
export const DELETE = methodNotAllowed('DELETE');
