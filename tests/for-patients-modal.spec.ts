import { expect, test } from '@playwright/test';

test.describe('For Patients modal responsiveness', () => {
    test.beforeEach(async ({ page }) => {
        await page.goto('/pl/dla-pacjentow');
        const section = page.locator('main #dla-pacjentow').first();
        await expect(section).toBeVisible();
        await section.evaluate((element) => {
            element.scrollIntoView({ block: 'center', inline: 'nearest' });
        });
    });

    test('opens within the viewport without horizontal overflow', async ({ page }, testInfo) => {
        const section = page.locator('#dla-pacjentow');
        const firstCard = section.locator('button[aria-haspopup="dialog"]').first();

        await expect(firstCard).toBeVisible();
        await firstCard.click({ force: true });

        const dialog = page.locator('[aria-labelledby="patient-modal-title"]');
        await expect(dialog).toBeVisible();
        await expect(dialog).toBeInViewport();
        await expect
            .poll(async () =>
                dialog.evaluate((element) => {
                    const rect = element.getBoundingClientRect();
                    const visualViewportHeight =
                        window.visualViewport?.height ?? window.innerHeight;

                    return rect.top >= -1 && rect.bottom <= visualViewportHeight + 1;
                })
            )
            .toBe(true);
        await expect
            .poll(async () =>
                page.evaluate(() => ({
                    bodyOverflow: window.getComputedStyle(document.body).overflow,
                    htmlOverflow: window.getComputedStyle(document.documentElement).overflow,
                }))
            )
            .toEqual(
                expect.objectContaining({
                    htmlOverflow: 'hidden',
                })
            );

        const overlay = page.getByTestId('for-patients-modal-overlay');
        const shell = page.getByTestId('for-patients-modal-shell');
        const isCompactMobileProject =
            testInfo.project.name === 'android-flagship' ||
            testInfo.project.name === 'samsung-android' ||
            testInfo.project.name === 'firefox-mobile' ||
            testInfo.project.name === 'iphone-safari';
        const overlayStyles = await overlay.evaluate((element) => {
            const styles = window.getComputedStyle(element);
            return {
                alignItems: styles.alignItems,
                justifyContent: styles.justifyContent,
                paddingTop: styles.paddingTop,
                paddingBottom: styles.paddingBottom,
                overflowY: styles.overflowY,
            };
        });
        const shellStyles = await shell.evaluate((element) => {
            const styles = window.getComputedStyle(element);
            return {
                marginTop: styles.marginTop,
                marginBottom: styles.marginBottom,
                maxHeight: styles.maxHeight,
            };
        });
        const lockState = await page.evaluate(() => ({
            bodyOverflow: window.getComputedStyle(document.body).overflow,
            htmlOverflow: window.getComputedStyle(document.documentElement).overflow,
        }));

        const metrics = await dialog.evaluate((element) => {
            const rect = element.getBoundingClientRect();
            return {
                top: rect.top,
                bottom: rect.bottom,
                right: rect.right,
                left: rect.left,
                width: rect.width,
                height: rect.height,
                viewportWidth: window.innerWidth,
                viewportHeight: window.innerHeight,
                visualViewportHeight: window.visualViewport?.height ?? window.innerHeight,
                documentScrollWidth: document.documentElement.scrollWidth,
                documentClientWidth: document.documentElement.clientWidth,
            };
        });

        expect(metrics.left).toBeGreaterThanOrEqual(-1);
        expect(metrics.top).toBeGreaterThanOrEqual(-1);
        expect(metrics.right).toBeLessThanOrEqual(metrics.viewportWidth + 1);
        expect(metrics.bottom).toBeLessThanOrEqual(metrics.visualViewportHeight + 1);
        expect(metrics.width).toBeLessThanOrEqual(metrics.viewportWidth + 1);
        expect(metrics.height).toBeLessThanOrEqual(metrics.viewportHeight + 1);
        expect(metrics.documentScrollWidth).toBeLessThanOrEqual(metrics.documentClientWidth + 1);
        expect(overlayStyles.alignItems).toBe(isCompactMobileProject ? 'flex-start' : 'center');
        expect(overlayStyles.justifyContent).toBe('center');
        expect(overlayStyles.overflowY).toBe('auto');
        expect(parseFloat(overlayStyles.paddingTop)).toBeGreaterThanOrEqual(16);
        expect(parseFloat(overlayStyles.paddingBottom)).toBeGreaterThanOrEqual(16);
        expect(lockState.htmlOverflow).toBe('hidden');
        expect(shellStyles.maxHeight).not.toBe('none');

        if (isCompactMobileProject || testInfo.project.name === 'tablet-chrome') {
            expect(shellStyles.marginTop).not.toBe('auto');
            expect(shellStyles.marginBottom).not.toBe('auto');
        }

        const closeButton = dialog.getByRole('button', { name: /close|zamknij/i });
        const closeMetrics = await closeButton.evaluate((element) => ({
            offsetWidth: (element as HTMLElement).offsetWidth,
            offsetHeight: (element as HTMLElement).offsetHeight,
        }));
        const minimumTouchTarget = testInfo.project.name === 'iphone-safari' ? 30 : 40;

        expect(closeMetrics.offsetWidth).toBeGreaterThanOrEqual(minimumTouchTarget);
        expect(closeMetrics.offsetHeight).toBeGreaterThanOrEqual(minimumTouchTarget);

        await page.keyboard.press('Escape');
        await expect(dialog).toBeHidden();
    });
});
