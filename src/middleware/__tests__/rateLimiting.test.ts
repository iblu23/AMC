import { describe, expect, it, vi, beforeEach } from 'vitest';
import { NextRequest } from 'next/server';
import { rateLimitMiddleware } from '../rateLimiting';

// Mock the rate limit store to be empty before each test
vi.mock('@/server/utils/rateLimit', async (importOriginal) => {
    const original = (await importOriginal()) as Record<string, unknown>;
    return {
        ...original,
        // We might need to mock the store if it's not exported,
        // but since it's globalThis it should work if we clear it
    };
});

describe('rateLimitMiddleware', () => {
    beforeEach(() => {
        // Clear the global store
        (globalThis as any).__amcRateLimitStore = new Map();
        (globalThis as any).__amcSlidingWindowRateLimitStore = new Map();
    });

    it('should allow requests within the limit', () => {
        const req = new NextRequest(new URL('http://localhost/api/testimonials'));
        // Set a dummy IP in headers if the helper expects it
        req.headers.set('x-forwarded-for', '1.1.1.1');

        const response = rateLimitMiddleware(req);
        expect(response).toBeNull(); // null means allowed (continue to next middleware/route)
    });

    it('should block requests exceeding the limit', () => {
        const req = new NextRequest(new URL('http://localhost/api/contact'), { method: 'POST' });
        req.headers.set('x-forwarded-for', '2.2.2.2');

        // Contact limit is 5 per 10 mins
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

        // Login limit is 5 per minute
        for (let i = 0; i < 5; i++) {
            rateLimitMiddleware(req);
        }

        const blockedResponse = rateLimitMiddleware(req);
        expect(blockedResponse?.headers.get('Retry-After')).toBeDefined();
        expect(blockedResponse?.headers.get('X-RateLimit-Limit')).toBe('5');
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

    it('applies authenticated tier for public read routes', () => {
        const req = new NextRequest(new URL('http://localhost/api/testimonials'));
        req.headers.set('x-forwarded-for', '9.9.9.9');
        req.headers.set('authorization', 'Bearer test-token');

        let blocked: ReturnType<typeof rateLimitMiddleware> = null;
        for (let i = 0; i < 81; i++) {
            blocked = rateLimitMiddleware(req);
            if (blocked) break;
        }

        expect(blocked).not.toBeNull();
        expect(blocked?.headers.get('X-RateLimit-Limit')).toBe('80');
        expect(blocked?.headers.get('X-RateLimit-Tier')).toBe('authenticated');
        expect(blocked?.headers.get('X-RateLimit-Policy')).toBe('public-read');
    });
});
