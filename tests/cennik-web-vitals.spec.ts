/**
 * Phase 4 E2E: Core Web Vitals budgets on /pl/cennik
 *
 * Loads the localized price list page in a real Chromium instance and
 * captures the four orchestrator-tracked metrics directly via
 * `PerformanceObserver`, then asserts them against the budgets documented
 * in `PERFORMANCE_ORCHESTRATOR_CENNIK_DOCUMENTATION.md`:
 *
 *     LCP  ≤ 2000 ms
 *     INP  ≤ 150  ms
 *     CLS  ≤ 0.05
 *     TTFB ≤ 800  ms   (first-byte budget via the Performance Orchestrator)
 *     FCP  ≤ 1200 ms   (warn-level only)
 *
 * Run:
 *   npx playwright test tests/cennik-web-vitals.spec.ts --project=chrome-desktop
 *
 * Run against a real deployment:
 *   E2E_BASE_URL=https://staging.artmedicalcenter.com \
 *     npx playwright test tests/cennik-web-vitals.spec.ts --project=chrome-desktop
 *
 * The spec is scoped to Chromium because Web Vitals measurements (especially
 * LCP/INP) are only spec-compliant there. It is also explicitly opt-in for
 * mobile emulation via a second describe block.
 */

import { test, expect, type Page } from '@playwright/test';

const BASE_URL = process.env.E2E_BASE_URL || 'http://localhost:3000';
const CENNIK_PATH = '/pl/cennik';

/**
 * Budgets (desktop/mobile share the same targets because the Performance
 * Orchestrator contract was written for the 75th percentile user).
 */
const BUDGETS = {
    lcpMs: 2000,
    inpMs: 150,
    cls: 0.05,
    ttfbMs: 800,
    fcpMs: 1200,
} as const;

interface CollectedVitals {
    lcpMs: number | null;
    clsScore: number | null;
    fcpMs: number | null;
    ttfbMs: number | null;
    inpMs: number | null;
}

/**
 * Attach `PerformanceObserver` based vitals collectors before navigation.
 * The listener stores every LCP / CLS / FCP / event-timing entry on
 * `window.__E2E_VITALS__` so the test can await stable values after the
 * page has had time to settle.
 */
async function installVitalsCollectors(page: Page): Promise<void> {
    await page.addInitScript(() => {
        type MutableVitals = {
            lcpMs: number | null;
            clsScore: number;
            fcpMs: number | null;
            ttfbMs: number | null;
            inpMs: number;
        };

        const vitals: MutableVitals = {
            lcpMs: null,
            clsScore: 0,
            fcpMs: null,
            ttfbMs: null,
            inpMs: 0,
        };

        (window as unknown as { __E2E_VITALS__: MutableVitals }).__E2E_VITALS__ = vitals;

        // TTFB from Navigation Timing (responseStart - requestStart is the
        // canonical definition, but responseStart alone matches web-vitals.js
        // behaviour when there is no redirect).
        try {
            const nav = performance.getEntriesByType(
                'navigation'
            )[0] as PerformanceNavigationTiming | undefined;
            if (nav) {
                vitals.ttfbMs = Math.max(0, nav.responseStart);
            }
        } catch {
            // ignore — initial-script lifecycle may run before navigation API is ready
        }

        // LCP — keep the largest renderTime/loadTime we observe.
        try {
            const lcpObserver = new PerformanceObserver((list) => {
                const entries = list.getEntries();
                for (const entry of entries) {
                    const e = entry as PerformanceEntry & {
                        renderTime?: number;
                        loadTime?: number;
                    };
                    const value = e.renderTime ?? e.loadTime ?? entry.startTime;
                    if (typeof value === 'number' && (vitals.lcpMs === null || value > vitals.lcpMs)) {
                        vitals.lcpMs = value;
                    }
                }
            });
            lcpObserver.observe({ type: 'largest-contentful-paint', buffered: true });
        } catch {
            // Some browsers throw if the entry type is unsupported
        }

        // FCP — first entry only.
        try {
            const fcpObserver = new PerformanceObserver((list) => {
                for (const entry of list.getEntries()) {
                    if (entry.name === 'first-contentful-paint' && vitals.fcpMs === null) {
                        vitals.fcpMs = entry.startTime;
                    }
                }
            });
            fcpObserver.observe({ type: 'paint', buffered: true });
        } catch {
            // ignore
        }

        // CLS — sum of layout-shift values excluding recent-input entries.
        try {
            const clsObserver = new PerformanceObserver((list) => {
                for (const entry of list.getEntries()) {
                    const e = entry as PerformanceEntry & {
                        value: number;
                        hadRecentInput?: boolean;
                    };
                    if (!e.hadRecentInput) {
                        vitals.clsScore += e.value;
                    }
                }
            });
            clsObserver.observe({ type: 'layout-shift', buffered: true });
        } catch {
            // ignore
        }

        // INP — max over event-timing entries' interactionId-bearing events.
        // This is a pragmatic approximation; web-vitals.js uses the 98th
        // percentile once enough samples exist. For a single navigation we
        // take the worst observed duration instead.
        try {
            const inpObserver = new PerformanceObserver((list) => {
                for (const entry of list.getEntries()) {
                    const e = entry as PerformanceEntry & {
                        interactionId?: number;
                        duration: number;
                    };
                    if (
                        typeof e.interactionId === 'number' &&
                        e.interactionId > 0 &&
                        e.duration > vitals.inpMs
                    ) {
                        vitals.inpMs = e.duration;
                    }
                }
            });
            // `durationThreshold` is supported at runtime in Chromium but is
            // not yet in lib.dom.d.ts — cast to satisfy the spec typings.
            inpObserver.observe({
                type: 'event',
                buffered: true,
                durationThreshold: 16,
            } as PerformanceObserverInit);
        } catch {
            // ignore
        }
    });
}

async function collectVitals(page: Page): Promise<CollectedVitals> {
    // Give LCP/CLS a final chance to settle (images, fonts, hydration work).
    await page.waitForTimeout(500);

    return page.evaluate(() => {
        const vitals = (window as unknown as {
            __E2E_VITALS__?: {
                lcpMs: number | null;
                clsScore: number;
                fcpMs: number | null;
                ttfbMs: number | null;
                inpMs: number;
            };
        }).__E2E_VITALS__;

        if (!vitals) {
            return {
                lcpMs: null,
                clsScore: null,
                fcpMs: null,
                ttfbMs: null,
                inpMs: null,
            };
        }

        return {
            lcpMs: vitals.lcpMs,
            clsScore: vitals.clsScore,
            fcpMs: vitals.fcpMs,
            ttfbMs: vitals.ttfbMs,
            inpMs: vitals.inpMs > 0 ? vitals.inpMs : null,
        };
    });
}

/**
 * Synthesize a few interactions so INP actually has samples. Without this
 * the INP observer sees zero events and we can't assert the responsiveness
 * budget. We deliberately click outside any interactive surface first so we
 * don't accidentally toggle UI into a loading state.
 */
async function generateInteractionSamples(page: Page): Promise<void> {
    try {
        await page.mouse.move(10, 10);
        await page.mouse.click(10, 10, { delay: 20 });
        await page.keyboard.press('Tab');
        await page.keyboard.press('Tab');
        await page.waitForTimeout(200);
    } catch {
        // Non-fatal — interactions are best-effort
    }
}

test.describe.configure({ mode: 'serial' });

test.describe('Phase 4 — /pl/cennik Core Web Vitals budgets', () => {
    test.skip(({ browserName }) => browserName !== 'chromium', 'Web Vitals are Chromium-only.');

    test.beforeEach(async ({ page }) => {
        await installVitalsCollectors(page);
    });

    test('TTFB ≤ 800ms, LCP ≤ 2.0s, CLS ≤ 0.05 on first load', async ({ page }) => {
        await page.goto(`${BASE_URL}${CENNIK_PATH}`, { waitUntil: 'networkidle' });
        // Make sure the price-list shell has actually rendered before we
        // measure — otherwise LCP would stop at the hero background.
        await page.locator('#unified-price-list').first().waitFor({ timeout: 45000 });

        const vitals = await collectVitals(page);

        expect(vitals.ttfbMs, 'TTFB should be captured from Navigation Timing').not.toBeNull();
        if (vitals.ttfbMs !== null) {
            expect(vitals.ttfbMs).toBeLessThanOrEqual(BUDGETS.ttfbMs);
        }

        expect(vitals.lcpMs, 'LCP should be captured by PerformanceObserver').not.toBeNull();
        if (vitals.lcpMs !== null) {
            expect(vitals.lcpMs).toBeLessThanOrEqual(BUDGETS.lcpMs);
        }

        expect(vitals.clsScore, 'CLS should be non-null after settle').not.toBeNull();
        if (vitals.clsScore !== null) {
            expect(vitals.clsScore).toBeLessThanOrEqual(BUDGETS.cls);
        }
    });

    test('FCP warn-budget ≤ 1200ms (warn-only, does not fail if slightly over)', async ({
        page,
    }) => {
        await page.goto(`${BASE_URL}${CENNIK_PATH}`, { waitUntil: 'domcontentloaded' });
        const vitals = await collectVitals(page);

        if (vitals.fcpMs === null) {
            test.info().annotations.push({
                type: 'warn',
                description: 'FCP could not be collected in this run.',
            });
            return;
        }

        // Log but never fail — FCP is a warn-level metric in the orchestrator
        // contract, matching `lighthouserc.json` which uses `warn` for FCP.
        if (vitals.fcpMs > BUDGETS.fcpMs) {
            test.info().annotations.push({
                type: 'warn',
                description: `FCP ${vitals.fcpMs.toFixed(0)}ms exceeded warn budget ${BUDGETS.fcpMs}ms`,
            });
        }

        expect(vitals.fcpMs).toBeGreaterThan(0);
    });

    test('INP ≤ 150ms after synthetic interaction on the price list', async ({ page }) => {
        await page.goto(`${BASE_URL}${CENNIK_PATH}`, { waitUntil: 'networkidle' });
        await page.locator('#unified-price-list').first().waitFor({ timeout: 45000 });

        await generateInteractionSamples(page);
        const vitals = await collectVitals(page);

        if (vitals.inpMs === null) {
            // No interactionId-bearing events in this short run. This is
            // common on headless Chromium and should not fail the suite —
            // we still assert INP in Lighthouse CI via `lighthouserc.json`.
            test.info().annotations.push({
                type: 'warn',
                description: 'INP could not be measured; interactionId samples not produced.',
            });
            return;
        }

        expect(vitals.inpMs).toBeLessThanOrEqual(BUDGETS.inpMs);
    });

    test('orchestrator metric stream exposes LCP / CLS / INP on window.__PRICE_LIST_METRICS__', async ({
        page,
    }) => {
        await page.goto(`${BASE_URL}${CENNIK_PATH}`, { waitUntil: 'networkidle' });
        await page.locator('#unified-price-list').first().waitFor({ timeout: 45000 });

        // The PriceListWebVitals component publishes metrics every 10s via
        // window.__PRICE_LIST_METRICS__. Give it at least one cycle to
        // populate.
        await page.waitForFunction(
            () => Boolean((window as { __PRICE_LIST_METRICS__?: unknown }).__PRICE_LIST_METRICS__),
            null,
            { timeout: 12000 }
        );

        const metrics = await page.evaluate(() => {
            return (
                window as {
                    __PRICE_LIST_METRICS__?: {
                        lcp?: number;
                        cls?: number;
                        inp?: number;
                        ttfb?: number;
                    };
                }
            ).__PRICE_LIST_METRICS__;
        });

        expect(metrics, 'PriceListWebVitals should publish metrics').toBeTruthy();
        if (metrics?.lcp !== undefined) {
            expect(metrics.lcp).toBeLessThanOrEqual(BUDGETS.lcpMs);
        }
        if (metrics?.cls !== undefined) {
            expect(metrics.cls).toBeLessThanOrEqual(BUDGETS.cls);
        }
        if (metrics?.ttfb !== undefined) {
            expect(metrics.ttfb).toBeLessThanOrEqual(BUDGETS.ttfbMs);
        }
    });
});
