import { NextRequest, NextResponse } from 'next/server';
import { ZodError } from 'zod';
import {
    getCurrentExchangeRates,
    updateExchangeRatesManually,
} from '@/server/services/exchangeRatesService';
import { exchangeRatesUpdateSchema } from '@/server/validators/exchangeRates';

function handleError(error: unknown, fallbackMessage: string): NextResponse {
    if (error instanceof ZodError) {
        return NextResponse.json({ success: false, error: 'Invalid payload' }, { status: 400 });
    }

    return NextResponse.json({ success: false, error: fallbackMessage }, { status: 500 });
}

export async function getExchangeRates(request: NextRequest) {
    try {
        const refresh = request.nextUrl.searchParams.get('refresh') === 'true';
        const data = await getCurrentExchangeRates({
            forceExternalRefresh: refresh,
            allowExternalRefresh: true,
        });

        const warning =
            refresh && data.stale
                ? 'Refresh was requested but rates remain stale — check server logs for DB errors'
                : undefined;

        return NextResponse.json({ success: true, data, warning });
    } catch (error) {
        return handleError(error, 'Failed to fetch exchange rates');
    }
}

export async function updateExchangeRates(
    request: NextRequest,
    actor?: {
        id?: number;
    }
) {
    try {
        const payload = exchangeRatesUpdateSchema.parse(await request.json());

        const data = await updateExchangeRatesManually({
            eur: payload.eur,
            usd: payload.usd,
            source: payload.source,
            updatedBy: actor?.id ?? null,
        });

        return NextResponse.json({ success: true, data });
    } catch (error) {
        return handleError(error, 'Failed to update exchange rates');
    }
}
