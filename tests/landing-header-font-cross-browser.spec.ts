import { expect, test } from '@playwright/test';

test.describe('Landing header nav typography', () => {
    test('captures computed styles for desktop nav labels', async ({ page, browserName }) => {
        await page.goto('/pl', { waitUntil: 'domcontentloaded' });

        const firstNavLabel = page.getByTestId('landing-header-nav-label').first();
        await expect(firstNavLabel).toBeVisible();

        const metrics = await firstNavLabel.evaluate((element) => {
            const styles = window.getComputedStyle(element);
            const { width, height } = element.getBoundingClientRect();

            return {
                text: element.textContent?.trim() ?? '',
                browserName: navigator.userAgent,
                fontFamily: styles.fontFamily,
                fontSize: styles.fontSize,
                fontWeight: styles.fontWeight,
                letterSpacing: styles.letterSpacing,
                lineHeight: styles.lineHeight,
                textTransform: styles.textTransform,
                width: Number(width.toFixed(2)),
                height: Number(height.toFixed(2)),
            };
        });

        console.log(`${browserName}: ${JSON.stringify(metrics)}`);

        expect(metrics.text.length).toBeGreaterThan(0);
        expect(metrics.fontFamily).toContain('Lato');
    });
});
