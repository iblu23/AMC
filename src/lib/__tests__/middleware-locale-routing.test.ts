import { describe, expect, it, vi } from 'vitest';
import { NextRequest, NextResponse } from 'next/server';

vi.mock('next-intl/middleware', () => ({
    default: () => {
        return () => NextResponse.next();
    },
}));

describe('middleware locale-aware routing for location intersections', () => {
    it('redirects non-localized location-procedure URL to detected locale', async () => {
        const middlewareModule = await import('../../middleware');
        const middleware = middlewareModule.default;

        const request = new NextRequest('http://localhost/zabiegi/abdominoplastyka/berlin', {
            headers: {
                'accept-language': 'en-US,en;q=0.9',
            },
        });

        const response = await middleware(request);

        expect(response.status).toBe(308);
        expect(response.headers.get('location')).toContain('/en/zabiegi/abdominoplastyka/berlin');
    });

    it('preserves location-procedure suffix when redirecting legacy section with locale', async () => {
        const middlewareModule = await import('../../middleware');
        const middleware = middlewareModule.default;

        const request = new NextRequest('http://localhost/de/zabiegi/abdominoplastyka/berlin');

        const response = await middleware(request);

        expect(response.status).toBe(200);
        expect(response.headers.get('location')).toBeNull();
    });

    it('uses NEXT_LOCALE cookie when redirecting non-localized intersection URL', async () => {
        const middlewareModule = await import('../../middleware');
        const middleware = middlewareModule.default;

        const request = new NextRequest('http://localhost/zabiegi/rinoplastyka/hamburg', {
            headers: {
                cookie: 'NEXT_LOCALE=de',
            },
        });

        const response = await middleware(request);

        expect(response.status).toBe(308);
        expect(response.headers.get('location')).toContain('/de/zabiegi/rinoplastyka/hamburg');
    });

    it('passes through localized non-legacy intersection paths', async () => {
        const middlewareModule = await import('../../middleware');
        const middleware = middlewareModule.default;

        const request = new NextRequest('http://localhost/en/procedures/rhinoplasty/berlin');

        const response = await middleware(request);

        expect(response.status).toBe(200);
        expect(response.headers.get('location')).toBeNull();
        expect(response.headers.get('x-request-id')).toBeTruthy();
    });

    it('passes through non-localized international market landing routes', async () => {
        const middlewareModule = await import('../../middleware');
        const middleware = middlewareModule.default;

        const request = new NextRequest('http://localhost/facelift');

        const response = await middleware(request);

        expect(response.status).toBe(200);
        expect(response.headers.get('location')).toBeNull();
    });

    it('passes through global international route without locale prefix', async () => {
        const middlewareModule = await import('../../middleware');
        const middleware = middlewareModule.default;

        const request = new NextRequest('http://localhost/international');

        const response = await middleware(request);

        expect(response.status).toBe(200);
        expect(response.headers.get('location')).toBeNull();
    });

    it('passes through country-market hub /uk (sitemap URL, not legacy redirect)', async () => {
        const middlewareModule = await import('../../middleware');
        const middleware = middlewareModule.default;

        const request = new NextRequest('http://localhost/uk');

        const response = await middleware(request);

        expect(response.status).toBe(200);
        expect(response.headers.get('location')).toBeNull();
    });

    it('permanently redirects apex / to default locale without trailing slash', async () => {
        const middlewareModule = await import('../../middleware');
        const middleware = middlewareModule.default;

        const request = new NextRequest('http://localhost/', {
            headers: { cookie: 'NEXT_LOCALE=pl' },
        });

        const response = await middleware(request);

        expect(response.status).toBe(308);
        expect(response.headers.get('location')).toMatch(/\/pl$/);
    });
});
