import { describe, expect, it } from 'vitest';

import {
    applyCachingStrategyForTier,
    applyRealTimeContentCaching,
    applySemiStaticContentCaching,
    applyStaticContentCaching,
} from '@/lib/cache/cachingStrategyAdapter';

function makeResponse(): Response {
    return new Response('ok', { status: 200 });
}

describe('cachingStrategyAdapter', () => {
    describe('applyStaticContentCaching (TIER 1)', () => {
        it('applies the immutable, long-lived Cache-Control policy', () => {
            const response = makeResponse();

            applyStaticContentCaching(response);

            expect(response.headers.get('cache-control')).toBe(
                'public, max-age=31536000, immutable'
            );
            expect(response.headers.get('cdn-cache-control')).toBe(
                'max-age=31536000, immutable'
            );
            expect(response.headers.get('vary')).toBe('Accept-Encoding');
        });

        it('honours a custom Vary override and attaches x-cache-tag when provided', () => {
            const response = makeResponse();

            applyStaticContentCaching(response, {
                vary: 'Accept-Language',
                tag: 'price-list:procedure-categories',
            });

            expect(response.headers.get('vary')).toBe('Accept-Language');
            expect(response.headers.get('x-cache-tag')).toBe(
                'price-list:procedure-categories'
            );
        });

        it('does not attach x-cache-tag when no tag is supplied', () => {
            const response = makeResponse();

            applyStaticContentCaching(response);

            expect(response.headers.get('x-cache-tag')).toBeNull();
        });
    });

    describe('applySemiStaticContentCaching (TIER 2)', () => {
        it('uses the documented defaults (30-min ISR, 5-min browser max-age, 10-min SWR)', () => {
            const response = makeResponse();

            applySemiStaticContentCaching(response);

            expect(response.headers.get('cache-control')).toBe(
                'public, max-age=300, s-maxage=1800, stale-while-revalidate=600'
            );
            expect(response.headers.get('cdn-cache-control')).toBe(
                'max-age=1800, stale-while-revalidate=600'
            );
            expect(response.headers.get('vary')).toBe('Accept-Language, Accept-Encoding');
            expect(response.headers.get('x-cache-tag')).toBe('semi-static');
        });

        it('honours overrides for revalidateSeconds, browserMaxAgeSeconds, and SWR window', () => {
            const response = makeResponse();

            applySemiStaticContentCaching(response, {
                revalidateSeconds: 600,
                browserMaxAgeSeconds: 60,
                staleWhileRevalidateSeconds: 120,
                tag: 'price-list:pricing-doctors',
            });

            expect(response.headers.get('cache-control')).toBe(
                'public, max-age=60, s-maxage=600, stale-while-revalidate=120'
            );
            expect(response.headers.get('cdn-cache-control')).toBe(
                'max-age=600, stale-while-revalidate=120'
            );
            expect(response.headers.get('x-cache-tag')).toBe(
                'price-list:pricing-doctors'
            );
        });

        it('clamps non-positive or fractional inputs to safe integer values', () => {
            const response = makeResponse();

            applySemiStaticContentCaching(response, {
                revalidateSeconds: 0,
                browserMaxAgeSeconds: -10,
                staleWhileRevalidateSeconds: 12.9,
            });

            expect(response.headers.get('cache-control')).toBe(
                'public, max-age=0, s-maxage=1, stale-while-revalidate=12'
            );
            expect(response.headers.get('cdn-cache-control')).toBe(
                'max-age=1, stale-while-revalidate=12'
            );
        });
    });

    describe('applyRealTimeContentCaching (TIER 3)', () => {
        it('disables HTTP caching end-to-end and marks the response for observability', () => {
            const response = makeResponse();

            applyRealTimeContentCaching(response);

            expect(response.headers.get('cache-control')).toBe(
                'no-store, no-cache, must-revalidate'
            );
            expect(response.headers.get('cdn-cache-control')).toBe('no-store');
            expect(response.headers.get('pragma')).toBe('no-cache');
            expect(response.headers.get('vary')).toBe('Accept-Language, Accept-Encoding');
            expect(response.headers.get('x-cache-tag')).toBe('real-time');
        });

        it('honours a custom tag and Vary override', () => {
            const response = makeResponse();

            applyRealTimeContentCaching(response, {
                vary: 'Accept-Language, Accept-Encoding, X-Currency',
                tag: 'price-list:contents',
            });

            expect(response.headers.get('vary')).toBe(
                'Accept-Language, Accept-Encoding, X-Currency'
            );
            expect(response.headers.get('x-cache-tag')).toBe('price-list:contents');
        });
    });

    describe('applyCachingStrategyForTier', () => {
        it('routes to the static helper for tier "static"', () => {
            const response = makeResponse();
            applyCachingStrategyForTier(response, 'static', { tag: 't1' });
            expect(response.headers.get('cache-control')).toBe(
                'public, max-age=31536000, immutable'
            );
            expect(response.headers.get('x-cache-tag')).toBe('t1');
        });

        it('routes to the semi-static helper for tier "semi-static"', () => {
            const response = makeResponse();
            applyCachingStrategyForTier(response, 'semi-static', {
                revalidateSeconds: 900,
                tag: 't2',
            });
            expect(response.headers.get('cache-control')).toContain('s-maxage=900');
            expect(response.headers.get('x-cache-tag')).toBe('t2');
        });

        it('routes to the real-time helper for tier "real-time"', () => {
            const response = makeResponse();
            applyCachingStrategyForTier(response, 'real-time', { tag: 't3' });
            expect(response.headers.get('cache-control')).toBe(
                'no-store, no-cache, must-revalidate'
            );
            expect(response.headers.get('x-cache-tag')).toBe('t3');
        });
    });

    describe('Response vs NextResponse compatibility', () => {
        it('mutates headers on plain Response.json() responses', () => {
            const response = Response.json({ success: true, data: [] });
            applyStaticContentCaching(response, { tag: 'plain' });
            expect(response.headers.get('cache-control')).toBe(
                'public, max-age=31536000, immutable'
            );
            expect(response.headers.get('x-cache-tag')).toBe('plain');
        });

        it('is idempotent when called twice (later call wins)', () => {
            const response = makeResponse();
            applyStaticContentCaching(response);
            applyRealTimeContentCaching(response);
            expect(response.headers.get('cache-control')).toBe(
                'no-store, no-cache, must-revalidate'
            );
        });
    });
});
