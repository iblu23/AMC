import { NextRequest, NextResponse } from 'next/server';
import { ZodError } from 'zod';
import { log } from '@/lib/logger';
import {
    readExchangeRatesSnapshot,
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
        if (refresh) {
            log.warn('security_event:public_exchange_rates_refresh_attempt', {
                route: '/api/exchange-rates',
                method: request.method,
                requestId: request.headers.get('x-request-id') ?? 'unknown',
                ipCountry: request.headers.get('x-vercel-ip-country') ?? 'unknown',
            });

            return NextResponse.json(
                {
                    success: false,
                    error: 'Public exchange-rate refresh is disabled. Use the admin refresh route.',
                },
                { status: 400 }
            );
        }

        const data = readExchangeRatesSnapshot();

        return NextResponse.json({
            success: true,
            data: {
                ...data,
                _meta: {
                    stale: data.stale,
                    revision: data.revision,
                    effectiveDate: data.effectiveDate,
                },
            },
        });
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
