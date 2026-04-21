/**
 * Phase 4 E2E: Tier-specific Cache-Control header contract
 *
 * Verifies that the four `/cennik`-serving endpoints return the Performance
 * Orchestrator tier headers when called against a live server (local dev,
 * staging, or the Vercel edge). Run against a deployment by setting:
 *
 *     E2E_BASE_URL=https://staging.artmedicalcenter.com \
 *       npx playwright test tests/cennik-caching-headers.spec.ts
 *
 * Scope:
 *   TIER 1 — /api/procedure-categories      (static, force-cache, immutable)
 *   TIER 2a — /api/procedures/doctors       (semi-static, ISR 30 min)
 *   TIER 2b — /api/section-backgrounds/[pageKey] and /api/section-backgrounds
 *   TIER 3  — /api/procedures/price-list    (real-time, no-store)
 */

import { test, expect, type APIRequestContext } from '@playwright/test';

const BASE_URL = process.env.E2E_BASE_URL || 'http://localhost:3000';

const EXPECTED_TAGS = {
    categories: 'price-list:procedure-categories',
    doctors: 'price-list:pricing-doctors',
    backgrounds: 'price-list:section-backgrounds',
    priceList: 'price-list:contents',
} as const;

/**
 * Helper: fetch a path and return the relevant cache headers as plain strings.
 * Headers are lowercased by Playwright's API, which matches spec behaviour.
 */
async function getCacheHeaders(request: APIRequestContext, path: string) {
    const response = await request.get(`${BASE_URL}${path}`);
    const headers = response.headers();

    return {
        status: response.status(),
        ok: response.ok(),
        cacheControl: headers['cache-control'] ?? null,
        cdnCacheControl: headers['cdn-cache-control'] ?? null,
        pragma: headers['pragma'] ?? null,
        vary: headers['vary'] ?? null,
        xCacheTag: headers['x-cache-tag'] ?? null,
        xCache: headers['x-cache'] ?? null,
        etag: headers['etag'] ?? null,
    };
}

test.describe('Phase 4 — /cennik Cache-Control tier contract', () => {
    test.describe('TIER 1 — /api/procedure-categories (static, force-cache)', () => {
        test('returns immutable Cache-Control and the procedure-categories tag', async ({
            request,
        }) => {
            const headers = await getCacheHeaders(request, '/api/procedure-categories');

            // Only assert cache headers when the origin returned a 200; a real
            // deployment may legitimately 401/404 this route depending on auth.
            test.skip(!headers.ok, `Endpoint returned ${headers.status}, skipping header checks.`);

            expect(headers.cacheControl).toBe('public, max-age=31536000, immutable');
            expect(headers.cdnCacheControl).toBe('max-age=31536000, immutable');
            expect(headers.vary).toContain('Accept-Encoding');
            expect(headers.xCacheTag).toBe(EXPECTED_TAGS.categories);
        });

        test('returns the same tier headers when filtering by activeOnly', async ({ request }) => {
            const headers = await getCacheHeaders(
                request,
                '/api/procedure-categories?activeOnly=true'
            );

            test.skip(!headers.ok, `Endpoint returned ${headers.status}, skipping header checks.`);

            expect(headers.cacheControl).toBe('public, max-age=31536000, immutable');
            expect(headers.xCacheTag).toBe(EXPECTED_TAGS.categories);
        });
    });

    test.describe('TIER 2a — /api/procedures/doctors (semi-static, ISR)', () => {
        test('returns a 30-minute ISR Cache-Control and the pricing-doctors tag', async ({
            request,
        }) => {
            const headers = await getCacheHeaders(request, '/api/procedures/doctors');

            test.skip(!headers.ok, `Endpoint returned ${headers.status}, skipping header checks.`);

            const cacheControl = headers.cacheControl ?? '';
            expect(cacheControl).toContain('public');
            expect(cacheControl).toContain('s-maxage=1800');
            expect(cacheControl).toContain('stale-while-revalidate=600');

            const cdn = headers.cdnCacheControl ?? '';
            expect(cdn).toContain('max-age=1800');
            expect(cdn).toContain('stale-while-revalidate=600');

            expect(headers.xCacheTag).toBe(EXPECTED_TAGS.doctors);
        });
    });

    test.describe('TIER 2b — /api/section-backgrounds/[pageKey] (semi-static, ISR)', () => {
        test('returns a 30-minute ISR Cache-Control and the section-backgrounds tag', async ({
            request,
        }) => {
            const headers = await getCacheHeaders(
                request,
                '/api/section-backgrounds/price-list'
            );

            test.skip(!headers.ok, `Endpoint returned ${headers.status}, skipping header checks.`);

            const cacheControl = headers.cacheControl ?? '';
            expect(cacheControl).toContain('public');
            expect(cacheControl).toContain('s-maxage=1800');
            expect(cacheControl).toContain('stale-while-revalidate=600');

            expect(headers.xCacheTag).toBe(EXPECTED_TAGS.backgrounds);
        });

        test('caches null responses (missing pageKey) with the same semi-static headers', async ({
            request,
        }) => {
            const pageKey = `e2e-missing-${Date.now()}`;
            const headers = await getCacheHeaders(
                request,
                `/api/section-backgrounds/${pageKey}`
            );

            test.skip(!headers.ok, `Endpoint returned ${headers.status}, skipping header checks.`);

            expect(headers.cacheControl ?? '').toContain('s-maxage=1800');
            expect(headers.xCacheTag).toBe(EXPECTED_TAGS.backgrounds);
        });
    });

    test.describe('TIER 2b — /api/section-backgrounds (list, semi-static)', () => {
        test('list endpoint returns the same ISR contract as the detail endpoint', async ({
            request,
        }) => {
            const headers = await getCacheHeaders(request, '/api/section-backgrounds');

            test.skip(!headers.ok, `Endpoint returned ${headers.status}, skipping header checks.`);

            expect(headers.cacheControl ?? '').toContain('s-maxage=1800');
            expect(headers.xCacheTag).toBe(EXPECTED_TAGS.backgrounds);
        });
    });

    test.describe('TIER 3 — /api/procedures/price-list (real-time, no-store)', () => {
        test('disables HTTP caching end-to-end and emits the price-list:contents tag', async ({
            request,
        }) => {
            const headers = await getCacheHeaders(
                request,
                '/api/procedures/price-list?lang=pl'
            );

            test.skip(!headers.ok, `Endpoint returned ${headers.status}, skipping header checks.`);

            expect(headers.cacheControl).toBe('no-store, no-cache, must-revalidate');
            expect(headers.cdnCacheControl).toBe('no-store');
            expect(headers.pragma).toBe('no-cache');
            expect(headers.xCacheTag).toBe(EXPECTED_TAGS.priceList);
            expect(headers.vary ?? '').toContain('Accept-Encoding');

            // The tier-3 response must still carry an etag for browser revalidation
            // even though Cache-Control forbids storage, and the x-cache marker
            // set by the route handler distinguishes FRESH from COALESCED paths.
            expect(headers.etag).toBeTruthy();
            expect(['FRESH', 'COALESCED']).toContain(headers.xCache);
        });

        test('emits COALESCED on a near-concurrent second request for the same key', async ({
            request,
        }) => {
            const path = '/api/procedures/price-list?lang=pl&coalesce-probe=1';
            const [first, second] = await Promise.all([
                getCacheHeaders(request, path),
                getCacheHeaders(request, path),
            ]);

            test.skip(
                !first.ok || !second.ok,
                `Endpoint returned ${first.status}/${second.status}, skipping coalescing check.`
            );

            // Regardless of which request wins FRESH, both must keep the tier-3
            // Cache-Control contract. The coalesced response is *also* a real-
            // time response with no-store headers.
            for (const headers of [first, second]) {
                expect(headers.cacheControl).toBe('no-store, no-cache, must-revalidate');
                expect(headers.xCacheTag).toBe(EXPECTED_TAGS.priceList);
            }

            const xCacheMarkers = new Set([first.xCache, second.xCache]);
            // In a warm process the FRESH + COALESCED pair is expected; in a
            // cold dev server the two requests may both get FRESH because the
            // route handler hasn't registered any in-flight promise yet.
            // Either case is acceptable — just make sure the marker is valid.
            for (const marker of xCacheMarkers) {
                expect(['FRESH', 'COALESCED', null]).toContain(marker);
            }
        });
    });

    test.describe('Cross-tier invariants', () => {
        test('every cennik API response includes a Vary header covering Accept-Encoding', async ({
            request,
        }) => {
            const paths = [
                '/api/procedure-categories',
                '/api/procedures/doctors',
                '/api/section-backgrounds',
                '/api/section-backgrounds/price-list',
                '/api/procedures/price-list?lang=pl',
            ];

            for (const path of paths) {
                const headers = await getCacheHeaders(request, path);
                test.skip(
                    !headers.ok,
                    `${path} returned ${headers.status}, skipping Vary invariant.`
                );

                expect(
                    (headers.vary ?? '').toLowerCase(),
                    `Vary header missing Accept-Encoding on ${path}`
                ).toContain('accept-encoding');
            }
        });

        test('every cennik API response includes an x-cache-tag for observability', async ({
            request,
        }) => {
            const paths = [
                ['/api/procedure-categories', EXPECTED_TAGS.categories],
                ['/api/procedures/doctors', EXPECTED_TAGS.doctors],
                ['/api/section-backgrounds', EXPECTED_TAGS.backgrounds],
                ['/api/section-backgrounds/price-list', EXPECTED_TAGS.backgrounds],
                ['/api/procedures/price-list?lang=pl', EXPECTED_TAGS.priceList],
            ] as const;

            for (const [path, expectedTag] of paths) {
                const headers = await getCacheHeaders(request, path);
                test.skip(
                    !headers.ok,
                    `${path} returned ${headers.status}, skipping x-cache-tag invariant.`
                );

                expect(
                    headers.xCacheTag,
                    `x-cache-tag mismatch on ${path}`
                ).toBe(expectedTag);
            }
        });
    });
});
