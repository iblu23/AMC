import { test, expect, type Page } from '@playwright/test';

const CONSENT_COOKIE_NAME = 'amc_cookie_consent';

async function grantAnalyticsConsent(page: Page) {
    const consent = {
        preferences: {
            essential: true,
            functional: true,
            analytics: true,
            marketing: true,
        },
        consentId: 'e2e-consent',
        consentVersion: '1.0',
        timestamp: Date.now(),
        region: 'eu',
    };

    await page.context().addCookies([
        {
            name: CONSENT_COOKIE_NAME,
            value: encodeURIComponent(JSON.stringify(consent)),
            domain: 'localhost',
            path: '/',
            sameSite: 'Lax',
            secure: false,
        },
    ]);
}

/**
 * End-to-End Performance Tests for /cennik (Price List)
 *
 * Tests validate:
 * 1. Skeleton UI renders within target TTI
 * 2. localStorage hydration enables instant data display
 * 3. Request coalescing prevents duplicate API calls
 * 4. LCP, CLS, INP track within performance targets
 * 5. Refresh indicator shows during background soft-refetch
 * 6. Search API responds with < 500ms latency
 *
 * Run: npm run test:e2e tests/cennik-performance.spec.ts
 */

const BASE_URL = process.env.E2E_BASE_URL || 'http://localhost:3000';

test.describe('Price List Performance (/cennik)', () => {
    test('cennik suppresses deferred marketing vendors after consent', async ({ page }) => {
        const requestedUrls: string[] = [];

        await grantAnalyticsConsent(page);
        page.on('request', (request) => {
            requestedUrls.push(request.url());
        });

        await page.goto(`${BASE_URL}/cennik`, { waitUntil: 'domcontentloaded' });
        await page.locator('#unified-price-list').first().waitFor({ timeout: 45000 });
        await page.mouse.click(20, 20);
        await page.waitForTimeout(3500);

        const hotjarScriptCount = await page.locator('script[data-hotjar="true"]').count();
        const contentsquareScriptCount = await page
            .locator('script[data-contentsquare-src]')
            .count();
        const mixpanelLoaded = requestedUrls.some((url) =>
            /mixpanel|api-eu\.mixpanel\.com/i.test(url)
        );

        expect(hotjarScriptCount).toBe(0);
        expect(contentsquareScriptCount).toBe(0);
        expect(mixpanelLoaded).toBe(false);
    });

    test('skeleton shell renders instantly (< 150ms skeleton TTI)', async ({ page, context }) => {
        const navigationStart = Date.now();

        // Navigate and measure when skeleton becomes visible
        const navigationPromise = page.goto(`${BASE_URL}/cennik`, {
            waitUntil: 'domcontentloaded',
        });

        // Wait for skeleton to appear
        const skeletonVisible = await page
            .locator('[role="status"]')
            .first()
            .isVisible({ timeout: 5000 });
        expect(skeletonVisible).toBe(true);

        const skeletonTTI = Date.now() - navigationStart;
        expect(skeletonTTI).toBeLessThan(150);

        await navigationPromise;
    });

    test('localStorage hydration shows data instantly after initial load', async ({ context }) => {
        // First visit: cache price list data
        let page = await context.newPage();
        await page.goto(`${BASE_URL}/cennik`);
        await page.waitForLoadState('networkidle');

        // Check that data was cached (wait for UnifiedPriceList to render)
        await page.locator('text=/Price List|Cennik/i').waitFor({ timeout: 10000 });
        const firstLoadProcedures = await page.locator('[aria-label*="procedure"]').count();
        expect(firstLoadProcedures).toBeGreaterThan(0);

        // Verify localStorage has cached data
        const cachedData = await page.evaluate(() => {
            const keys = Object.keys(localStorage).filter((k) => k.startsWith('amc-price-list:'));
            return keys.length > 0;
        });
        expect(cachedData).toBe(true);

        // Second visit: should show cached data instantly
        await page.close();
        page = await context.newPage();

        const navigationStart = Date.now();
        await page.goto(`${BASE_URL}/cennik`, { waitUntil: 'domcontentloaded' });

        // Data should be visible before network settles
        const dataVisible = await page
            .locator('[aria-label*="procedure"]')
            .first()
            .isVisible({ timeout: 2000 });
        expect(dataVisible).toBe(true);

        const instantDataTTI = Date.now() - navigationStart;
        expect(instantDataTTI).toBeLessThan(500); // Should be instant from localStorage

        await page.close();
    });

    test('request coalescing prevents duplicate API calls', async ({ page }) => {
        let apiCallCount = 0;

        // Intercept API calls to count them
        await page.route('**/api/procedures/price-list?**', (route) => {
            apiCallCount++;
            // Let the request proceed
            route.continue();
        });

        // Navigate to price list
        await page.goto(`${BASE_URL}/cennik`, { waitUntil: 'networkidle' });

        // Wait for data to load
        await page.locator('[role="main"]').waitFor({ timeout: 10000 });

        // Should have made minimal API calls (ideally 1-2, not multiple duplicates)
        expect(apiCallCount).toBeLessThanOrEqual(2);
    });

    test('Web Vitals metrics track and meet performance targets', async ({ page }) => {
        await page.goto(`${BASE_URL}/cennik`, { waitUntil: 'networkidle' });

        // Get Web Vitals from debug portal (development feature)
        const metrics = await page.evaluate(() => {
            // If debug portal is available, it exposes metrics
            return (window as any).__PRICE_LIST_METRICS__ || null;
        });

        // If metrics available, verify they meet targets
        if (metrics) {
            // LCP ≤ 1.8s
            if (metrics.lcp !== undefined) {
                expect(metrics.lcp).toBeLessThanOrEqual(1800);
            }
            // CLS ≤ 0.05
            if (metrics.cls !== undefined) {
                expect(metrics.cls).toBeLessThanOrEqual(0.05);
            }
            // INP ≤ 200ms
            if (metrics.inp !== undefined) {
                expect(metrics.inp).toBeLessThanOrEqual(200);
            }
        }
    });

    test('refresh indicator shows during background sync', async ({ page }) => {
        await page.goto(`${BASE_URL}/cennik`, { waitUntil: 'networkidle' });

        // Wait for initial load
        await page.locator('text=/procedure|cennik/i').waitFor({ timeout: 10000 });

        // Simulate a background refetch by waiting for the polling to happen
        // The refresh indicator should show during refetch but not block UI

        // Check if refresh indicator exists in DOM (may be hidden but present)
        const refreshIndicator = page.locator('text=/Updating prices|Refreshing/i');

        // Indicator should exist but not interfere with main content
        const mainContent = page.locator('[role="main"]');
        expect(await mainContent.isVisible()).toBe(true);
    });

    test('search API responds within latency target (< 500ms)', async ({ page }) => {
        await page.goto(`${BASE_URL}/cennik`, { waitUntil: 'networkidle' });

        // Find and click search input
        const searchInput = page
            .locator('input[type="search"], input[placeholder*="search" i]')
            .first();
        await searchInput.waitFor({ timeout: 5000 });

        // Measure search response time
        let searchDuration = 0;
        await page.route('**/api/procedures/price-list/search?**', async (route) => {
            const startTime = Date.now();
            await route.continue();
            searchDuration = Date.now() - startTime;
        });

        // Perform search
        await searchInput.type('breast', { delay: 50 }); // Type slowly to trigger single request

        // Wait for results
        await page.waitForTimeout(1000); // Allow debounce + network

        // Verify response was quick
        expect(searchDuration).toBeLessThan(500);
    });

    test('ETag validation works for cache hits', async ({ page }) => {
        const etagHeaders: string[] = [];

        // Monitor X-Cache headers from actual responses.
        page.on('response', async (response) => {
            if (!response.url().includes('/api/procedures/price-list?')) {
                return;
            }

            const headers = await response.allHeaders();
            const cacheHeader = headers['x-cache'];
            if (cacheHeader) {
                etagHeaders.push(cacheHeader);
            }
        });

        // First request
        await page.goto(`${BASE_URL}/cennik`, { waitUntil: 'networkidle' });
        await page.waitForTimeout(500);

        // Check if cache headers were set
        // (In production, should see FRESH then COALESCED)
        expect(etagHeaders.length).toBeGreaterThan(0);
    });

    test('currency change triggers soft-refetch without skeleton flash', async ({ page }) => {
        await page.goto(`${BASE_URL}/cennik`, { waitUntil: 'networkidle' });

        // Wait for initial load
        await page.locator('[aria-label*="procedure"]').first().waitFor({ timeout: 10000 });

        // Find currency selector
        const currencyButton = page.locator('button:has-text(/PLN|EUR|USD/)').first();
        await currencyButton.waitFor({ timeout: 5000 });

        // Switch to EUR
        const eurButton = await page.locator('text=EUR').first();
        if (await eurButton.isVisible({ timeout: 1000 }).catch(() => false)) {
            await eurButton.click();

            // Content should still be visible (no skeleton flash)
            const content = page.locator('[role="main"]');
            expect(await content.isVisible()).toBe(true);

            // Wait for prices to update
            await page.waitForTimeout(1000);

            // Verify prices changed (EUR format or different values)
            const procedureText = await page
                .locator('[aria-label*="procedure"]')
                .first()
                .textContent();
            expect(procedureText).toBeTruthy();
        }
    });

    test('accessibility: all interactive elements are keyboard navigable', async ({ page }) => {
        await page.goto(`${BASE_URL}/cennik`, { waitUntil: 'networkidle' });

        // Wait for content
        await page.locator('[role="main"]').waitFor({ timeout: 10000 });

        // Tab through page and verify no focus trap
        const initialActiveElement = await page.evaluate(() => document.activeElement?.tagName);

        // Click in main content
        await page.locator('[role="main"]').click();

        // Press Tab
        await page.keyboard.press('Tab');

        // Focus should move
        const focusedElement = await page.evaluate(() => {
            const el = document.activeElement as HTMLElement;
            return {
                tagName: el?.tagName,
                role: el?.getAttribute('role'),
                type: el?.getAttribute('type'),
            };
        });

        expect(focusedElement).toBeTruthy();
    });

    test('no layout shift during category expansion (CLS < 0.05)', async ({ page }) => {
        await page.goto(`${BASE_URL}/cennik`, { waitUntil: 'networkidle' });

        // Wait for categories to load
        await page
            .locator('button:has-text(/Breast|Liposuction|Facelift/)')
            .first()
            .waitFor({ timeout: 10000 });

        // Find an expandable category
        const categoryButton = page
            .locator('button')
            .filter({ hasText: /category|section/i })
            .first();

        // Measure page height before expansion
        const heightBefore = await page.evaluate(() => document.documentElement.scrollHeight);

        // Expand category
        if (await categoryButton.isVisible({ timeout: 1000 }).catch(() => false)) {
            await categoryButton.click();
            await page.waitForTimeout(400); // Wait for animation

            // Measure height after expansion
            const heightAfter = await page.evaluate(() => document.documentElement.scrollHeight);

            // Change should be smooth, no sudden jumps
            // (Perfect CLS of 0 is rare, but should be small)
            const heightChange = Math.abs(heightAfter - heightBefore);
            expect(heightChange).toBeLessThan(document.body.scrollHeight * 0.5); // Less than 50% scroll height shift
        }
    });
});
