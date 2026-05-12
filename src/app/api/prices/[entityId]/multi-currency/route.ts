/**
 * Multi-Currency Price API Route — Phase 5 Premium UX Architecture
 *
 * Returns pre-computed prices in all supported currencies:
 * {
 *   "prices": { "PLN": 499, "EUR": 120, "USD": 131, "GBP": 103 },
 *   "formatted": { "PLN": "499 zł", "EUR": "€120", "USD": "$131", "GBP": "£103" },
 *   "fxRevision": "2026-05-12-a4f0b2",
 *   "basePln": 499
 * }
 */

import { NextRequest, NextResponse } from 'next/server';
import { withErrorHandling } from '@/lib/withErrorHandling';
import { readExchangeRatesSnapshot, convertFromPln } from '@/server/services/exchangeRatesService';
import { formatCurrencyValue } from '@/lib/currency';
import { log } from '@/lib/logger';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

interface MultiCurrencyPriceResponse {
    prices: Record<string, number>;
    formatted: Record<string, string>;
    fxRevision: string;
    basePln: number;
}

const SUPPORTED_CURRENCIES = ['PLN', 'EUR', 'USD', 'GBP', 'CHF', 'CZK', 'SEK', 'NOK'];

/**
 * Build multi-currency payload from PLN base price
 */
function buildMultiCurrencyPayload(basePln: number, fxSnapshot: ReturnType<typeof readExchangeRatesSnapshot>): MultiCurrencyPriceResponse {
    const prices: Record<string, number> = { PLN: basePln };
    const formatted: Record<string, string> = {
        PLN: formatCurrencyValue(basePln, 'PLN'),
    };

    // Convert to all supported currencies using server-authoritative rates
    for (const currency of SUPPORTED_CURRENCIES) {
        if (currency === 'PLN') continue;

        const converted = convertFromPln(basePln, currency, fxSnapshot);
        if (converted !== null) {
            prices[currency] = converted;
            formatted[currency] = formatCurrencyValue(converted, currency as Parameters<typeof formatCurrencyValue>[1]);
        }
    }

    return {
        prices,
        formatted,
        fxRevision: fxSnapshot.revision,
        basePln,
    };
}

/**
 * GET handler for multi-currency price
 */
async function GETHandler(
    request: NextRequest,
    { params }: { params: Promise<{ entityId: string }> | { entityId: string } }
) {
    const { entityId } = await params;

    if (!entityId || typeof entityId !== 'string') {
        return NextResponse.json(
            { success: false, error: 'Invalid entity ID' },
            { status: 400 }
        );
    }

    // Get current FX snapshot (server-authoritative)
    const fxSnapshot = readExchangeRatesSnapshot();

    if (fxSnapshot.revision === 'unavailable') {
        return NextResponse.json(
            { success: false, error: 'Exchange rates unavailable' },
            { status: 503 }
        );
    }

    // TODO: Replace with actual entity price lookup from database
    // This is a placeholder implementation that demonstrates the pattern
    // In production, fetch the PLN base price from your database/procedure repository
    const mockBasePrice = 499; // Would come from: await getProcedureBasePrice(entityId)

    const payload = buildMultiCurrencyPayload(mockBasePrice, fxSnapshot);

    // Build response with cache headers based on FX revision
    const response = NextResponse.json(
        { success: true, data: payload },
        { status: 200 }
    );

    // Cache based on FX revision - if revision changes, cache is invalidated
    const etag = `"${payload.fxRevision}-${entityId}"`;
    response.headers.set('ETag', etag);
    response.headers.set('Cache-Control', 'private, max-age=60, stale-while-revalidate=300');

    return response;
}

/**
 * Batch endpoint for fetching multiple entity prices
 */
async function POSTHandler(request: NextRequest) {
    let body: { entityIds?: string[] };

    try {
        body = await request.json();
    } catch {
        return NextResponse.json(
            { success: false, error: 'Invalid JSON body' },
            { status: 400 }
        );
    }

    const { entityIds } = body;

    if (!Array.isArray(entityIds) || entityIds.length === 0) {
        return NextResponse.json(
            { success: false, error: 'entityIds array required' },
            { status: 400 }
        );
    }

    if (entityIds.length > 50) {
        return NextResponse.json(
            { success: false, error: 'Maximum 50 entity IDs allowed per request' },
            { status: 400 }
        );
    }

    // Get current FX snapshot
    const fxSnapshot = readExchangeRatesSnapshot();

    if (fxSnapshot.revision === 'unavailable') {
        return NextResponse.json(
            { success: false, error: 'Exchange rates unavailable' },
            { status: 503 }
        );
    }

    // Build payloads for all requested entities
    const results: Record<string, MultiCurrencyPriceResponse> = {};

    for (const entityId of entityIds) {
        if (typeof entityId !== 'string') continue;

        // TODO: Replace with actual database lookup
        const mockBasePrice = 499 + entityId.length; // Simulated price based on ID

        results[entityId] = buildMultiCurrencyPayload(mockBasePrice, fxSnapshot);
    }

    const response = NextResponse.json(
        { success: true, data: results, fxRevision: fxSnapshot.revision },
        { status: 200 }
    );

    response.headers.set('Cache-Control', 'private, max-age=60');

    return response;
}

export const GET = withErrorHandling(GETHandler, { route: '/api/prices/[entityId]/multi-currency' });
export const POST = withErrorHandling(POSTHandler, { route: '/api/prices/multi-currency/batch' });
