import { describe, expect, it, vi, beforeEach } from 'vitest';
import { NextRequest } from 'next/server';
import { rateLimitDocumentRequest, rateLimitMiddleware } from '../rateLimiting';

// Mock the rate limit store to be empty before each test
vi.mock('@/server/utils/rateLimit', async (importOriginal) => {
    const original = (await importOriginal()) as Record<string, unknown>;
    return {
        ...original,
    };
});

// Mock the distributed rate limit to avoid Redis dependency in unit tests
vi.mock('@/server/utils/distributedRateLimit', () => ({
    checkDistributedRateLimit: vi.fn(),
    checkDistributedAuthLockout: vi.fn(),
    _resetForTesting: vi.fn(),
}));

describe('rateLimitMiddleware', () => {
    beforeEach(() => {
        // Clear the global store
        (globalThis as any).__amcRateLimitStore = new Map();
        (globalThis as any).__amcSlidingWindowRateLimitStore = new Map();
        (globalThis as any).__amcTokenBucketRateLimitStore = new Map();
    });

    it('should allow requests within the limit', () => {
        const req = new NextRequest(new URL('http://localhost/api/testimonials'));
        req.headers.set('x-forwarded-for', '1.1.1.1');

        const response = rateLimitMiddleware(req);
        expect(response).toBeNull();
    });

    it('should block requests exceeding the limit', () => {
        const req = new NextRequest(new URL('http://localhost/api/contact'), { method: 'POST' });
        req.headers.set('x-forwarded-for', '2.2.2.2');

        // Contact write limit is 5 per minute
        for (let i = 0; i < 5; i++) {
            rateLimitMiddleware(req);
        }

        const blockedResponse = rateLimitMiddleware(req);
        expect(blockedResponse).not.toBeNull();
        expect(blockedResponse?.status).toBe(429);
    });

    it('should return correct headers when blocked', async () => {
        const req = new NextRequest(new URL('http://localhost/api/auth/login'), {
            method: 'POST',
        });
        req.headers.set('x-forwarded-for', '3.3.3.3');

        // Login write limit is 10 per minute
        for (let i = 0; i < 10; i++) {
            rateLimitMiddleware(req);
        }

        const blockedResponse = rateLimitMiddleware(req);
        expect(blockedResponse?.headers.get('Retry-After')).toBeDefined();
        expect(blockedResponse?.headers.get('X-RateLimit-Limit')).toBe('10');
        expect(blockedResponse?.headers.get('X-RateLimit-Tier')).toBe('public');
        expect(blockedResponse?.headers.get('X-RateLimit-Policy')).toBe('public-write');

        const body = await blockedResponse?.json();
        expect(body.success).toBe(false);
        expect(body.error).toContain('Too many requests');
    });

    it('should ignore non-api routes', () => {
        const req = new NextRequest(new URL('http://localhost/about'));
        const response = rateLimitMiddleware(req);
        expect(response).toBeNull();
    });

    it('document limiter should allow normal non-api requests within limit', () => {
        const req = new NextRequest(new URL('http://localhost/non-existent-path'));
        req.headers.set('x-forwarded-for', '10.10.10.10');

        const response = rateLimitDocumentRequest(req);
        expect(response).toBeNull();
    });

    it('document limiter should block repeated non-api flood from one IP', () => {
        const req = new NextRequest(new URL('http://localhost/pl/this-route-does-not-exist'));
        req.headers.set('x-forwarded-for', '11.11.11.11');

        // Public document limit is 180 with +60 burst allowance = 240.
        for (let i = 0; i < 240; i++) {
            rateLimitDocumentRequest(req);
        }

        const blockedResponse = rateLimitDocumentRequest(req);
        expect(blockedResponse).not.toBeNull();
        expect(blockedResponse?.status).toBe(429);
    });

    it('document limiter should ignore API and static routes', () => {
        const apiReq = new NextRequest(new URL('http://localhost/api/news'));
        const staticReq = new NextRequest(new URL('http://localhost/favicon.ico'));

        expect(rateLimitDocumentRequest(apiReq)).toBeNull();
        expect(rateLimitDocumentRequest(staticReq)).toBeNull();
    });

    it('applies authenticated tier for public read routes', () => {
        const req = new NextRequest(new URL('http://localhost/api/testimonials'));
        req.headers.set('x-forwarded-for', '9.9.9.9');
        req.headers.set('authorization', 'Bearer test-token');

        let blocked: ReturnType<typeof rateLimitMiddleware> = null;
        // Authenticated read limit for testimonials is now 120
        for (let i = 0; i < 121; i++) {
            blocked = rateLimitMiddleware(req);
            if (blocked) break;
        }

        expect(blocked).not.toBeNull();
        expect(blocked?.headers.get('X-RateLimit-Limit')).toBe('120');
        expect(blocked?.headers.get('X-RateLimit-Tier')).toBe('authenticated');
        expect(blocked?.headers.get('X-RateLimit-Policy')).toBe('public-read');
    });
});
