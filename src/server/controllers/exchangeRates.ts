import { NextRequest, NextResponse } from 'next/server';
import { ZodError } from 'zod';
import { getCurrentExchangeRates, saveExchangeRates } from '@/server/services/exchangeRatesService';
import { exchangeRatesUpdateSchema } from '@/server/validators/exchangeRates';

function handleError(error: unknown, fallbackMessage: string): NextResponse {
    if (error instanceof ZodError) {
        return NextResponse.json({ success: false, error: 'Invalid payload' }, { status: 400 });
    }

    return NextResponse.json({ success: false, error: fallbackMessage }, { status: 500 });
}

/**
 * Get exchange rates - reads from database first, falls back to hardcoded
 */
export async function getExchangeRates(request: NextRequest) {
    try {
        const refresh = request.nextUrl.searchParams.get('refresh') === 'true';

        // Refresh parameter is ignored - rates are either from DB or hardcoded
        void refresh;

        const data = await getCurrentExchangeRates({
            forceExternalRefresh: false,
            allowExternalRefresh: false,
        });

        return NextResponse.json({ success: true, data });
    } catch (error) {
        return handleError(error, 'Failed to fetch exchange rates');
    }
}

/**
 * Save exchange rates (admin function)
 * Requires admin authentication
 */
export async function updateExchangeRates(
    request: NextRequest,
    actor?: {
        id?: number;
    }
) {
    try {
        const payload = exchangeRatesUpdateSchema.parse(await request.json());

        const data = await saveExchangeRates({
            eur: payload.eur,
            usd: payload.usd,
            updatedBy: actor?.id ?? null,
        });

        return NextResponse.json({ success: true, data });
    } catch (error) {
        return handleError(error, 'Failed to update exchange rates');
    }
}
