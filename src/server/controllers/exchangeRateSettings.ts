import { NextRequest, NextResponse } from 'next/server';
import { ZodError } from 'zod';
import {
    getExchangeRateSettings,
    updateExchangeRateSettings,
} from '@/server/services/exchangeRateSettingsService';
import { exchangeRateSettingsUpdateSchema } from '@/server/validators/exchangeRateSettings';

function handleError(error: unknown, fallbackMessage: string): NextResponse {
    if (error instanceof ZodError) {
        return NextResponse.json({ success: false, error: 'Invalid payload' }, { status: 400 });
    }

    return NextResponse.json({ success: false, error: fallbackMessage }, { status: 500 });
}

export async function getExchangeRateSettingsController() {
    try {
        const data = await getExchangeRateSettings();
        return NextResponse.json({ success: true, data });
    } catch (error) {
        return handleError(error, 'Failed to fetch exchange rate settings');
    }
}

export async function updateExchangeRateSettingsController(
    request: NextRequest,
    actor?: {
        id?: number;
    }
) {
    try {
        const payload = exchangeRateSettingsUpdateSchema.parse(await request.json());

        const data = await updateExchangeRateSettings({
            eur: payload.eur,
            usd: payload.usd,
            source: payload.source,
            reason: payload.reason,
            updatedBy: actor?.id ?? null,
        });

        return NextResponse.json({ success: true, data });
    } catch (error) {
        return handleError(error, 'Failed to update exchange rate settings');
    }
}
