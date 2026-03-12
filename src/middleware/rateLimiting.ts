import { NextRequest, NextResponse } from 'next/server';
import { checkRateLimit, getClientIp } from '@/server/utils/rateLimit';

type RateLimitConfig = {
    limit: number;
    windowMs: number;
};

const DEFAULT_LIMIT: RateLimitConfig = {
    limit: 60,
    windowMs: 60_000, // 1 minute
};

const ENDPOINT_CONFIGS: Record<string, RateLimitConfig> = {
    '/api/procedures': { limit: 120, windowMs: 60_000 },
    '/api/testimonials': { limit: 50, windowMs: 60_000 },
    '/api/contact': { limit: 5, windowMs: 600_000 }, // 10 minutes
    '/api/chatbot/message': { limit: 20, windowMs: 60_000 },
    '/api/auth/login': { limit: 5, windowMs: 60_000 },
    '/api/auth/register': { limit: 5, windowMs: 60_000 },
    '/api/optimize-image': { limit: 120, windowMs: 60_000 },
    '/api/medical-travel/maps/route-estimate': { limit: 10, windowMs: 60_000 },
    '/api/medical-travel/dossier/email': { limit: 5, windowMs: 60_000 },
    '/api/user/preferences': { limit: 120, windowMs: 60_000 },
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

    const clientIp = getClientIp(request);

    // Find matching config or use default for public routes
    // We can define which routes are "public" or just rate limit everything with a high default
    const config =
        Object.entries(ENDPOINT_CONFIGS).find(
            ([path]) => pathname === path || pathname.startsWith(`${path}/`)
        )?.[1] || (isPublicRoute(pathname) ? DEFAULT_LIMIT : null);

    if (config) {
        const result = checkRateLimit({
            key: `rl:${pathname}:${clientIp}`,
            limit: config.limit,
            windowMs: config.windowMs,
        });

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
                        'X-RateLimit-Limit': config.limit.toString(),
                        'X-RateLimit-Remaining': '0',
                        'X-RateLimit-Reset': (
                            Math.ceil(Date.now() / 1000) + result.retryAfterSeconds
                        ).toString(),
                    },
                }
            );
        }
    }

    return null;
}

function isPublicRoute(pathname: string): boolean {
    const publicPrefixes = [
        '/api/news',
        '/api/procedures',
        '/api/specialties',
        '/api/services',
        '/api/gallery-sections',
        '/api/testimonials',
        '/api/contact',
        '/api/auth/login',
        '/api/auth/register',
    ];
    return publicPrefixes.some(
        (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
    );
}
