import createMiddleware from 'next-intl/middleware';
import { NextRequest, NextResponse } from 'next/server';
import { routing } from './app/i18n/routing';
import { rateLimitMiddleware } from './middleware/rateLimiting';

const intlMiddleware = createMiddleware(routing);

const SECURITY_CSP = [
    "default-src 'self'",
    "script-src 'self' 'unsafe-inline' https://js.hcaptcha.com https://newassets.hcaptcha.com https://hcaptcha.com https://va.vercel-scripts.com https://vercel.live https://www.googletagmanager.com https://static.hotjar.com https://script.hotjar.com https://cdn.mxpnl.com https://t.contentsquare.net https://us-assets.i.posthog.com https://eu-assets.i.posthog.com",
    "script-src-elem 'self' 'unsafe-inline' https://js.hcaptcha.com https://newassets.hcaptcha.com https://hcaptcha.com https://va.vercel-scripts.com https://vercel.live https://www.googletagmanager.com https://static.hotjar.com https://script.hotjar.com https://cdn.mxpnl.com https://t.contentsquare.net https://us-assets.i.posthog.com https://eu-assets.i.posthog.com",
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "img-src 'self' data: https: blob:",
    "font-src 'self' data: https://fonts.gstatic.com",
    "connect-src 'self' https: wss: https://hcaptcha.com https://newassets.hcaptcha.com https://va.vercel-scripts.com https://vitals.vercel-insights.com https://us.i.posthog.com https://eu.i.posthog.com",
    "worker-src 'self' blob:",
    "child-src 'self' blob:",
    "frame-src 'self' https://js.hcaptcha.com https://newassets.hcaptcha.com https://hcaptcha.com https://www.youtube.com https://www.youtube-nocookie.com",
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'self'",
].join('; ');

const CORS_ALLOWED_METHODS = 'GET, POST, PUT, DELETE, OPTIONS';
const CORS_ALLOWED_HEADERS =
    'Content-Type, Authorization, X-Requested-With, x-request-id, Accept, Origin';
const CORS_EXPOSED_HEADERS = 'x-request-id';
const CORS_MAX_AGE_SECONDS = '86400';

function applySecurityHeaders(response: NextResponse): void {
    response.headers.set('Content-Security-Policy', SECURITY_CSP);
    response.headers.set('X-Content-Type-Options', 'nosniff');
    response.headers.set('X-Frame-Options', 'DENY');
    response.headers.set('X-XSS-Protection', '1; mode=block');
    response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
    response.headers.set(
        'Permissions-Policy',
        'accelerometer=(), autoplay=(), camera=(), geolocation=(), gyroscope=(), magnetometer=(), microphone=(), payment=(self), usb=()'
    );
}

function normalizeOrigin(origin: string): string | null {
    try {
        const parsed = new URL(origin);
        return parsed.origin;
    } catch {
        return null;
    }
}

function resolveAllowedOrigins(request: NextRequest): Set<string> {
    const configuredOrigins = (process.env.CORS_ALLOWED_ORIGINS ?? '')
        .split(',')
        .map((origin) => normalizeOrigin(origin.trim()))
        .filter((origin): origin is string => Boolean(origin));

    const requestOrigin = normalizeOrigin(request.nextUrl.origin);
    const allowed = new Set(configuredOrigins);

    if (requestOrigin) {
        allowed.add(requestOrigin);
    }

    if (process.env.NODE_ENV !== 'production') {
        allowed.add('http://localhost:3000');
        allowed.add('http://127.0.0.1:3000');
    }

    return allowed;
}

function resolveCorsOrigin(request: NextRequest): string | null {
    const originHeader = request.headers.get('origin');
    if (!originHeader) {
        return null;
    }

    const normalizedOrigin = normalizeOrigin(originHeader);
    if (!normalizedOrigin) {
        return null;
    }

    const allowedOrigins = resolveAllowedOrigins(request);
    return allowedOrigins.has(normalizedOrigin) ? normalizedOrigin : null;
}

function appendVaryHeader(response: NextResponse, value: string): void {
    const existing = response.headers.get('Vary');
    if (!existing) {
        response.headers.set('Vary', value);
        return;
    }

    const entries = new Set(
        existing
            .split(',')
            .map((item) => item.trim())
            .filter(Boolean)
    );
    entries.add(value);
    response.headers.set('Vary', Array.from(entries).join(', '));
}

function applyCorsHeaders(response: NextResponse, request: NextRequest): void {
    const allowedOrigin = resolveCorsOrigin(request);
    if (!allowedOrigin) {
        return;
    }

    response.headers.set('Access-Control-Allow-Origin', allowedOrigin);
    response.headers.set('Access-Control-Allow-Credentials', 'true');
    response.headers.set('Access-Control-Allow-Methods', CORS_ALLOWED_METHODS);
    response.headers.set('Access-Control-Allow-Headers', CORS_ALLOWED_HEADERS);
    response.headers.set('Access-Control-Expose-Headers', CORS_EXPOSED_HEADERS);
    appendVaryHeader(response, 'Origin');
}

function isCorsPreflightRequest(request: NextRequest): boolean {
    return (
        request.method.toUpperCase() === 'OPTIONS' &&
        Boolean(request.headers.get('origin')) &&
        Boolean(request.headers.get('access-control-request-method'))
    );
}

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

function appendRequestOverrideHeaders(response: NextResponse, requestId: string): void {
    const existingOverrides = response.headers.get('x-middleware-override-headers');
    const overrideSet = new Set(
        (existingOverrides ?? '')
            .split(',')
            .map((value) => value.trim())
            .filter((value) => value.length > 0)
    );

    overrideSet.add('x-request-id');

    response.headers.set('x-middleware-override-headers', Array.from(overrideSet).join(','));
    response.headers.set('x-middleware-request-x-request-id', requestId);
    response.headers.set('x-request-id', requestId);
}

export default function middleware(request: NextRequest): NextResponse {
    const pathname = request.nextUrl.pathname;
    const requestId = request.headers.get('x-request-id') ?? crypto.randomUUID();
    const requestHeaders = new Headers(request.headers);
    requestHeaders.set('x-request-id', requestId);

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
        passthrough.headers.set('x-request-id', requestId);
        applySecurityHeaders(passthrough);
        return passthrough;
    }

    if (pathname.startsWith('/api') || pathname.startsWith('/media-proxy')) {
        if (pathname.startsWith('/api') && isCorsPreflightRequest(request)) {
            const allowedOrigin = resolveCorsOrigin(request);
            const preflightResponse = new NextResponse(null, {
                status: allowedOrigin ? 204 : 403,
            });

            preflightResponse.headers.set('x-request-id', requestId);
            applySecurityHeaders(preflightResponse);

            if (allowedOrigin) {
                preflightResponse.headers.set('Access-Control-Allow-Origin', allowedOrigin);
                preflightResponse.headers.set('Access-Control-Allow-Credentials', 'true');
                preflightResponse.headers.set('Access-Control-Allow-Methods', CORS_ALLOWED_METHODS);
                preflightResponse.headers.set('Access-Control-Allow-Headers', CORS_ALLOWED_HEADERS);
                preflightResponse.headers.set('Access-Control-Max-Age', CORS_MAX_AGE_SECONDS);
                appendVaryHeader(preflightResponse, 'Origin');
            }

            return preflightResponse;
        }

        const rateLimitResponse = rateLimitMiddleware(request);
        if (rateLimitResponse) {
            rateLimitResponse.headers.set('x-request-id', requestId);
            applySecurityHeaders(rateLimitResponse);
            if (pathname.startsWith('/api')) {
                applyCorsHeaders(rateLimitResponse, request);
            }
            return rateLimitResponse;
        }

        const apiResponse = NextResponse.next({
            request: {
                headers: requestHeaders,
            },
        });

        apiResponse.headers.set('x-request-id', requestId);
        applySecurityHeaders(apiResponse);
        if (pathname.startsWith('/api')) {
            applyCorsHeaders(apiResponse, request);
        }
        return apiResponse;
    }

    const legacyRedirectPath = getLegacySectionRedirect(pathname);
    if (legacyRedirectPath) {
        const redirectUrl = request.nextUrl.clone();
        redirectUrl.pathname = legacyRedirectPath;
        const redirectResponse = NextResponse.redirect(redirectUrl, 308);
        appendRequestOverrideHeaders(redirectResponse, requestId);
        applySecurityHeaders(redirectResponse);
        return redirectResponse;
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
        applySecurityHeaders(redirectResponse);
        return redirectResponse;
    }

    const localeResponse = intlMiddleware(request);
    appendRequestOverrideHeaders(localeResponse, requestId);
    applySecurityHeaders(localeResponse);

    return localeResponse;
}

export const config = {
    matcher: '/:path*',
};
