import createMiddleware from 'next-intl/middleware';
import { NextRequest, NextResponse } from 'next/server';
import { routing } from './app/i18n/routing';
import { rateLimitMiddleware } from './middleware/rateLimiting';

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
        return passthrough;
    }

    if (pathname.startsWith('/api') || pathname.startsWith('/media-proxy')) {
        const rateLimitResponse = rateLimitMiddleware(request);
        if (rateLimitResponse) {
            return rateLimitResponse;
        }

        const apiResponse = NextResponse.next({
            request: {
                headers: requestHeaders,
            },
        });

        apiResponse.headers.set('x-request-id', requestId);
        return apiResponse;
    }

    const legacyRedirectPath = getLegacySectionRedirect(pathname);
    if (legacyRedirectPath) {
        const redirectUrl = request.nextUrl.clone();
        redirectUrl.pathname = legacyRedirectPath;
        const redirectResponse = NextResponse.redirect(redirectUrl, 308);
        appendRequestOverrideHeaders(redirectResponse, requestId);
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
        return redirectResponse;
    }

    const localeResponse = intlMiddleware(request);
    appendRequestOverrideHeaders(localeResponse, requestId);

    return localeResponse;
}

export const config = {
    matcher: '/:path*',
};
