import { NextRequest, NextResponse } from 'next/server';
import { ZodError } from 'zod';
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

export async function getCurrencyPreferenceController(request: NextRequest) {
    const visitorToken = ensureVisitorToken(
        request.cookies.get(CURRENCY_PREFERENCE_COOKIE)?.value ?? null
    );
    const defaultCurrency = deriveDefaultCurrency(request);

    try {
        const snapshot = await getCurrencyPreference({
            adminUserId: getAdminUserId(request),
            visitorToken,
            defaultCurrency,
        });

        const response = NextResponse.json({ success: true, data: snapshot });
        setPreferenceCookie(response, visitorToken);
        return response;
    } catch {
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
    try {
        const payload = currencyPreferenceUpdateSchema.parse(await request.json());
        const visitorToken = ensureVisitorToken(
            request.cookies.get(CURRENCY_PREFERENCE_COOKIE)?.value ?? null
        );

        const snapshot = await setCurrencyPreference({
            currency: payload.currency,
            adminUserId: getAdminUserId(request),
            visitorToken,
        });

        const response = NextResponse.json({ success: true, data: snapshot });
        setPreferenceCookie(response, visitorToken);
        return response;
    } catch (error) {
        if (error instanceof ZodError) {
            return NextResponse.json({ success: false, error: 'Invalid payload' }, { status: 400 });
        }

        return NextResponse.json(
            { success: false, error: 'Failed to update currency preference' },
            { status: 500 }
        );
    }
}
