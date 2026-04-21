import { NextRequest } from 'next/server';
import { log } from '@/lib/logger';
import {
    parseProcedurePriceCurrency,
    resolveCurrencyFromGeo,
    type ProcedurePriceCurrency,
} from '@/lib/currency';
import { verifyAdminToken } from '@/app/api/_lib/adminAuth';
import { verifyTokenFromRequest } from '@/server/services/authService';
import {
    CURRENCY_PREFERENCE_COOKIE,
    ensureVisitorToken,
    getCurrencyPreference,
} from '@/server/services/currencyPreferencesService';

export interface RequestedCurrencyResolution {
    currency: ProcedurePriceCurrency;
    source: 'query' | 'preference' | 'geo-default';
    invalidQueryCurrency: string | null;
}

function deriveDefaultCurrency(request: NextRequest): ProcedurePriceCurrency {
    const locale = request.headers.get('accept-language')?.split(',')[0]?.trim() ?? null;
    const region = request.headers.get('x-geo-country') ?? null;
    return parseProcedurePriceCurrency(resolveCurrencyFromGeo({ locale, region, timeZone: null })) ?? 'PLN';
}

function getAdminUserId(request: NextRequest): number | null {
    const authPayload = verifyTokenFromRequest(request);
    if (authPayload?.id) {
        return authPayload.id;
    }

    const cookieToken = request.cookies.get('admin_token')?.value ?? null;
    const cookiePayload = verifyAdminToken(cookieToken);
    return cookiePayload?.id ?? null;
}

export async function resolveRequestedCurrency(
    request: NextRequest
): Promise<RequestedCurrencyResolution> {
    const explicitCurrency = request.nextUrl.searchParams.get('currency');
    if (explicitCurrency != null) {
        const parsed = parseProcedurePriceCurrency(explicitCurrency);
        if (parsed) {
            return { currency: parsed, source: 'query', invalidQueryCurrency: null };
        }

        return {
            currency: 'PLN',
            source: 'query',
            invalidQueryCurrency: explicitCurrency,
        };
    }

    const defaultCurrency = deriveDefaultCurrency(request);
    const adminUserId = getAdminUserId(request);
    const visitorToken = ensureVisitorToken(
        request.cookies.get(CURRENCY_PREFERENCE_COOKIE)?.value ?? null
    );

    try {
        const snapshot = await getCurrencyPreference({
            adminUserId,
            visitorToken,
            defaultCurrency,
        });
        return {
            currency: parseProcedurePriceCurrency(snapshot.currency) ?? defaultCurrency,
            source: snapshot.source === 'default' ? 'geo-default' : 'preference',
            invalidQueryCurrency: null,
        };
    } catch (error) {
        log.warn('Currency preference lookup failed; using geo default', {
            route: request.nextUrl.pathname,
            error,
            adminUserId,
        });

        return {
            currency: defaultCurrency,
            source: 'geo-default',
            invalidQueryCurrency: null,
        };
    }
}
