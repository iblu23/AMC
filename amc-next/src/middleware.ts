import { clerkMiddleware, createRouteMatcher } from '@clerk/nextjs/server';
import createIntlMiddleware from 'next-intl/middleware';
import { NextResponse, type NextRequest } from 'next/server';

const intlMiddleware = createIntlMiddleware({
    locales: ['pl', 'en', 'de'],
    defaultLocale: 'pl',
    localeDetection: true,
});

const isProtectedRoute = createRouteMatcher([
    '/admin(.*)',
    '/api/patients(.*)',
    '/api/patient-data(.*)',
    '/api/bookings(.*)',
    '/api/payments(.*)',
    '/api/data-erasure(.*)',
    '/api/audit-logs(.*)',
    '/api/settings(.*)',
]);

// EU + EEA + UK + CH country codes
const EU_COUNTRIES = new Set([
    'AT',
    'BE',
    'BG',
    'HR',
    'CY',
    'CZ',
    'DK',
    'EE',
    'FI',
    'FR',
    'DE',
    'GR',
    'HU',
    'IE',
    'IT',
    'LV',
    'LT',
    'LU',
    'MT',
    'NL',
    'PL',
    'PT',
    'RO',
    'SK',
    'SI',
    'ES',
    'SE',
    'IS',
    'LI',
    'NO',
    'GB',
    'CH',
]);

const PATIENT_DATA_PATHS = [
    '/api/patients',
    '/api/patient-data',
    '/api/bookings',
    '/api/payments',
    '/api/data-erasure',
];

const SECURITY_HEADERS: Record<string, string> = {
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'X-XSS-Protection': '1; mode=block',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=(self)',
    'Strict-Transport-Security': 'max-age=63072000; includeSubDomains; preload',
    'X-DNS-Prefetch-Control': 'on',
    'X-Permitted-Cross-Domain-Policies': 'none',
};

function applyHeaders(response: NextResponse): NextResponse {
    for (const [key, value] of Object.entries(SECURITY_HEADERS)) {
        response.headers.set(key, value);
    }
    return response;
}

export default clerkMiddleware(async (auth, req: NextRequest) => {
    const { pathname } = req.nextUrl;

    // 1. EU geo-blocking for patient data endpoints
    const country = req.headers.get('x-vercel-ip-country');
    const needsGeoBlock = PATIENT_DATA_PATHS.some((p) => pathname.startsWith(p));
    if (needsGeoBlock && country && !EU_COUNTRIES.has(country)) {
        const response = NextResponse.json(
            { error: 'Access restricted to EU/EEA countries for patient data compliance.' },
            { status: 403 }
        );
        return applyHeaders(response);
    }

    // 2. Protect admin + sensitive API routes via Clerk
    if (isProtectedRoute(req)) {
        await auth.protect();
    }

    // 3. Apply i18n middleware for non-API routes
    if (!pathname.startsWith('/api') && !pathname.startsWith('/admin')) {
        const response = intlMiddleware(req);
        return applyHeaders(response as NextResponse);
    }

    // 4. Default: apply security headers
    const response = NextResponse.next();
    return applyHeaders(response);
});

export const config = {
    matcher: ['/((?!_next/static|_next/image|favicon\\.png|fonts/|images/|icons/|partners/).*)'],
};
