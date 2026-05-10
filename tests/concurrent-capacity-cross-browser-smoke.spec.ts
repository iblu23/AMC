import { test, expect } from '@playwright/test';

/**
 * Lightweight smoke pass executed across Playwright projects (Chrome, Firefox,
 * Safari/WebKit, mobile emulators) to guard layout/runtime parity after capacity work.
 */
test.describe('Concurrent capacity — cross-browser smoke', () => {
    test('locale marketing home renders', async ({ page }) => {
        await page.goto('/pl', { waitUntil: 'domcontentloaded' });
        await expect(page.locator('body')).toBeVisible();
        const readyState = await page.evaluate(() => document.readyState);
        expect(['interactive', 'complete']).toContain(readyState);
    });
});
