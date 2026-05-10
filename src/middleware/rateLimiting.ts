import { NextRequest, NextResponse } from 'next/server';
import { checkTokenBucketRateLimit, getClientIp } from '@/server/utils/rateLimit';
import { checkDistributedRateLimit } from '@/server/utils/distributedRateLimit';
import { log } from '@/lib/logger';
import { emitRateLimitSecurityEvent } from '@/server/security/securityEventAggregator';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

type RateLimitConfig = {
    readLimit: number;
    writeLimit: number;
    authenticatedReadLimit: number;
    authenticatedWriteLimit: number;
    windowMs: number;
    readBurstAllowance?: number;
    writeBurstAllowance?: number;
    authenticatedReadBurstAllowance?: number;
    authenticatedWriteBurstAllowance?: number;
};

type RequestTier = 'public' | 'authenticated';

const READ_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);
const STATIC_FILE_PATTERN =
    /\.(?:png|jpg|jpeg|gif|webp|avif|svg|ico|woff|woff2|ttf|otf|mp4|mp3|pdf|js|css|map|txt|xml|json)$/i;
const SITEMAP_FILE_PATTERN = /^\/sitemap(?:-[a-z]{2}|-international)?\.xml$/i;

const DOCUMENT_ROUTE_LIMIT: RateLimitConfig = {
    // Allows normal browsing while damping obvious single-IP miss floods.
    readLimit: 180,
    writeLimit: 0,
    authenticatedReadLimit: 300,
    authenticatedWriteLimit: 0,
    windowMs: 60_000,
    readBurstAllowance: 60,
    authenticatedReadBurstAllowance: 90,
};

// ---------------------------------------------------------------------------
// Tiered rate limit configurations
// ---------------------------------------------------------------------------

/** Default: public read APIs (procedures, news, staff, etc.) — 60 req/min */
const DEFAULT_LIMIT: RateLimitConfig = {
    readLimit: 60,
    writeLimit: 12,
    authenticatedReadLimit: 120,
    authenticatedWriteLimit: 24,
    windowMs: 60_000,
};

const ENDPOINT_CONFIGS: Record<string, RateLimitConfig> = {
    // ── Public read APIs — 60 req/min per IP ──────────────────────────
    '/api/testimonials': {
        readLimit: 60,
        writeLimit: 8,
        authenticatedReadLimit: 120,
        authenticatedWriteLimit: 20,
        windowMs: 60_000,
    },
    '/api/optimize-image': {
        // Image optimization responses are cache-immutable (1yr). Bursts only
        // occur on cold first-load of gallery/hero sections; subsequent requests
        // hit CDN or browser cache.  Raise the public read limit and add a
        // burst allowance to absorb page-load spikes without 429s.
        readLimit: 300,
        writeLimit: 20,
        authenticatedReadLimit: 420,
        authenticatedWriteLimit: 40,
        windowMs: 60_000,
        readBurstAllowance: 120,
        authenticatedReadBurstAllowance: 160,
    },
    '/api/procedures/price-list/updates': {
        // SSE endpoint keeps one long-lived connection open. Increase allowance
        // for reconnect spikes (tab resume/network transitions) to avoid false 429s.
        readLimit: 240,
        writeLimit: 10,
        authenticatedReadLimit: 360,
        authenticatedWriteLimit: 20,
        windowMs: 60_000,
        readBurstAllowance: 80,
        authenticatedReadBurstAllowance: 120,
    },
    '/api/procedures/price-list': {
        // Price list reads are high-frequency during filtering/currency changes.
        // Keep sustained ceiling unchanged; add burst headroom to absorb short
        // same-IP fan-out without broadening abuse envelope.
        readLimit: 60,
        writeLimit: 10,
        authenticatedReadLimit: 120,
        authenticatedWriteLimit: 24,
        windowMs: 60_000,
        readBurstAllowance: 40,
        authenticatedReadBurstAllowance: 70,
    },
    '/api/admin/exchange-rates/refresh': {
        readLimit: 2,
        writeLimit: 2,
        authenticatedReadLimit: 4,
        authenticatedWriteLimit: 4,
        windowMs: 60_000,
    },
    '/api/cron/exchange-rates': {
        readLimit: 2,
        writeLimit: 2,
        authenticatedReadLimit: 4,
        authenticatedWriteLimit: 4,
        windowMs: 60_000,
    },

    // ── Contact/booking forms — 5 req/min per IP ──────────────────────
    '/api/contact': {
        readLimit: 5,
        writeLimit: 5,
        authenticatedReadLimit: 10,
        authenticatedWriteLimit: 10,
        windowMs: 60_000,
    },
    '/api/chatbot/message': {
        readLimit: 30,
        writeLimit: 12,
        authenticatedReadLimit: 60,
        authenticatedWriteLimit: 24,
        windowMs: 60_000,
    },
    '/api/bookings/consultation': {
        readLimit: 5,
        writeLimit: 5,
        authenticatedReadLimit: 20,
        authenticatedWriteLimit: 12,
        windowMs: 60_000,
    },
    '/api/medical-travel/dossier/email': {
        readLimit: 5,
        writeLimit: 5,
        authenticatedReadLimit: 16,
        authenticatedWriteLimit: 8,
        windowMs: 60_000,
    },

    // ── Authentication — 10 req/min per IP ────────────────────────────
    '/api/auth/login': {
        readLimit: 10,
        writeLimit: 10,
        authenticatedReadLimit: 15,
        authenticatedWriteLimit: 15,
        windowMs: 60_000,
    },
    '/api/auth/register': {
        readLimit: 8,
        writeLimit: 4,
        authenticatedReadLimit: 12,
        authenticatedWriteLimit: 6,
        windowMs: 60_000,
    },

    // ── Health/status — 30 req/min per IP ─────────────────────────────
    '/api/health': {
        readLimit: 30,
        writeLimit: 5,
        authenticatedReadLimit: 60,
        authenticatedWriteLimit: 10,
        windowMs: 60_000,
    },

    // ── Travel / maps ─────────────────────────────────────────────────
    '/api/medical-travel/maps/route-estimate': {
        readLimit: 15,
        writeLimit: 5,
        authenticatedReadLimit: 30,
        authenticatedWriteLimit: 10,
        windowMs: 60_000,
    },
    '/api/visits': {
        readLimit: 25,
        writeLimit: 12,
        authenticatedReadLimit: 40,
        authenticatedWriteLimit: 24,
        windowMs: 60_000,
    },

    // ── Procedure media uploads and chunk sessions ───────────────────
    '/api/procedures': {
        readLimit: 60,
        writeLimit: 10,
        authenticatedReadLimit: 120,
        authenticatedWriteLimit: 30,
        windowMs: 60_000,
    },

    // ── Admin quota controls ─────────────────────────────────────────
    '/api/admin/media/quotas': {
        readLimit: 30,
        writeLimit: 10,
        authenticatedReadLimit: 60,
        authenticatedWriteLimit: 20,
        windowMs: 60_000,
    },
};

// ---------------------------------------------------------------------------
// Async distributed middleware (primary entry point)
// ---------------------------------------------------------------------------

/**
 * Distributed rate limit middleware.
 *
 * Uses Redis sliding window (L2) as the authoritative store across all
 * Lambda instances, with an in-memory token bucket (L1) as a fast-path
 * to avoid Redis round-trips on obvious abuse.
 *
 * Falls back to in-memory-only if Redis is unreachable.
 */
export async function rateLimitMiddlewareAsync(request: NextRequest): Promise<NextResponse | null> {
    const pathname = request.nextUrl.pathname;

    if (!pathname.startsWith('/api') || pathname.startsWith('/api/_')) {
        return null;
    }

    const clientIdentifier = getClientIdentifier(request);
    const requestTier = getRequestTier(request);
    const authState = getAuthState(requestTier);
    const browserFamily = detectBrowserFamilyFromRequest(request);
    const endpointCategory = getEndpointCategory(pathname);

    const config = resolveConfig(pathname, requestTier);
    if (!config) return null;

    const requestMethod = (request.method || 'GET').toUpperCase();
    const isReadRequest = READ_METHODS.has(requestMethod);
    const limit = resolveLimit(config, isReadRequest, requestTier);
    const windowSeconds = Math.max(1, Math.floor(config.windowMs / 1000));

    const distributedKey = `${pathname}:${requestMethod}:${requestTier}:${clientIdentifier}`;

    try {
        const result = await checkDistributedRateLimit(distributedKey, {
            maxRequests: limit,
            windowSeconds,
        });

        if (!result.allowed) {
            emitRateLimitTelemetry({
                pathname,
                method: requestMethod,
                tier: requestTier,
                authState,
                browserFamily,
                endpointCategory,
                clientIdentifier,
                limit,
                remaining: result.remaining,
                source: result.source,
                layer: 'middleware',
                retryAfterSeconds: result.retryAfterSeconds,
                geoCountry: request.headers.get('x-vercel-ip-country') ?? undefined,
            });

            return buildRateLimitResponse({
                retryAfterSeconds: result.retryAfterSeconds,
                limit,
                remaining: result.remaining,
                tier: requestTier,
                isRead: isReadRequest,
                source: result.source,
                endpointCategory,
                layer: 'middleware',
            });
        }
    } catch {
        // Total failure — allow request (fail-open)
    }

    return null;
}

/**
 * Distributed limiter for non-API document routes.
 *
 * Runs in proxy before WAF to reduce CPU spent on repetitive invalid-path traffic.
 */
export async function rateLimitDocumentRequestAsync(
    request: NextRequest
): Promise<NextResponse | null> {
    const pathname = request.nextUrl.pathname;

    if (!shouldRateLimitDocumentPath(pathname)) {
        return null;
    }

    const requestMethod = (request.method || 'GET').toUpperCase();
    if (!READ_METHODS.has(requestMethod)) {
        return null;
    }

    const clientIdentifier = getClientIdentifier(request);
    const requestTier = getRequestTier(request);
    const authState = getAuthState(requestTier);
    const browserFamily = detectBrowserFamilyFromRequest(request);
    const endpointCategory = 'document';
    const limit = resolveLimit(DOCUMENT_ROUTE_LIMIT, true, requestTier);
    const windowSeconds = Math.max(1, Math.floor(DOCUMENT_ROUTE_LIMIT.windowMs / 1000));

    const distributedKey = `doc:${requestMethod}:${requestTier}:${clientIdentifier}`;

    try {
        const result = await checkDistributedRateLimit(distributedKey, {
            maxRequests: limit,
            windowSeconds,
        });

        if (!result.allowed) {
            emitRateLimitTelemetry({
                pathname,
                method: requestMethod,
                tier: requestTier,
                authState,
                browserFamily,
                endpointCategory,
                clientIdentifier,
                limit,
                remaining: result.remaining,
                source: result.source,
                layer: 'middleware',
                retryAfterSeconds: result.retryAfterSeconds,
                geoCountry: request.headers.get('x-vercel-ip-country') ?? undefined,
            });

            return buildRateLimitResponse({
                retryAfterSeconds: result.retryAfterSeconds,
                limit,
                remaining: result.remaining,
                tier: requestTier,
                isRead: true,
                source: result.source,
                endpointCategory,
                layer: 'middleware',
            });
        }
    } catch {
        // Fall back to in-memory limiter if distributed checks fail.
    }

    return rateLimitDocumentRequest(request);
}

// ---------------------------------------------------------------------------
// Synchronous fallback (backward-compatible, in-memory only)
// ---------------------------------------------------------------------------

export function rateLimitMiddleware(request: NextRequest): NextResponse | null {
    const pathname = request.nextUrl.pathname;

    if (!pathname.startsWith('/api') || pathname.startsWith('/api/_')) {
        return null;
    }

    const clientIdentifier = getClientIdentifier(request);
    const requestTier = getRequestTier(request);
    const authState = getAuthState(requestTier);
    const browserFamily = detectBrowserFamilyFromRequest(request);
    const endpointCategory = getEndpointCategory(pathname);

    const config = resolveConfig(pathname, requestTier);
    if (!config) return null;

    const requestMethod = (request.method || 'GET').toUpperCase();
    const isReadRequest = READ_METHODS.has(requestMethod);
    const limit = resolveLimit(config, isReadRequest, requestTier);

    const burstAllowance = isReadRequest
        ? requestTier === 'authenticated'
            ? (config.authenticatedReadBurstAllowance ?? 0)
            : (config.readBurstAllowance ?? 0)
        : requestTier === 'authenticated'
          ? (config.authenticatedWriteBurstAllowance ?? 0)
          : (config.writeBurstAllowance ?? 0);

    const result = safeCheckRateLimit({
        key: `rl:${pathname}:${requestMethod}:${requestTier}:${clientIdentifier}`,
        limit,
        windowMs: config.windowMs,
        burstAllowance,
    });

    if (!result) return null;

    if (!result.allowed) {
        emitRateLimitTelemetry({
            pathname,
            method: requestMethod,
            tier: requestTier,
            authState,
            browserFamily,
            endpointCategory,
            clientIdentifier,
            limit,
            remaining: 0,
            source: 'memory',
            layer: 'middleware',
            retryAfterSeconds: result.retryAfterSeconds,
            geoCountry: request.headers.get('x-vercel-ip-country') ?? undefined,
        });

        return buildRateLimitResponse({
            retryAfterSeconds: result.retryAfterSeconds,
            limit,
            remaining: 0,
            tier: requestTier,
            isRead: isReadRequest,
            source: 'memory',
            endpointCategory,
            layer: 'middleware',
        });
    }

    return null;
}

export function rateLimitDocumentRequest(request: NextRequest): NextResponse | null {
    const pathname = request.nextUrl.pathname;

    if (!shouldRateLimitDocumentPath(pathname)) {
        return null;
    }

    const requestMethod = (request.method || 'GET').toUpperCase();
    if (!READ_METHODS.has(requestMethod)) {
        return null;
    }

    const clientIdentifier = getClientIdentifier(request);
    const requestTier = getRequestTier(request);
    const authState = getAuthState(requestTier);
    const browserFamily = detectBrowserFamilyFromRequest(request);
    const endpointCategory = 'document';
    const limit = resolveLimit(DOCUMENT_ROUTE_LIMIT, true, requestTier);
    const burstAllowance =
        requestTier === 'authenticated'
            ? (DOCUMENT_ROUTE_LIMIT.authenticatedReadBurstAllowance ?? 0)
            : (DOCUMENT_ROUTE_LIMIT.readBurstAllowance ?? 0);

    const result = safeCheckRateLimit({
        key: `rl:doc:${requestMethod}:${requestTier}:${clientIdentifier}`,
        limit,
        windowMs: DOCUMENT_ROUTE_LIMIT.windowMs,
        burstAllowance,
    });

    if (!result) return null;

    if (!result.allowed) {
        emitRateLimitTelemetry({
            pathname,
            method: requestMethod,
            tier: requestTier,
            authState,
            browserFamily,
            endpointCategory,
            clientIdentifier,
            limit,
            remaining: 0,
            source: 'memory',
            layer: 'middleware',
            retryAfterSeconds: result.retryAfterSeconds,
            geoCountry: request.headers.get('x-vercel-ip-country') ?? undefined,
        });

        return buildRateLimitResponse({
            retryAfterSeconds: result.retryAfterSeconds,
            limit,
            remaining: 0,
            tier: requestTier,
            isRead: true,
            source: 'memory',
            endpointCategory,
            layer: 'middleware',
        });
    }

    return null;
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function resolveConfig(pathname: string, _requestTier: RequestTier): RateLimitConfig | null {
    const matched = Object.entries(ENDPOINT_CONFIGS).find(
        ([path]) => pathname === path || pathname.startsWith(`${path}/`)
    );
    if (matched) return matched[1];

    if (isPublicRoute(pathname)) return DEFAULT_LIMIT;

    // Admin APIs — 120 req/min per authenticated user
    if (pathname.startsWith('/api/admin')) {
        return {
            readLimit: 120,
            writeLimit: 60,
            authenticatedReadLimit: 120,
            authenticatedWriteLimit: 60,
            windowMs: 60_000,
        };
    }

    return DEFAULT_LIMIT;
}

function resolveLimit(config: RateLimitConfig, isRead: boolean, tier: RequestTier): number {
    if (isRead) {
        return tier === 'authenticated' ? config.authenticatedReadLimit : config.readLimit;
    }
    return tier === 'authenticated' ? config.authenticatedWriteLimit : config.writeLimit;
}

function buildRateLimitResponse(opts: {
    retryAfterSeconds: number;
    limit: number;
    remaining: number;
    tier: RequestTier;
    isRead: boolean;
    source: string;
    endpointCategory: string;
    layer: 'middleware';
}): NextResponse {
    return NextResponse.json(
        {
            success: false,
            error: 'Too many requests. Please try again later.',
            retryAfter: opts.retryAfterSeconds,
        },
        {
            status: 429,
            headers: {
                'Retry-After': opts.retryAfterSeconds.toString(),
                'X-RateLimit-Limit': opts.limit.toString(),
                'X-RateLimit-Remaining': opts.remaining.toString(),
                'X-RateLimit-Reset': (
                    Math.ceil(Date.now() / 1000) + opts.retryAfterSeconds
                ).toString(),
                'X-RateLimit-Tier': opts.tier,
                'X-RateLimit-Policy': opts.isRead ? 'public-read' : 'public-write',
                'X-RateLimit-Algorithm':
                    opts.source === 'redis' ? 'sliding-window' : 'token-bucket',
                'X-RateLimit-Source': opts.source,
                'X-RateLimit-Layer': opts.layer,
                'X-RateLimit-Endpoint-Category': opts.endpointCategory,
            },
        }
    );
}

function getClientIdentifier(request: NextRequest): string {
    const userIdHeader =
        request.headers.get('x-user-id') ||
        request.headers.get('x-admin-user-id') ||
        request.headers.get('x-auth-sub');

    if (userIdHeader && userIdHeader.trim().length > 0) {
        return `user:${userIdHeader.trim().toLowerCase()}`;
    }

    return `ip:${getClientIp(request)}`;
}

function safeCheckRateLimit(options: {
    key: string;
    limit: number;
    windowMs: number;
    burstAllowance: number;
}) {
    try {
        return checkTokenBucketRateLimit(options);
    } catch (error) {
        log.error('Rate limit check failed, allowing request', {
            key: options.key,
            limit: options.limit,
            windowMs: options.windowMs,
            burstAllowance: options.burstAllowance,
            error,
        });
        return null;
    }
}

// ---------------------------------------------------------------------------
// Telemetry
// ---------------------------------------------------------------------------

type RateLimitTelemetryEvent = {
    pathname: string;
    method: string;
    tier: string;
    authState: 'anonymous' | 'authenticated';
    browserFamily: string;
    endpointCategory: string;
    clientIdentifier: string;
    limit: number;
    remaining: number;
    source: string;
    layer: 'middleware';
    retryAfterSeconds: number;
    geoCountry?: string;
};

function hashIp(identifier: string): string {
    // Replace raw IPs with a truncated hash for structured logs
    if (identifier.startsWith('ip:')) {
        const ip = identifier.slice(3);
        let hash = 0;
        for (let i = 0; i < ip.length; i++) {
            hash = ((hash << 5) - hash + ip.charCodeAt(i)) | 0;
        }
        return `ip:${(hash >>> 0).toString(36)}`;
    }
    return identifier;
}

function emitRateLimitTelemetry(event: RateLimitTelemetryEvent): void {
    const hashedClient = hashIp(event.clientIdentifier);

    if (
        event.pathname === '/api/admin/exchange-rates/refresh' ||
        event.pathname === '/api/cron/exchange-rates'
    ) {
        log.warn('security_event:exchange_rate_refresh_rate_limited', {
            route: event.pathname,
            method: event.method,
            tier: event.tier,
            client: hashedClient,
            limit: event.limit,
            remaining: event.remaining,
            source: event.source,
            retryAfterSeconds: event.retryAfterSeconds,
            geoCountry: event.geoCountry ?? 'unknown',
        });
    }

    log.warn('rate_limit_exceeded', {
        route: 'rateLimit/telemetry',
        layer: event.layer,
        endpoint: event.pathname,
        endpointCategory: event.endpointCategory,
        method: event.method,
        tier: event.tier,
        authState: event.authState,
        browserFamily: event.browserFamily,
        client: hashedClient,
        limit: event.limit,
        remaining: event.remaining,
        source: event.source,
        retryAfterSeconds: event.retryAfterSeconds,
        geoCountry: event.geoCountry ?? 'unknown',
    });

    emitRateLimitSecurityEvent({
        ipHashed: hashedClient,
        endpoint: event.pathname,
        endpointCategory: event.endpointCategory,
        method: event.method,
        tier: event.tier,
        authState: event.authState,
        browserFamily: event.browserFamily,
        remainingTokens: event.remaining,
        retryAfterSeconds: event.retryAfterSeconds,
        source: event.source,
        layer: event.layer,
        geoCountry: event.geoCountry ?? 'unknown',
    });
}

function isPublicRoute(pathname: string): boolean {
    const publicPrefixes = [
        '/api/news',
        '/api/procedures',
        '/api/specialties',
        '/api/services',
        '/api/gallery-sections',
        '/api/testimonials',
        '/api/availability',
        '/api/visits',
        '/api/bookings/consultation',
        '/api/bookings/available-slots',
        '/api/staff/available',
        '/api/staff/available-at',
        '/api/contact',
        '/api/chatbot/message',
        '/api/auth/login',
        '/api/auth/register',
        '/api/locations',
        '/api/content-locations',
        '/api/user/preferences/currency',
        '/api/exchange-rates',
        '/api/exchange-rates/settings',
        '/api/optimize-image',
    ];
    return publicPrefixes.some(
        (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
    );
}

function shouldRateLimitDocumentPath(pathname: string): boolean {
    if (!pathname || pathname === '/') {
        return false;
    }

    if (
        pathname.startsWith('/api') ||
        pathname.startsWith('/_next') ||
        pathname.startsWith('/_vercel') ||
        pathname.startsWith('/static') ||
        pathname.startsWith('/workbox-')
    ) {
        return false;
    }

    if (
        pathname === '/favicon.ico' ||
        pathname === '/favicon.png' ||
        pathname === '/robots.txt' ||
        pathname === '/manifest.json' ||
        pathname === '/sw.js' ||
        SITEMAP_FILE_PATTERN.test(pathname) ||
        STATIC_FILE_PATTERN.test(pathname)
    ) {
        return false;
    }

    return true;
}

function getRequestTier(request: NextRequest): RequestTier {
    const authHeader = request.headers.get('authorization');
    if (authHeader && authHeader.startsWith('Bearer ')) {
        return 'authenticated';
    }

    const adminToken = request.cookies.get('admin_token')?.value;
    if (adminToken) {
        return 'authenticated';
    }

    return 'public';
}

function getAuthState(requestTier: RequestTier): 'anonymous' | 'authenticated' {
    return requestTier === 'authenticated' ? 'authenticated' : 'anonymous';
}

function detectBrowserFamilyFromRequest(request: NextRequest): string {
    const ua = request.headers.get('user-agent') ?? '';
    if (/\bEdg\//i.test(ua)) return 'edge';
    if (/\bFirefox\//i.test(ua)) return 'firefox';
    if (/\bCriOS\//i.test(ua) || /\bChrome\//i.test(ua)) return 'chrome';
    if (/\bSafari\//i.test(ua) && !/\bChrome\//i.test(ua)) return 'safari';
    return 'other';
}

function getEndpointCategory(pathname: string): string {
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
    if (pathname.startsWith('/api/optimize-image') || pathname.includes('/upload')) return 'uploads';
    if (pathname.startsWith('/api/health')) return 'health';
    return 'api-other';
}
