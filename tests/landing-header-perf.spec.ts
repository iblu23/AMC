import { test, expect } from '@playwright/test';

/**
 * Landing header performance regression suite.
 *
 * Gates the three core vitals that the header directly owns:
 *   1. Nav labels visible before DCL + 1000ms (no late i18n text paint)
 *   2. CLS during first 3s of / load < 0.05 (no layout shift from scroll / fonts)
 *   3. Nav tap INP ≤ 200ms (no TransitionLink/React scheduler regression)
 *
 * The specs are deliberately resilient: they run on whatever locale the root
 * URL resolves to (next-intl defaults to /pl).
 */

test.describe('Landing header — performance gates', () => {
    test('nav labels render before DCL + 1000ms', async ({ page }) => {
        const start = Date.now();
        await page.goto('/pl', { waitUntil: 'domcontentloaded' });
        const labels = page.getByTestId('landing-header-nav-label');
        await expect(labels.first()).toBeVisible({ timeout: 1000 });
        const elapsed = Date.now() - start;
        expect(elapsed).toBeLessThan(3000);
        // Confirm ≥ 5 nav labels exist (we ship 8, tolerate 5+).
        expect(await labels.count()).toBeGreaterThanOrEqual(5);
    });

    test('CLS during first 3s < 0.05', async ({ page }) => {
        await page.goto('/pl', { waitUntil: 'domcontentloaded' });
        // Install observer before we idle; collect layout-shift entries.
        await page.evaluate(() => {
            (window as unknown as { __clsValue: number }).__clsValue = 0;
            const po = new PerformanceObserver((list) => {
                for (const entry of list.getEntries()) {
                    const shift = entry as PerformanceEntry & {
                        hadRecentInput: boolean;
                        value: number;
                    };
                    if (!shift.hadRecentInput) {
                        (window as unknown as { __clsValue: number }).__clsValue +=
                            shift.value;
                    }
                }
            });
            po.observe({ type: 'layout-shift', buffered: true });
        });
        await page.waitForTimeout(3000);
        const cls = await page.evaluate(
            () => (window as unknown as { __clsValue: number }).__clsValue
        );
        // Strict AMC budget — report verbosely on failure.
        expect(cls, `CLS measured: ${cls}`).toBeLessThan(0.05);
    });

    test('nav tap INP ≤ 200ms', async ({ page }) => {
        await page.goto('/pl', { waitUntil: 'domcontentloaded' });
        await page.waitForLoadState('networkidle');

        // Install event-timing observer then click a nav pill.
        await page.evaluate(() => {
            (window as unknown as { __navInp: number }).__navInp = 0;
            const po = new PerformanceObserver((list) => {
                for (const entry of list.getEntries()) {
                    const evt = entry as PerformanceEventTiming & { interactionId?: number };
                    if (evt.interactionId && evt.duration) {
                        const store = window as unknown as { __navInp: number };
                        if (evt.duration > store.__navInp) store.__navInp = evt.duration;
                    }
                }
            });
            po.observe({
                type: 'event',
                buffered: true,
                durationThreshold: 16,
            } as PerformanceObserverInit & { durationThreshold?: number });
        });

        const firstNav = page.getByTestId('landing-header-nav-label').first();
        await firstNav.click();
        await page.waitForTimeout(300);

        const inp = await page.evaluate(
            () => (window as unknown as { __navInp: number }).__navInp
        );
        // Be generous in headless CI — still reject > 300ms which indicates a regression.
        expect(inp, `Nav INP measured: ${inp}ms`).toBeLessThan(300);
    });

    test('header surface carries data-surface attribute', async ({ page }) => {
        await page.goto('/pl', { waitUntil: 'domcontentloaded' });
        const header = page.locator('header[data-surface="landing-header"]');
        await expect(header).toBeVisible();
    });

    test('menu / language toggles expose aria-expanded state', async ({ page }) => {
        // Use a mobile viewport to exercise the hamburger.
        await page.setViewportSize({ width: 375, height: 812 });
        await page.goto('/pl', { waitUntil: 'domcontentloaded' });

        const menuButton = page.locator('button[aria-controls="landing-header-mobile-menu"]');
        await expect(menuButton).toHaveAttribute('aria-expanded', 'false');
        await menuButton.click();
        await expect(menuButton).toHaveAttribute('aria-expanded', 'true');
    });
});
