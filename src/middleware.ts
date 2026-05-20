import createMiddleware from 'next-intl/middleware';
import { NextRequest, NextResponse } from 'next/server';
import { log } from '@/lib/logger';
import { routing } from './app/i18n/routing';
import { applyCacheControl, CACHE_CONTROL } from './lib/cache/policies';
import {
    detectEdgeSignals,
    EDGE_HEADER_DEVICE_TIER,
    EDGE_HEADER_NETWORK_SPEED,
} from './lib/performance/edgeDetection';
import { getMarketFromGeoCountry, isCountryMarketPath } from './lib/internationalMarkets';
import { rateLimitDocumentRequestAsync, rateLimitMiddlewareAsync } from './middleware/rateLimiting';
import { checkRedirect } from './middleware/redirects';
import { evaluateWafRequest } from './server/security/waf';
import {
    emitWafBlockSecurityEvent,
    recordApiRequest,
    hashClientIp,
} from './server/security/securityEventAggregator';
import { getJwtSecret as resolveJwtSecret } from './server/security/jwtSecret';
import { getClientIp } from './server/utils/rateLimit';

type Locale = 'pl' | 'en' | 'de';
type LegacyInternationalLanding = {
    locale: Locale;
    pathname: string;
};

const MARKET_TO_LEGACY_LANDING: Record<string, LegacyInternationalLanding> = {
    poland: {
        locale: 'pl',
        pathname: '/international-plastic-surgery-poland',
    },
    uk: {
        locale: 'en',
        pathname: '/plastic-surgery-uk-patients',
    },
    germany: {
        locale: 'de',
        pathname: '/plastic-surgery-germany-patients',
    },
    usa: {
        locale: 'en',
        pathname: '/plastic-surgery-usa-patients',
    },
};

const intlMiddleware = createMiddleware(routing);

function detectLocale(request: NextRequest): Locale {
    const cookieLocale = request.cookies.get('NEXT_LOCALE')?.value;
    if (cookieLocale && routing.locales.includes(cookieLocale as Locale)) {
        return cookieLocale as Locale;
    }

    const acceptLanguage = request.headers.get('accept-language');
    if (acceptLanguage) {
        const parsed = acceptLanguage
            .split(',')
            .map((entry) => {
                const [langTag, ...params] = entry.trim().split(';');
                const qParam = params.find((parameter) => parameter.trim().startsWith('q='));
                const q = qParam ? parseFloat(qParam.trim().substring(2)) : 1.0;
                return { lang: langTag.trim().toLowerCase(), q: Number.isNaN(q) ? 0 : q };
            })
            .filter(({ q }) => q > 0)
            .sort((left, right) => right.q - left.q);

        for (const { lang } of parsed) {
            const primary = lang.split('-')[0];
            if (routing.locales.includes(primary as Locale)) {
                return primary as Locale;
            }
        }
    }

    return 'pl';
}

const STATIC_FILE_PATTERN =
    /\.(?:png|jpg|jpeg|gif|webp|avif|svg|ico|woff|woff2|ttf|otf|mp4|mp3|pdf)$/i;
const SITEMAP_FILE_PATTERN =
    /^\/(?:(?:sitemap(?:-[a-z]{2}|-international)?|(?:procedures|staff|image|news|video|local-seo)-sitemap)\.xml|local-seo-sitemap\/\d+\.xml)$/i;

function appendRequestOverrideHeaders(
    response: NextResponse,
    requestId: string,
    cspNonce: string
): void {
    const existingOverrides = response.headers.get('x-middleware-override-headers');
    const overrideSet = new Set(
        (existingOverrides ?? '')
            .split(',')
            .map((value) => value.trim())
            .filter((value) => value.length > 0)
    );

    overrideSet.add('x-request-id');
    overrideSet.add('x-geo-country');
    overrideSet.add('x-nonce');
    overrideSet.add('x-csp-nonce');
    overrideSet.add(EDGE_HEADER_DEVICE_TIER);
    overrideSet.add(EDGE_HEADER_NETWORK_SPEED);
    overrideSet.add(PERFORMANCE_CANARY_HEADER);
    overrideSet.add(PERFORMANCE_CANARY_BUCKET_HEADER);
    overrideSet.add(PERFORMANCE_CANARY_PERCENT_HEADER);

    response.headers.set('x-middleware-override-headers', Array.from(overrideSet).join(','));
    response.headers.set('x-middleware-request-x-request-id', requestId);
    response.headers.set('x-request-id', requestId);
    response.headers.set('x-middleware-request-x-nonce', cspNonce);
    response.headers.set('x-nonce', cspNonce);
    response.headers.set('x-middleware-request-x-csp-nonce', cspNonce);
    response.headers.set('x-csp-nonce', cspNonce);
    if (response.headers.has('x-geo-country')) {
        response.headers.set(
            'x-middleware-request-x-geo-country',
            response.headers.get('x-geo-country')!
        );
    }
    if (response.headers.has(EDGE_HEADER_DEVICE_TIER)) {
        response.headers.set(
            `x-middleware-request-${EDGE_HEADER_DEVICE_TIER}`,
            response.headers.get(EDGE_HEADER_DEVICE_TIER)!
        );
    }
    if (response.headers.has(EDGE_HEADER_NETWORK_SPEED)) {
        response.headers.set(
            `x-middleware-request-${EDGE_HEADER_NETWORK_SPEED}`,
            response.headers.get(EDGE_HEADER_NETWORK_SPEED)!
        );
    }

    if (response.headers.has(PERFORMANCE_CANARY_HEADER)) {
        response.headers.set(
            `x-middleware-request-${PERFORMANCE_CANARY_HEADER}`,
            response.headers.get(PERFORMANCE_CANARY_HEADER)!
        );
    }

    if (response.headers.has(PERFORMANCE_CANARY_BUCKET_HEADER)) {
        response.headers.set(
            `x-middleware-request-${PERFORMANCE_CANARY_BUCKET_HEADER}`,
            response.headers.get(PERFORMANCE_CANARY_BUCKET_HEADER)!
        );
    }

    if (response.headers.has(PERFORMANCE_CANARY_PERCENT_HEADER)) {
        response.headers.set(
            `x-middleware-request-${PERFORMANCE_CANARY_PERCENT_HEADER}`,
            response.headers.get(PERFORMANCE_CANARY_PERCENT_HEADER)!
        );
    }
}

const ADMIN_PAGE_PATTERN = /^\/(pl|en|de)?\/?admin(\/.*)?$/;
const ADMIN_LOGIN_PATTERN = /^\/(pl|en|de)?\/?admin\/login$/;
const PROTECTED_API_PREFIXES = ['/api/auth/me', '/api/auth/password', '/api/dashboard'];
const PERSONALIZED_API_PREFIXES = [
    '/api/auth/me',
    '/api/dashboard',
    '/api/patients',
    '/api/bookings',
    '/api/user/preferences',
];
const SEMI_DYNAMIC_API_PREFIXES = [
    '/api/services',
    '/api/specialties',
    '/api/sitemap',
    '/api/data',
];
const SEMI_DYNAMIC_API_EXACT_PATHS = ['/api/news', '/api/staff', '/api/procedures'];
const SEMI_DYNAMIC_API_EXCLUDED_PATHS = new Set<string>(['/api/procedures/price-list/updates']);
const HASHED_ASSET_PATTERN = /(?:^|[._-])[a-f0-9]{8,}(?:[._-]|\.)/i;
const WAF_AUDIT_LOG_HEADERS = process.env.WAF_AUDIT_LOG_HEADERS !== 'false';
type PrefetchProfile = 'constrained' | 'standard' | 'aggressive';
type CanaryIdentifierSource = 'user' | 'ip' | 'unknown';

type CanaryAssignment = {
    enabled: boolean;
    bucket: number;
    rolloutPercentage: number;
    identifierSource: CanaryIdentifierSource;
};

const PERFORMANCE_CANARY_COOKIE = 'amc_perf_canary';
const PERFORMANCE_CANARY_BUCKET_COOKIE = 'amc_perf_canary_bucket';
const PERFORMANCE_CANARY_HEADER = 'x-amc-performance-canary';
const PERFORMANCE_CANARY_BUCKET_HEADER = 'x-amc-performance-canary-bucket';
const PERFORMANCE_CANARY_PERCENT_HEADER = 'x-amc-performance-canary-pct';
const BF_CACHE_FRIENDLY_DOCUMENT_CACHE_CONTROL = 'private, no-cache, max-age=0, must-revalidate';

const CSP_SCRIPT_SOURCES = [
    "'self'",
    'https://js.hcaptcha.com',
    'https://newassets.hcaptcha.com',
    'https://hcaptcha.com',
    'https://va.vercel-scripts.com',
    'https://vercel.live',
    'https://www.googletagmanager.com',
    'https://embedsocial.com',
];
const CSP_SCRIPT_HASH_SOURCES = [
    // Allow known-safe inline JSON-LD payloads on homepage without re-introducing dynamic nonce reads.
    "'sha256-kgrMx0TkHqeBFROhyo4efT90N7g2WRbFHrj/tMMmTdA='",
    "'sha256-BxK6zyiY6KncJ0duIkIBThQrhue5f+DPLnNYs5iTdcM='",
    // Allow inline script in node_modules_0r1dwin bundle (Lighthouse audit: sha256-jzvW...).
    "'sha256-jzvWBoD1rDQhQKCXh8K3Y08oBaK1+zWAGGRMBZhwLWo='",
];

const CSP_REPORT_GROUP = 'csp-endpoint';
const CSP_REPORT_ENDPOINT = '/api/security/csp-report';

function buildContentSecurityPolicy(cspNonce: string): string {
    const nonceSource = `'nonce-${cspNonce}'`;
    const scriptSources = [nonceSource, ...CSP_SCRIPT_HASH_SOURCES, ...CSP_SCRIPT_SOURCES];
    const connectSources = [
        "'self'",
        'https:',
        'wss:',
        'https://hcaptcha.com',
        'https://newassets.hcaptcha.com',
        'https://va.vercel-scripts.com',
        'https://vitals.vercel-insights.com',
    ];

    if (process.env.NODE_ENV === 'development') {
        scriptSources.push("'unsafe-eval'");
        connectSources.push('http://127.0.0.1:*');
    }

    const scriptSrc = scriptSources.join(' ');
    const connectSrc = connectSources.join(' ');

    return [
        "default-src 'self'",
        `script-src ${scriptSrc}`,
        `script-src-elem ${scriptSrc}`,
        "script-src-attr 'none'",
        "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://embedsocial.com",
        "img-src 'self' data: https: blob:",
        "media-src 'self' https://*.r2.dev https://*.r2.cloudflarestorage.com blob:",
        "font-src 'self' data: https://fonts.gstatic.com",
        `connect-src ${connectSrc}`,
        "worker-src 'self' blob:",
        "child-src 'self' blob:",
        "frame-src 'self' https://js.hcaptcha.com https://newassets.hcaptcha.com https://hcaptcha.com https://www.youtube.com https://www.youtube-nocookie.com https://embedsocial.com https://*.embedsocial.com",
        "object-src 'none'",
        "frame-ancestors 'none'",
        "base-uri 'self'",
        "form-action 'self'",
        `report-to ${CSP_REPORT_GROUP}`,
        `report-uri ${CSP_REPORT_ENDPOINT}`,
    ].join('; ');
}

function applySecurityHeaders(response: NextResponse, cspNonce: string): void {
    response.headers.set('Content-Security-Policy', buildContentSecurityPolicy(cspNonce));
    response.headers.set(
        'Report-To',
        JSON.stringify({
            group: CSP_REPORT_GROUP,
            max_age: 10886400,
            endpoints: [{ url: CSP_REPORT_ENDPOINT }],
        })
    );
    response.headers.set('Reporting-Endpoints', `${CSP_REPORT_GROUP}="${CSP_REPORT_ENDPOINT}"`);
    response.headers.set('X-Content-Type-Options', 'nosniff');
    response.headers.set('X-Frame-Options', 'DENY');
    response.headers.set('X-XSS-Protection', '1; mode=block');
    response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
    response.headers.set(
        'Permissions-Policy',
        'camera=(), microphone=(), geolocation=(), payment=(self)'
    );
    response.headers.set(
        'Strict-Transport-Security',
        'max-age=63072000; includeSubDomains; preload'
    );
}

function headersToAuditObject(headers: Headers): Record<string, string> {
    const result: Record<string, string> = {};

    headers.forEach((value, key) => {
        result[key] = value.length > 1024 ? `${value.slice(0, 1024)}...[truncated]` : value;
    });

    return result;
}

function isProtectedApiPath(pathname: string): boolean {
    return PROTECTED_API_PREFIXES.some(
        (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
    );
}

function detectBrowserFamilyFromRequest(request: NextRequest): string {
    const ua = request.headers.get('user-agent') ?? '';
    if (/\bEdg\//i.test(ua)) return 'edge';
    if (/\bFirefox\//i.test(ua)) return 'firefox';
    if (/\bCriOS\//i.test(ua) || /\bChrome\//i.test(ua)) return 'chrome';
    if (/\bSafari\//i.test(ua) && !/\bChrome\//i.test(ua)) return 'safari';
    return 'other';
}

function getRequestAuthState(request: NextRequest): 'anonymous' | 'authenticated' {
    const authHeader = request.headers.get('authorization');
    if (authHeader && authHeader.startsWith('Bearer ')) return 'authenticated';
    if (request.cookies.get('admin_token')?.value) return 'authenticated';
    return 'anonymous';
}

function getEndpointCategory(pathname: string): string {
    if (!pathname.startsWith('/api')) return 'document';
    if (pathname.startsWith('/api/auth/')) return 'auth';
    if (pathname.startsWith('/api/admin/')) return 'admin';
    if (pathname.startsWith('/api/procedures/price-list/updates')) return 'sse';
    if (pathname.startsWith('/api/procedures/')) return 'procedures';
    if (pathname.startsWith('/api/news/')) return 'news';
    if (pathname.startsWith('/api/staff/')) return 'staff';
    if (
        pathname.startsWith('/api/contact') ||
        pathname.startsWith('/api/bookings/consultation') ||
        pathname.startsWith('/api/medical-travel/dossier/email')
    ) {
        return 'forms';
    }
    if (pathname.includes('/upload') || pathname.startsWith('/api/optimize-image')) return 'uploads';
    if (pathname.startsWith('/api/health')) return 'health';
    return 'api-other';
}

function matchesPrefix(pathname: string, prefixes: string[]): boolean {
    return prefixes.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
}

function shouldUseSemiDynamicApiCache(request: NextRequest): boolean {
    const { pathname, searchParams } = request.nextUrl;
    if (SEMI_DYNAMIC_API_EXCLUDED_PATHS.has(pathname)) {
        return false;
    }

    if (matchesPrefix(pathname, SEMI_DYNAMIC_API_PREFIXES)) {
        return true;
    }

    if (!SEMI_DYNAMIC_API_EXACT_PATHS.includes(pathname)) {
        return false;
    }

    // Preserve admin freshness and draft views as no-store to avoid stale-sensitive leakage.
    if (searchParams.get('admin_fresh') === 'true' || searchParams.get('active_only') === 'false') {
        return false;
    }

    return true;
}

function isVersionedStaticAsset(pathname: string): boolean {
    if (pathname.startsWith('/_next/static/')) {
        return true;
    }

    return HASHED_ASSET_PATTERN.test(pathname);
}

function isPublicAssetPath(pathname: string): boolean {
    return (
        pathname.startsWith('/Gallery/') ||
        pathname.startsWith('/uploads/') ||
        pathname.startsWith('/images/') ||
        pathname.startsWith('/media/')
    );
}

function isPublicSemiDynamicPath(pathname: string): boolean {
    return (
        pathname === '/sitemap.xml' ||
        pathname === '/sitemap-en.xml' ||
        pathname === '/sitemap-pl.xml' ||
        pathname === '/sitemap-de.xml' ||
        pathname === '/sitemap-international.xml' ||
        pathname === '/procedures-sitemap.xml' ||
        pathname === '/staff-sitemap.xml' ||
        pathname === '/image-sitemap.xml' ||
        pathname === '/news-sitemap.xml' ||
        pathname === '/video-sitemap.xml' ||
        pathname === '/local-seo-sitemap.xml' ||
        pathname.startsWith('/local-seo-sitemap/') ||
        pathname === '/robots.txt' ||
        pathname === '/manifest.json' ||
        pathname === '/sw.js' ||
        pathname.startsWith('/workbox-')
    );
}

function isThirdPartyProxyPath(pathname: string): boolean {
    if (pathname === '/third-party' || pathname.startsWith('/third-party/')) {
        return true;
    }

    return /^\/(pl|en|de)\/third-party(?:\/|$)/.test(pathname);
}

function isLocaleAgnosticAppRoute(pathname: string): boolean {
    return pathname === '/media-proxy' || pathname.startsWith('/media-proxy/');
}

function isAdminPage(pathname: string): boolean {
    return ADMIN_PAGE_PATTERN.test(pathname) && !ADMIN_LOGIN_PATTERN.test(pathname);
}

function shouldPreserveNoStoreDocumentPolicy(pathname: string): boolean {
    return isAdminPage(pathname) || pathname.includes('/admin/');
}

function getJwtSecret(): string | null {
    return resolveJwtSecret({
        context: 'proxy',
        allowDevelopmentFallback: true,
        throwOnMissingInProduction: false,
    });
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
    startedAt: number,
    cspNonce: string
): NextResponse {
    const canaryAssignment = resolveCanaryAssignment(request);

    applyNetworkAwarePrefetchHeaders(response, request);
    applySecurityHeaders(response, cspNonce);
    // Keep API/admin protections intact, but force a bfcache-friendly policy on
    // real HTML document navigations. This prevents dynamic route defaults
    // (`no-store`) from disabling instant back/forward restoration.
    const requestAccept = request.headers.get('accept')?.toLowerCase() ?? '';
    const isHtmlDocumentNavigation =
        request.method === 'GET' &&
        !request.nextUrl.pathname.startsWith('/api') &&
        requestAccept.includes('text/html');
    // Only apply the bfcache-friendly policy to actual HTML document responses (2xx).
    // Redirect responses (3xx) must not carry document Cache-Control directives —
    // Safari in particular can mis-apply them and create redirect-caching anomalies.
    const isSuccessfulDocumentResponse = isHtmlDocumentNavigation && response.status < 300;
    if (
        isSuccessfulDocumentResponse &&
        !shouldPreserveNoStoreDocumentPolicy(request.nextUrl.pathname)
    ) {
        response.headers.set('Cache-Control', BF_CACHE_FRIENDLY_DOCUMENT_CACHE_CONTROL);
    }
    response.headers.set('x-request-id', requestId);
    response.headers.set('x-amc-cache-policy', response.headers.get('cache-control') ?? 'unset');
    response.headers.set('x-amc-edge-runtime-ms', String(Date.now() - startedAt));
    response.headers.set(PERFORMANCE_CANARY_HEADER, canaryAssignment.enabled ? '1' : '0');
    response.headers.set(PERFORMANCE_CANARY_BUCKET_HEADER, String(canaryAssignment.bucket));
    response.headers.set(
        PERFORMANCE_CANARY_PERCENT_HEADER,
        String(canaryAssignment.rolloutPercentage)
    );
    response.cookies.set(PERFORMANCE_CANARY_COOKIE, canaryAssignment.enabled ? '1' : '0', {
        httpOnly: false,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        maxAge: 60 * 60 * 24 * 30,
        path: '/',
    });
    response.cookies.set(PERFORMANCE_CANARY_BUCKET_COOKIE, String(canaryAssignment.bucket), {
        httpOnly: false,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        maxAge: 60 * 60 * 24 * 30,
        path: '/',
    });

    if (WAF_AUDIT_LOG_HEADERS && request.nextUrl.pathname.startsWith('/api')) {
        log.info('Security audit trail', {
            route: request.nextUrl.pathname,
            requestId,
            method: request.method,
            status: response.status,
            requestHeaders: headersToAuditObject(request.headers),
            responseHeaders: headersToAuditObject(response.headers),
        });
    }

    log.info('Request completed', {
        route: request.nextUrl.pathname,
        requestId,
        method: request.method,
        status: response.status,
        durationMs: Date.now() - startedAt,
        canaryEnabled: canaryAssignment.enabled,
        canaryBucket: canaryAssignment.bucket,
        canaryRolloutPercentage: canaryAssignment.rolloutPercentage,
        canaryIdentifierSource: canaryAssignment.identifierSource,
    });
    return response;
}

function resolvePrefetchProfile(request: NextRequest): PrefetchProfile {
    const saveData = request.headers.get('save-data') === 'on';
    const ect = request.headers.get('ect') ?? '';
    const downlinkRaw = request.headers.get('downlink');
    const downlink = downlinkRaw ? Number.parseFloat(downlinkRaw) : Number.NaN;

    if (saveData || ect === '2g' || ect === 'slow-2g') {
        return 'constrained';
    }

    if ((Number.isFinite(downlink) && downlink >= 8) || ect === '4g') {
        return 'aggressive';
    }

    return 'standard';
}

/**
 * Network-aware prefetch header injection — DISABLED.
 *
 * Previously this injected `Link: rel=prefetch` headers for document routes
 * on every GET response, causing edge request amplification: each prefetched
 * URL hit the global middleware matcher, and non-locale paths triggered
 * redirects, doubling the edge request count per page view.
 *
 * Only the observability header (`x-amc-prefetch-profile`) is retained so
 * downstream analytics can still see the client's network tier.
 */
function applyNetworkAwarePrefetchHeaders(response: NextResponse, request: NextRequest): void {
    if (request.method !== 'GET' || request.nextUrl.pathname.startsWith('/api')) {
        return;
    }

    const profile = resolvePrefetchProfile(request);
    response.headers.set('x-amc-prefetch-profile', profile);

    // Document prefetch Link headers removed to prevent edge request amplification.
    // Static asset preload (e.g. hero image) is handled in LandingPreloadHints instead.
}

function detectGeoCountry(request: NextRequest): string {
    return (
        request.headers.get('x-vercel-ip-country') ??
        (request as NextRequest & { geo?: { country?: string } }).geo?.country ??
        ''
    );
}

function getLegacyInternationalLandingPath(marketSlug: string | null): string | null {
    if (!marketSlug) {
        return null;
    }

    const landing = MARKET_TO_LEGACY_LANDING[marketSlug];
    if (!landing) {
        return null;
    }

    return `/${landing.locale}${landing.pathname}`;
}

function isLocaleInternationalPath(pathname: string): boolean {
    const segments = pathname.split('/').filter(Boolean);
    return (
        segments.length === 2 &&
        routing.locales.includes(segments[0] as Locale) &&
        segments[1] === 'international'
    );
}

function parseRolloutPercentage(raw: string | undefined): number {
    if (!raw) return 100;

    const parsed = Number.parseInt(raw, 10);
    if (!Number.isFinite(parsed)) return 100;

    return Math.max(0, Math.min(100, parsed));
}

function resolvePerformanceCanaryRolloutPercentage(): number {
    return parseRolloutPercentage(
        process.env.PERFORMANCE_CANARY_PCT ??
            process.env.NEXT_PUBLIC_PERFORMANCE_CANARY_PCT ??
            process.env.ROLLOUT_PERFORMANCE_CANARY_PCT
    );
}

function deterministicBucket(input: string): number {
    let hash = 5381;

    for (let index = 0; index < input.length; index += 1) {
        hash = ((hash << 5) + hash + input.charCodeAt(index)) >>> 0;
    }

    return hash % 100;
}

function resolveCanaryAssignment(request: NextRequest): CanaryAssignment {
    const rolloutPercentage = resolvePerformanceCanaryRolloutPercentage();
    const userIdentifier = request.headers.get('x-user-id') ?? request.headers.get('x-auth-sub');

    let identifierSource: CanaryIdentifierSource = 'unknown';
    let identifierSeed = 'anonymous';

    if (userIdentifier) {
        identifierSource = 'user';
        identifierSeed = `user:${userIdentifier}`;
    } else {
        const clientIp = getClientIp(request);
        if (clientIp) {
            identifierSource = 'ip';
            identifierSeed = `ip:${clientIp}`;
        }
    }

    const bucket = deterministicBucket(identifierSeed);

    return {
        enabled: bucket < rolloutPercentage,
        bucket,
        rolloutPercentage,
        identifierSource,
    };
}

export default async function proxy(request: NextRequest): Promise<NextResponse> {
    const pathname = request.nextUrl.pathname;
    const requestId = request.headers.get('x-request-id') ?? crypto.randomUUID();
    const cspNonce = crypto.randomUUID().replace(/-/g, '');
    const startedAt = Date.now();

    /**
     * Prefetch request bypass — prevent redirect amplification.
     *
     * Browsers send `Purpose: prefetch` or `Sec-Purpose: prefetch` when
     * executing `<link rel="prefetch">` or `<Link>` auto-prefetch.
     * We allow a fast-path for public pages, but never bypass protected
     * admin/API surfaces where auth gating must still execute.
     */
    const isPrefetch =
        request.headers.get('purpose') === 'prefetch' ||
        request.headers.get('sec-purpose') === 'prefetch' ||
        request.headers.get('x-purpose') === 'prefetch' ||
        request.headers.get('sec-fetch-purpose') === 'prefetch';

    const isProtectedPrefetchPath =
        isAdminPage(pathname) || isProtectedApiPath(pathname) || pathname.startsWith('/api/admin');

    if (isPrefetch && !isProtectedPrefetchPath) {
        const prefetchRequestHeaders = new Headers(request.headers);
        prefetchRequestHeaders.set('x-request-id', requestId);
        prefetchRequestHeaders.set('x-nonce', cspNonce);
        prefetchRequestHeaders.set('x-csp-nonce', cspNonce);

        const prefetchResponse = NextResponse.next({
            request: { headers: prefetchRequestHeaders },
        });
        return finalizeResponse(prefetchResponse, request, requestId, startedAt, cspNonce);
    }

    const requestHeaders = new Headers(request.headers);
    requestHeaders.set('x-request-id', requestId);
    requestHeaders.set('x-nonce', cspNonce);
    requestHeaders.set('x-csp-nonce', cspNonce);

    const geoCountry = detectGeoCountry(request);
    if (geoCountry) {
        requestHeaders.set('x-geo-country', geoCountry);
    }

    const edgeSignals = detectEdgeSignals(requestHeaders);
    requestHeaders.set(EDGE_HEADER_DEVICE_TIER, edgeSignals.deviceTier);
    requestHeaders.set(EDGE_HEADER_NETWORK_SPEED, edgeSignals.networkSpeed);
    const canaryAssignment = resolveCanaryAssignment(request);
    requestHeaders.set(PERFORMANCE_CANARY_HEADER, canaryAssignment.enabled ? '1' : '0');
    requestHeaders.set(PERFORMANCE_CANARY_BUCKET_HEADER, String(canaryAssignment.bucket));
    requestHeaders.set(
        PERFORMANCE_CANARY_PERCENT_HEADER,
        String(canaryAssignment.rolloutPercentage)
    );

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

        if (isVersionedStaticAsset(pathname)) {
            applyCacheControl(
                passthrough.headers,
                CACHE_CONTROL.IMMUTABLE_VERSIONED_ASSET,
                'Accept'
            );
        } else if (isPublicAssetPath(pathname)) {
            applyCacheControl(passthrough.headers, CACHE_CONTROL.PUBLIC_ASSET_SWR_LONG, 'Accept');
        } else if (isPublicSemiDynamicPath(pathname)) {
            applyCacheControl(passthrough.headers, CACHE_CONTROL.SEMI_DYNAMIC_SWR);
        }

        return finalizeResponse(passthrough, request, requestId, startedAt, cspNonce);
    }

    // Check for URL redirects (before rate limiting and WAF to avoid unnecessary processing)
    const redirectResponse = await checkRedirect(request);
    if (redirectResponse) {
        return finalizeResponse(redirectResponse, request, requestId, startedAt, cspNonce);
    }

    const documentRateLimitResponse = await rateLimitDocumentRequestAsync(request);
    if (documentRateLimitResponse) {
        return finalizeResponse(documentRateLimitResponse, request, requestId, startedAt, cspNonce);
    }

    const wafDecision = evaluateWafRequest(request, { requestId, geoCountry });
    const endpointCategory = getEndpointCategory(pathname);
    const authState = getRequestAuthState(request);
    const browserFamily = detectBrowserFamilyFromRequest(request);

    if (pathname.startsWith('/api')) {
        recordApiRequest();
    }

    requestHeaders.set('x-waf-mode', wafDecision.mode);
    requestHeaders.set('x-waf-action', wafDecision.action);
    requestHeaders.set('x-waf-score', String(wafDecision.anomalyScore));
    if (wafDecision.rateLimitSource) {
        requestHeaders.set('x-waf-rate-limit-source', wafDecision.rateLimitSource);
    }

    if (wafDecision.matches.length > 0) {
        log.warn('WAF evaluation result', {
            route: pathname,
            requestId,
            method: request.method,
            endpointCategory,
            authState,
            browserFamily,
            wafMode: wafDecision.mode,
            wafAction: wafDecision.action,
            wafScore: wafDecision.anomalyScore,
            wafWouldBlock: wafDecision.wouldBlock,
            wafReason: wafDecision.reason,
            wafRateLimitSource: wafDecision.rateLimitSource,
            wafMatches: wafDecision.matches,
            geoCountry,
        });
    }

    if (wafDecision.rateLimitSource || wafDecision.matches.some((match) => match.ruleId.startsWith('ddos-http-flood-'))) {
        const floodRuleIds = wafDecision.matches
            .filter((match) => match.ruleId.startsWith('ddos-http-flood-'))
            .map((match) => match.ruleId);
        log.warn('waf_throttle_event', {
            route: pathname,
            requestId,
            method: request.method,
            endpointCategory,
            authState,
            browserFamily,
            wafMode: wafDecision.mode,
            action: wafDecision.action,
            rateLimitSource: wafDecision.rateLimitSource ?? null,
            floodRuleIds,
            retryAfterSeconds: wafDecision.retryAfterSeconds ?? null,
        });
    }

    if (wafDecision.wouldBlock && wafDecision.matches.length > 0) {
        const clientIp = getClientIp(request);
        emitWafBlockSecurityEvent({
            ipHashed: hashClientIp(clientIp),
            anomalyScore: wafDecision.anomalyScore,
            triggeredRules: wafDecision.matches.map((match) => match.ruleId),
            action: wafDecision.action,
            reason: wafDecision.reason,
            endpoint: pathname,
            method: request.method,
            geoCountry,
        });
    }

    if (wafDecision.mode === 'enforce' && wafDecision.action !== 'allow') {
        const headers = new Headers({
            'x-request-id': requestId,
            'x-waf-action': wafDecision.action,
            'x-waf-score': String(wafDecision.anomalyScore),
            'x-rate-limit-layer': 'waf',
            'x-rate-limit-source': wafDecision.rateLimitSource ?? 'waf',
            'x-rate-limit-endpoint-category': endpointCategory,
        });

        if (wafDecision.rateLimitSource) {
            headers.set('x-waf-rate-limit-source', wafDecision.rateLimitSource);
        }

        if (wafDecision.retryAfterSeconds) {
            headers.set('Retry-After', String(wafDecision.retryAfterSeconds));
        }

        if (wafDecision.action === 'challenge') {
            headers.set('x-amc-bot-challenge', 'required');
            const challengeResponse = NextResponse.json(
                {
                    success: false,
                    error: 'Bot challenge required',
                    requestId,
                    challenge:
                        'Provide hCaptcha token header x-hcaptcha-token or valid JS challenge proof.',
                },
                {
                    status: wafDecision.statusCode,
                    headers,
                }
            );

            return finalizeResponse(challengeResponse, request, requestId, startedAt, cspNonce);
        }

        const blockedResponse = NextResponse.json(
            {
                success: false,
                error: 'Request blocked by WAF policy',
                requestId,
            },
            {
                status: wafDecision.statusCode,
                headers,
            }
        );

        return finalizeResponse(blockedResponse, request, requestId, startedAt, cspNonce);
    }

    if (isAdminPage(pathname) || isProtectedApiPath(pathname) || pathname.startsWith('/api/admin')) {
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

                return finalizeResponse(
                    unauthorizedResponse,
                    request,
                    requestId,
                    startedAt,
                    cspNonce
                );
            }

            const localePrefix = pathname.split('/').filter(Boolean)[0];
            const locale = routing.locales.includes(localePrefix as Locale)
                ? localePrefix
                : detectLocale(request);

            const loginUrl = request.nextUrl.clone();
            loginUrl.pathname = `/${locale}/admin/login`;
            const redirectResponse = NextResponse.redirect(loginUrl);
            appendRequestOverrideHeaders(redirectResponse, requestId, cspNonce);
            return finalizeResponse(redirectResponse, request, requestId, startedAt, cspNonce);
        }
    }

    if (pathname.startsWith('/api')) {
        const rateLimitResponse = await rateLimitMiddlewareAsync(request);
        if (rateLimitResponse) {
            return finalizeResponse(rateLimitResponse, request, requestId, startedAt, cspNonce);
        }
    }

    if (pathname.startsWith('/api')) {
        const apiResponse = NextResponse.next({
            request: {
                headers: requestHeaders,
            },
        });

        if (request.method !== 'GET' && request.method !== 'HEAD') {
            applyCacheControl(apiResponse.headers, CACHE_CONTROL.NO_STORE);
        } else if (matchesPrefix(pathname, PERSONALIZED_API_PREFIXES)) {
            applyCacheControl(
                apiResponse.headers,
                CACHE_CONTROL.PRIVATE_SHORT_LIVED,
                'Authorization, Cookie, x-request-id'
            );
        } else if (shouldUseSemiDynamicApiCache(request)) {
            applyCacheControl(
                apiResponse.headers,
                CACHE_CONTROL.SEMI_DYNAMIC_SWR,
                'Accept-Encoding'
            );
        } else {
            applyCacheControl(apiResponse.headers, CACHE_CONTROL.NO_STORE);
        }

        return finalizeResponse(apiResponse, request, requestId, startedAt, cspNonce);
    }

    if (isLocaleInternationalPath(pathname)) {
        const forceCountrySelection = request.nextUrl.searchParams.get('select') === '1';
        const marketSlug = getMarketFromGeoCountry(geoCountry);
        const legacyLandingPath = getLegacyInternationalLandingPath(marketSlug);

        if (!forceCountrySelection && legacyLandingPath) {
            const redirectUrl = request.nextUrl.clone();
            redirectUrl.pathname = legacyLandingPath;
            const redirectResponse = NextResponse.redirect(redirectUrl, 307);
            appendRequestOverrideHeaders(redirectResponse, requestId, cspNonce);
            return finalizeResponse(redirectResponse, request, requestId, startedAt, cspNonce);
        }

        // No market match (or forced country selection): redirect to the canonical
        // /international URL (locale-agnostic route group) so the country-selection
        // page is served.  Preserve any existing query params (e.g. ?select=1).
        const redirectToInternational = request.nextUrl.clone();
        redirectToInternational.pathname = '/international';
        const redirectResponse = NextResponse.redirect(redirectToInternational, 308);
        appendRequestOverrideHeaders(redirectResponse, requestId, cspNonce);
        return finalizeResponse(redirectResponse, request, requestId, startedAt, cspNonce);
    }

    if (pathname === '/international') {
        const forceCountrySelection = request.nextUrl.searchParams.get('select') === '1';
        const marketSlug = getMarketFromGeoCountry(geoCountry);
        const legacyLandingPath = getLegacyInternationalLandingPath(marketSlug);

        if (!forceCountrySelection && legacyLandingPath) {
            const redirectUrl = request.nextUrl.clone();
            redirectUrl.pathname = legacyLandingPath;
            const redirectResponse = NextResponse.redirect(redirectUrl, 307);
            appendRequestOverrideHeaders(redirectResponse, requestId, cspNonce);
            return finalizeResponse(redirectResponse, request, requestId, startedAt, cspNonce);
        }

        // No market match (unknown geo or forced selection): serve the
        // (country-markets)/international/page.tsx route directly.
        // Previously this block had no explicit return, causing a fall-through
        // to the locale-detection redirect which produced an infinite cycle:
        //   /international → /pl/international (307) → /international (308) → …
        const internationalPassthrough = NextResponse.next({
            request: { headers: requestHeaders },
        });
        return finalizeResponse(internationalPassthrough, request, requestId, startedAt, cspNonce);
    }

    const countrySegments = pathname.split('/').filter(Boolean);
    const directMarketSlug = countrySegments.length === 1 ? countrySegments[0] : null;
    const directMarketLandingPath = getLegacyInternationalLandingPath(directMarketSlug);

    if (directMarketLandingPath) {
        const redirectUrl = request.nextUrl.clone();
        redirectUrl.pathname = directMarketLandingPath;
        const redirectResponse = NextResponse.redirect(redirectUrl, 308);
        appendRequestOverrideHeaders(redirectResponse, requestId, cspNonce);
        return finalizeResponse(redirectResponse, request, requestId, startedAt, cspNonce);
    }

    if (isCountryMarketPath(pathname)) {
        const marketResponse = NextResponse.next({
            request: {
                headers: requestHeaders,
            },
        });

        return finalizeResponse(marketResponse, request, requestId, startedAt, cspNonce);
    }

    if (isThirdPartyProxyPath(pathname)) {
        const proxyResponse = NextResponse.next({
            request: {
                headers: requestHeaders,
            },
        });

        return finalizeResponse(proxyResponse, request, requestId, startedAt, cspNonce);
    }

    if (isLocaleAgnosticAppRoute(pathname)) {
        const passthroughResponse = NextResponse.next({
            request: {
                headers: requestHeaders,
            },
        });

        return finalizeResponse(passthroughResponse, request, requestId, startedAt, cspNonce);
    }

    const hasLocalePrefix = routing.locales.some(
        (locale) => pathname === `/${locale}` || pathname.startsWith(`/${locale}/`)
    );
    if (!hasLocalePrefix) {
        const locale = detectLocale(request);
        const redirectUrl = request.nextUrl.clone();
        // Avoid trailing-slash on the root path: `/` → `/${locale}` not `/${locale}/`.
        // A trailing slash triggers an extra Next.js normalisation redirect (308)
        // which adds an unnecessary hop in the chain for every root-page visit.
        redirectUrl.pathname = pathname === '/' ? `/${locale}` : `/${locale}${pathname}`;
        const redirectResponse = NextResponse.redirect(redirectUrl);
        appendRequestOverrideHeaders(redirectResponse, requestId, cspNonce);
        return finalizeResponse(redirectResponse, request, requestId, startedAt, cspNonce);
    }

    const localeResponse = intlMiddleware(request);
    appendRequestOverrideHeaders(localeResponse, requestId, cspNonce);

    return finalizeResponse(localeResponse, request, requestId, startedAt, cspNonce);
}

/**
 * Middleware matcher — narrowed to prevent edge request amplification.
 *
 * Previously `/:path*` matched ALL requests including `_next/`, static
 * assets, and browser-initiated prefetches, causing every synthetic
 * request to be counted as an Edge Request / Function Invocation.
 *
 * The negative lookahead excludes:
 *   - `_next/`        — Next.js internal assets
 *   - `api/`          — handled separately inside the middleware body
 *     (kept here so WAF + rate-limiting still run; remove if not needed)
 *   - `static/`       — public static directory
 *   - files with extensions (e.g. `.png`, `.js`, `.ico`, `.xml`, `.json`)
 *
 * NOTE: `api/` is NOT excluded from the matcher because the middleware
 * applies WAF, rate-limiting, auth, and cache-control to API routes.
 * If you want to exclude specific API sub-paths, add them to the
 * negative lookahead explicitly.
 */
export const runtime = 'nodejs';

export const config = {
    matcher: ['/((?!_next|static|.*\\..*).*)'],
};
