import createMiddleware from 'next-intl/middleware';
import { NextRequest, NextResponse } from 'next/server';
import { log } from './lib/logger';
import { routing } from './src/app/i18n/routing';

const intlMiddleware = createMiddleware(routing);

function detectLocale(request: NextRequest): 'pl' | 'en' | 'de' {
    const cookieLocale = request.cookies.get('NEXT_LOCALE')?.value;
    if (cookieLocale && routing.locales.includes(cookieLocale as 'pl' | 'en' | 'de')) {
        return cookieLocale as 'pl' | 'en' | 'de';
    }

    const acceptLanguage = request.headers.get('accept-language');
    if (acceptLanguage) {
        const normalized = acceptLanguage.toLowerCase();
        if (normalized.includes('de')) return 'de';
        if (normalized.includes('en')) return 'en';
        if (normalized.includes('pl')) return 'pl';
    }

    return routing.defaultLocale;
}

const STATIC_FILE_PATTERN =
    /\.(?:png|jpg|jpeg|gif|webp|avif|svg|ico|woff|woff2|ttf|otf|mp4|mp3|pdf)$/i;
const SITEMAP_FILE_PATTERN = /^\/sitemap(?:-[a-z]{2})?\.xml$/i;
const LEGACY_SECTION_REDIRECTS: Array<[string, string]> = [
    ['/aktualnosci', '/news'],
    ['/zabiegi', '/procedures'],
    ['/dla-pacjentow', '/patients'],
    ['/zespol', '/team'],
];

function appendRequestOverrideHeaders(response: NextResponse, requestId: string): void {
    const existingOverrides = response.headers.get('x-middleware-override-headers');
    const overrideSet = new Set(
        (existingOverrides ?? '')
            .split(',')
            .map((value) => value.trim())
            .filter((value) => value.length > 0)
    );

    overrideSet.add('x-request-id');
    overrideSet.add('x-geo-country');

    response.headers.set('x-middleware-override-headers', Array.from(overrideSet).join(','));
    response.headers.set('x-middleware-request-x-request-id', requestId);
    response.headers.set('x-request-id', requestId);
    if (response.headers.has('x-geo-country')) {
        response.headers.set(
            'x-middleware-request-x-geo-country',
            response.headers.get('x-geo-country')!
        );
    }
}

const ADMIN_PAGE_PATTERN = /^\/(pl|en|de)?\/?admin(\/.*)?$/;
const ADMIN_LOGIN_PATTERN = /^\/(pl|en|de)?\/?admin\/login$/;
const PROTECTED_API_PREFIXES = ['/api/auth/me', '/api/auth/password', '/api/dashboard'];

function isProtectedApiPath(pathname: string): boolean {
    return PROTECTED_API_PREFIXES.some(
        (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
    );
}

function isAdminPage(pathname: string): boolean {
    return ADMIN_PAGE_PATTERN.test(pathname) && !ADMIN_LOGIN_PATTERN.test(pathname);
}

function getJwtSecret(): string | null {
    const secret = process.env.JWT_SECRET;
    if (secret) return secret;
    if (process.env.NODE_ENV !== 'production') {
        return 'dev-only-insecure-fallback-do-not-use-in-production';
    }
    return null;
}

function base64UrlToUint8Array(base64Url: string): Uint8Array {
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, '=');
    const binary = atob(padded);
    const bytes = new Uint8Array(binary.length);

    for (let index = 0; index < binary.length; index += 1) {
        bytes[index] = binary.charCodeAt(index);
    }

    return bytes;
}

function parseJwtPayload(token: string): { exp?: number } | null {
    const parts = token.split('.');
    if (parts.length !== 3) return null;

    try {
        const payload = new TextDecoder().decode(base64UrlToUint8Array(parts[1]));
        return JSON.parse(payload) as { exp?: number };
    } catch {
        return null;
    }
}

async function verifyHs256Jwt(token: string, secret: string): Promise<boolean> {
    const parts = token.split('.');
    if (parts.length !== 3) return false;

    const [headerPart, payloadPart, signaturePart] = parts;
    const payload = parseJwtPayload(token);
    if (!payload) return false;

    if (typeof payload.exp === 'number' && payload.exp * 1000 < Date.now()) {
        return false;
    }

    const key = await crypto.subtle.importKey(
        'raw',
        new TextEncoder().encode(secret),
        { name: 'HMAC', hash: 'SHA-256' },
        false,
        ['verify']
    );

    const signatureBuffer = new Uint8Array(base64UrlToUint8Array(signaturePart));

    const valid = await crypto.subtle.verify(
        'HMAC',
        key,
        signatureBuffer,
        new TextEncoder().encode(`${headerPart}.${payloadPart}`)
    );

    return valid;
}

async function hasValidAuthCookie(request: NextRequest): Promise<boolean> {
    const token = request.cookies.get('admin_token')?.value;
    const secret = getJwtSecret();

    if (!token || !secret) {
        return false;
    }

    try {
        return await verifyHs256Jwt(token, secret);
    } catch {
        return false;
    }
}

function finalizeResponse(
    response: NextResponse,
    request: NextRequest,
    requestId: string,
    startedAt: number
): NextResponse {
    response.headers.set('x-request-id', requestId);
    log.info('Request completed', {
        route: request.nextUrl.pathname,
        requestId,
        method: request.method,
        status: response.status,
        durationMs: Date.now() - startedAt,
    });
    return response;
}

function detectGeoCountry(request: NextRequest): string {
    return (
        request.headers.get('x-vercel-ip-country') ??
        (request as NextRequest & { geo?: { country?: string } }).geo?.country ??
        ''
    );
}

function getLegacySectionRedirect(pathname: string): string | null {
    const segments = pathname.split('/').filter(Boolean);
    if (segments.length < 2) return null;

    const [locale, section, ...rest] = segments;
    if (!routing.locales.includes(locale as 'pl' | 'en' | 'de')) return null;

    const sectionPath = `/${section}`;
    const mapping = LEGACY_SECTION_REDIRECTS.find(([legacy]) => legacy === sectionPath);
    if (!mapping) return null;

    const [, target] = mapping;
    const suffix = rest.length > 0 ? `/${rest.join('/')}` : '';
    return `/${locale}${target}${suffix}`;
}

export default async function middleware(request: NextRequest): Promise<NextResponse> {
    const pathname = request.nextUrl.pathname;
    const requestId = request.headers.get('x-request-id') ?? crypto.randomUUID();
    const startedAt = Date.now();
    const requestHeaders = new Headers(request.headers);
    requestHeaders.set('x-request-id', requestId);

    const geoCountry = detectGeoCountry(request);
    if (geoCountry) {
        requestHeaders.set('x-geo-country', geoCountry);
    }

    log.info('Request started', {
        route: pathname,
        requestId,
        method: request.method,
    });

    if (
        pathname.startsWith('/_next') ||
        pathname.startsWith('/_vercel') ||
        pathname === '/favicon.ico' ||
        pathname === '/favicon.png' ||
        pathname === '/robots.txt' ||
        SITEMAP_FILE_PATTERN.test(pathname) ||
        pathname === '/manifest.json' ||
        pathname === '/sw.js' ||
        pathname.startsWith('/workbox-') ||
        STATIC_FILE_PATTERN.test(pathname)
    ) {
        const passthrough = NextResponse.next({
            request: {
                headers: requestHeaders,
            },
        });
        return finalizeResponse(passthrough, request, requestId, startedAt);
    }

    if (isAdminPage(pathname) || isProtectedApiPath(pathname)) {
        const isAuthenticated = await hasValidAuthCookie(request);

        if (!isAuthenticated) {
            if (pathname.startsWith('/api')) {
                const unauthorizedResponse = NextResponse.json(
                    {
                        success: false,
                        error: 'Unauthorized',
                    },
                    { status: 401 }
                );

                return finalizeResponse(unauthorizedResponse, request, requestId, startedAt);
            }

            const localePrefix = pathname.split('/').filter(Boolean)[0];
            const locale = routing.locales.includes(localePrefix as 'pl' | 'en' | 'de')
                ? localePrefix
                : detectLocale(request);

            const loginUrl = request.nextUrl.clone();
            loginUrl.pathname = `/${locale}/admin/login`;
            const redirectResponse = NextResponse.redirect(loginUrl);
            appendRequestOverrideHeaders(redirectResponse, requestId);
            return finalizeResponse(redirectResponse, request, requestId, startedAt);
        }
    }

    if (pathname.startsWith('/api')) {
        const apiResponse = NextResponse.next({
            request: {
                headers: requestHeaders,
            },
        });
        return finalizeResponse(apiResponse, request, requestId, startedAt);
    }

    const legacyRedirectPath = getLegacySectionRedirect(pathname);
    if (legacyRedirectPath) {
        const redirectUrl = request.nextUrl.clone();
        redirectUrl.pathname = legacyRedirectPath;
        const redirectResponse = NextResponse.redirect(redirectUrl, 308);
        appendRequestOverrideHeaders(redirectResponse, requestId);
        return finalizeResponse(redirectResponse, request, requestId, startedAt);
    }

    const hasLocalePrefix = routing.locales.some(
        (locale) => pathname === `/${locale}` || pathname.startsWith(`/${locale}/`)
    );
    if (!hasLocalePrefix) {
        const locale = detectLocale(request);
        const redirectUrl = request.nextUrl.clone();
        redirectUrl.pathname = `/${locale}${pathname}`;
        const redirectResponse = NextResponse.redirect(redirectUrl);
        appendRequestOverrideHeaders(redirectResponse, requestId);
        return finalizeResponse(redirectResponse, request, requestId, startedAt);
    }

    const localeResponse = intlMiddleware(request);
    appendRequestOverrideHeaders(localeResponse, requestId);

    return finalizeResponse(localeResponse, request, requestId, startedAt);
}

export const config = {
    matcher: '/:path*',
};
