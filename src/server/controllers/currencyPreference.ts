import { NextRequest, NextResponse } from 'next/server';
import { ZodError } from 'zod';
import { log } from '@/lib/logger';
import { verifyTokenFromRequest } from '@/server/services/authService';
import { verifyAdminToken } from '@/app/api/_lib/adminAuth';
import { normalizeDisplayCurrency, resolveCurrencyFromGeo } from '@/lib/currency';
import {
    CURRENCY_PREFERENCE_COOKIE,
    ensureVisitorToken,
    getCurrencyPreference,
    setCurrencyPreference,
} from '@/server/services/currencyPreferencesService';
import { currencyPreferenceUpdateSchema } from '@/server/validators/currencyPreference';

type FallbackEventType = 'get' | 'put';

const FALLBACK_ALERT_WINDOW_MS = 5 * 60 * 1000;
const FALLBACK_ALERT_THRESHOLD = 5;

const fallbackState: Record<FallbackEventType, { events: number[]; lastAlertAt: number | null }> = {
    get: { events: [], lastAlertAt: null },
    put: { events: [], lastAlertAt: null },
};

function getAdminUserId(request: NextRequest): number | null {
    const authPayload = verifyTokenFromRequest(request);
    if (authPayload?.id) {
        return authPayload.id;
    }

    const cookieToken = request.cookies.get('admin_token')?.value ?? null;
    const cookiePayload = verifyAdminToken(cookieToken);
    return cookiePayload?.id ?? null;
}

function setPreferenceCookie(response: NextResponse, visitorToken: string): void {
    response.cookies.set({
        name: CURRENCY_PREFERENCE_COOKIE,
        value: visitorToken,
        httpOnly: true,
        sameSite: 'lax',
        path: '/',
        secure: process.env.NODE_ENV === 'production',
        maxAge: 60 * 60 * 24 * 365,
    });
}

function deriveDefaultCurrency(request: NextRequest) {
    const locale = request.headers.get('accept-language')?.split(',')[0]?.trim() ?? null;
    const region = request.headers.get('x-geo-country') ?? null;

    const inferred = normalizeDisplayCurrency(region);
    if (inferred) return inferred;

    return resolveCurrencyFromGeo({ locale, region, timeZone: null });
}

function getRequestId(request: NextRequest): string {
    return request.headers.get('x-request-id') ?? 'unknown';
}

function recordFallbackAndMaybeEscalate(
    eventType: FallbackEventType,
    request: NextRequest,
    metadata: Record<string, unknown>
): void {
    const now = Date.now();
    const state = fallbackState[eventType];
    state.events = state.events.filter((timestamp) => now - timestamp <= FALLBACK_ALERT_WINDOW_MS);
    state.events.push(now);

    const shouldAlert =
        state.events.length >= FALLBACK_ALERT_THRESHOLD &&
        (state.lastAlertAt === null || now - state.lastAlertAt > FALLBACK_ALERT_WINDOW_MS);

    if (!shouldAlert) {
        return;
    }

    state.lastAlertAt = now;

    log.error('Currency preference fallback threshold reached', {
        route: '/api/user/preferences/currency',
        requestId: getRequestId(request),
        eventType,
        fallbackCountInWindow: state.events.length,
        fallbackWindowMs: FALLBACK_ALERT_WINDOW_MS,
        ...metadata,
    });
}

export async function getCurrencyPreferenceController(request: NextRequest) {
    const adminUserId = getAdminUserId(request);
    const visitorToken = ensureVisitorToken(
        request.cookies.get(CURRENCY_PREFERENCE_COOKIE)?.value ?? null
    );
    const defaultCurrency = deriveDefaultCurrency(request);

    try {
        const snapshot = await getCurrencyPreference({
            adminUserId,
            visitorToken,
            defaultCurrency,
        });

        const response = NextResponse.json({ success: true, data: snapshot });
        setPreferenceCookie(response, visitorToken);
        return response;
    } catch (error) {
        log.warn('Currency preference GET fallback activated', {
            route: '/api/user/preferences/currency',
            requestId: getRequestId(request),
            error,
            adminUserId,
            hasVisitorToken: visitorToken.length > 0,
            fallbackCurrency: defaultCurrency,
        });

        recordFallbackAndMaybeEscalate('get', request, {
            adminUserId,
            fallbackCurrency: defaultCurrency,
        });

        const response = NextResponse.json({
            success: true,
            data: {
                currency: defaultCurrency,
                source: 'default' as const,
                updatedAt: null,
                visitorToken,
            },
        });
        setPreferenceCookie(response, visitorToken);
        return response;
    }
}

export async function updateCurrencyPreferenceController(request: NextRequest) {
    let payload: { currency: string } | undefined;
    let visitorToken: string | undefined;
    const adminUserId = getAdminUserId(request);

    try {
        payload = currencyPreferenceUpdateSchema.parse(await request.json());
        visitorToken = ensureVisitorToken(
            request.cookies.get(CURRENCY_PREFERENCE_COOKIE)?.value ?? null
        );

        const snapshot = await setCurrencyPreference({
            currency: payload.currency,
            adminUserId,
            visitorToken,
        });

        const response = NextResponse.json({ success: true, data: snapshot });
        setPreferenceCookie(response, visitorToken);
        return response;
    } catch (error) {
        if (error instanceof ZodError) {
            return NextResponse.json({ success: false, error: 'Invalid payload' }, { status: 400 });
        }

        const fallbackCurrency = payload?.currency ?? deriveDefaultCurrency(request);
        const fallbackVisitorToken = visitorToken ?? ensureVisitorToken(null);

        log.warn('Currency preference PUT fallback activated', {
            route: '/api/user/preferences/currency',
            requestId: getRequestId(request),
            error,
            adminUserId,
            requestedCurrency: payload?.currency ?? null,
            fallbackCurrency,
            hasVisitorToken: fallbackVisitorToken.length > 0,
        });

        recordFallbackAndMaybeEscalate('put', request, {
            adminUserId,
            requestedCurrency: payload?.currency ?? null,
            fallbackCurrency,
        });

        const response = NextResponse.json(
            {
                success: false,
                error: 'Failed to persist currency preference',
                data: {
                    currency: fallbackCurrency,
                    source: 'default' as const,
                    updatedAt: null,
                    visitorToken: fallbackVisitorToken,
                },
            },
            { status: 500 }
        );
        setPreferenceCookie(response, fallbackVisitorToken);
        return response;
    }
}
