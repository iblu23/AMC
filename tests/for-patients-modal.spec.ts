import { expect, test } from '@playwright/test';

test.describe('For Patients modal responsiveness', () => {
    test.beforeEach(async ({ page }) => {
        await page.goto('/pl/dla-pacjentow');

        const acceptCookiesButton = page.getByRole('button', {
            name: /zaakceptuj wszystkie|accept all/i,
        });

        if (await acceptCookiesButton.isVisible().catch(() => false)) {
            await acceptCookiesButton.click();
        }

        const section = page.locator('main #dla-pacjentow').first();
        await expect(section).toBeVisible();
        await section.evaluate((element) => {
            element.scrollIntoView({ block: 'center', inline: 'nearest' });
        });
    });

    test('opens within the viewport without horizontal overflow', async ({ page }, testInfo) => {
        const section = page.locator('#dla-pacjentow');
        const firstCard = section.locator('button[aria-haspopup="dialog"]').first();

        await expect(firstCard).toBeVisible({ timeout: 15000 });
        try {
            await firstCard.click({ force: true });
        } catch {
            await firstCard.evaluate((element) => {
                (element as HTMLElement).click();
            });
        }

        const dialog = page.getByTestId('for-patients-modal-shell');
        await expect(dialog).toBeVisible({ timeout: 15000 });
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
            const viewportCenterX = window.innerWidth / 2;
            const layoutViewportCenterY = window.innerHeight / 2;
            const viewportCenterY =
                (window.visualViewport?.offsetTop ?? 0) +
                (window.visualViewport?.height ?? window.innerHeight) / 2;

            return {
                right: rect.right,
                left: rect.left,
                width: rect.width,
                height: rect.height,
                viewportWidth: window.innerWidth,
                documentScrollWidth: document.documentElement.scrollWidth,
                documentClientWidth: document.documentElement.clientWidth,
                containsViewportCenterX:
                    rect.left <= viewportCenterX && rect.right >= viewportCenterX,
                containsViewportCenterY:
                    (rect.top <= viewportCenterY && rect.bottom >= viewportCenterY) ||
                    (rect.top <= layoutViewportCenterY && rect.bottom >= layoutViewportCenterY),
            };
        });

        expect(metrics.left).toBeGreaterThanOrEqual(-1);
        expect(metrics.right).toBeLessThanOrEqual(metrics.viewportWidth + 1);
        expect(metrics.width).toBeLessThanOrEqual(metrics.viewportWidth + 1);
        expect(metrics.documentScrollWidth).toBeLessThanOrEqual(metrics.documentClientWidth + 1);
        expect(metrics.containsViewportCenterX).toBe(true);
        expect(metrics.containsViewportCenterY).toBe(true);
        expect(overlayStyles.alignItems).toBe('center');
        expect(overlayStyles.justifyContent).toBe('center');
        expect(overlayStyles.overflowY).toBe('hidden');
        expect(parseFloat(overlayStyles.paddingTop)).toBeGreaterThanOrEqual(16);
        expect(parseFloat(overlayStyles.paddingBottom)).toBeGreaterThanOrEqual(16);
        expect(lockState.htmlOverflow).toBe('hidden');
        expect(shellStyles.maxHeight).not.toBe('none');
        expect(parseFloat(shellStyles.marginTop)).toBeGreaterThanOrEqual(0);
        expect(parseFloat(shellStyles.marginBottom)).toBeGreaterThanOrEqual(0);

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
