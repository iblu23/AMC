import { NextRequest, NextResponse } from 'next/server';
import { checkTokenBucketRateLimit, getClientIp } from '@/server/utils/rateLimit';
import { log } from '@/lib/logger';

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

const DEFAULT_LIMIT: RateLimitConfig = {
    readLimit: 45,
    writeLimit: 12,
    authenticatedReadLimit: 90,
    authenticatedWriteLimit: 24,
    windowMs: 60_000, // 1 minute
};

const ENDPOINT_CONFIGS: Record<string, RateLimitConfig> = {
    '/api/testimonials': {
        readLimit: 40,
        writeLimit: 8,
        authenticatedReadLimit: 80,
        authenticatedWriteLimit: 20,
        windowMs: 60_000,
    },
    '/api/contact': {
        readLimit: 12,
        writeLimit: 3,
        authenticatedReadLimit: 20,
        authenticatedWriteLimit: 6,
        windowMs: 600_000,
    }, // 10 minutes
    '/api/chatbot/message': {
        readLimit: 30,
        writeLimit: 12,
        authenticatedReadLimit: 60,
        authenticatedWriteLimit: 24,
        windowMs: 60_000,
    },
    '/api/auth/login': {
        readLimit: 10,
        writeLimit: 5,
        authenticatedReadLimit: 15,
        authenticatedWriteLimit: 7,
        windowMs: 60_000,
    },
    '/api/auth/register': {
        readLimit: 8,
        writeLimit: 4,
        authenticatedReadLimit: 12,
        authenticatedWriteLimit: 6,
        windowMs: 60_000,
    },
    '/api/optimize-image': {
        readLimit: 90,
        writeLimit: 20,
        authenticatedReadLimit: 180,
        authenticatedWriteLimit: 40,
        windowMs: 60_000,
    },
    '/api/medical-travel/maps/route-estimate': {
        readLimit: 15,
        writeLimit: 5,
        authenticatedReadLimit: 30,
        authenticatedWriteLimit: 10,
        windowMs: 60_000,
    },
    '/api/medical-travel/dossier/email': {
        readLimit: 8,
        writeLimit: 4,
        authenticatedReadLimit: 16,
        authenticatedWriteLimit: 8,
        windowMs: 60_000,
    },
    '/api/bookings/consultation': {
        readLimit: 10,
        writeLimit: 6,
        authenticatedReadLimit: 20,
        authenticatedWriteLimit: 12,
        windowMs: 60_000,
    },
    '/api/visits': {
        readLimit: 25,
        writeLimit: 12,
        authenticatedReadLimit: 40,
        authenticatedWriteLimit: 24,
        windowMs: 60_000,
    },
};

export function rateLimitMiddleware(request: NextRequest): NextResponse | null {
    const pathname = request.nextUrl.pathname;

    // Only rate limit API routes
    if (!pathname.startsWith('/api')) {
        return null;
    }

    // Skip internal Next.js APIs if any
    if (pathname.startsWith('/api/_')) {
        return null;
    }

    const clientIdentifier = getClientIdentifier(request);
    const requestTier = getRequestTier(request);

    const config =
        Object.entries(ENDPOINT_CONFIGS).find(
            ([path]) => pathname === path || pathname.startsWith(`${path}/`)
        )?.[1] || (isPublicRoute(pathname) ? DEFAULT_LIMIT : null);

    if (config) {
        const requestMethod = (request.method || 'GET').toUpperCase();
        const isReadRequest = READ_METHODS.has(requestMethod);
        const limit = isReadRequest
            ? requestTier === 'authenticated'
                ? config.authenticatedReadLimit
                : config.readLimit
            : requestTier === 'authenticated'
              ? config.authenticatedWriteLimit
              : config.writeLimit;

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

        if (!result) {
            return null;
        }

        if (!result.allowed) {
            return NextResponse.json(
                {
                    success: false,
                    error: 'Too many requests. Please try again later.',
                    retryAfter: result.retryAfterSeconds,
                },
                {
                    status: 429,
                    headers: {
                        'Retry-After': result.retryAfterSeconds.toString(),
                        'X-RateLimit-Limit': limit.toString(),
                        'X-RateLimit-Remaining': '0',
                        'X-RateLimit-Reset': (
                            Math.ceil(Date.now() / 1000) + result.retryAfterSeconds
                        ).toString(),
                        'X-RateLimit-Tier': requestTier,
                        'X-RateLimit-Policy': isReadRequest ? 'public-read' : 'public-write',
                        'X-RateLimit-Algorithm': 'token-bucket',
                    },
                }
            );
        }
    }

    return null;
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
