import createMiddleware from 'next-intl/middleware';
import { NextRequest, NextResponse } from 'next/server';
import { routing } from './src/app/i18n/routing';

const intlMiddleware = createMiddleware(routing);

const STATIC_FILE_PATTERN =
    /\.(?:png|jpg|jpeg|gif|webp|avif|svg|ico|woff|woff2|ttf|otf|mp4|mp3|pdf)$/i;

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
        pathname === '/sitemap.xml' ||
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

    if (pathname.startsWith('/api')) {
        const apiResponse = NextResponse.next({
            request: {
                headers: requestHeaders,
            },
        });

        apiResponse.headers.set('x-request-id', requestId);
        return apiResponse;
    }

    const localeResponse = intlMiddleware(request);
    appendRequestOverrideHeaders(localeResponse, requestId);

    return localeResponse;
}

export const config = {
    matcher: '/:path*',
};
