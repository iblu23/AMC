import { expect, test } from '@playwright/test';

test.describe('For Patients modal responsiveness', () => {
    test.beforeEach(async ({ page }) => {
        await page.goto('/pl/dla-pacjentow');
        await page.locator('#dla-pacjentow').scrollIntoViewIfNeeded();
    });

    test('opens within the viewport without horizontal overflow', async ({ page }, testInfo) => {
        const section = page.locator('#dla-pacjentow');
        const firstCard = section.locator('button[aria-haspopup="dialog"]').first();

        await expect(firstCard).toBeVisible();
        await firstCard.click();

        const dialog = page.locator('[aria-labelledby="patient-modal-title"]');
        await expect(dialog).toBeVisible();
        await expect(dialog).toBeInViewport();

        const metrics = await dialog.evaluate((element) => {
            const rect = element.getBoundingClientRect();
            return {
                top: rect.top,
                right: rect.right,
                left: rect.left,
                width: rect.width,
                viewportWidth: window.innerWidth,
                viewportHeight: window.innerHeight,
                documentScrollWidth: document.documentElement.scrollWidth,
                documentClientWidth: document.documentElement.clientWidth,
            };
        });

        expect(metrics.left).toBeGreaterThanOrEqual(-1);
        expect(metrics.top).toBeGreaterThanOrEqual(-1);
        expect(metrics.right).toBeLessThanOrEqual(metrics.viewportWidth + 1);
        expect(metrics.width).toBeLessThanOrEqual(metrics.viewportWidth + 1);
        expect(metrics.documentScrollWidth).toBeLessThanOrEqual(metrics.documentClientWidth + 1);

        if (testInfo.project.name === 'iphone-safari') {
            expect(metrics.top).toBeLessThan(metrics.viewportHeight * 0.25);
        }

        const closeButton = dialog.getByRole('button', { name: /close|zamknij/i });
        await expect(closeButton).toBeInViewport();
        const closeMetrics = await closeButton.evaluate((element) => ({
            offsetWidth: (element as HTMLElement).offsetWidth,
            offsetHeight: (element as HTMLElement).offsetHeight,
        }));
        const minimumTouchTarget = testInfo.project.name === 'iphone-safari' ? 33 : 40;

        expect(closeMetrics.offsetWidth).toBeGreaterThanOrEqual(minimumTouchTarget);
        expect(closeMetrics.offsetHeight).toBeGreaterThanOrEqual(minimumTouchTarget);

        await page.keyboard.press('Escape');
        await expect(dialog).toBeHidden();
    });
});
