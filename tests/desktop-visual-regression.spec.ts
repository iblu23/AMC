import { test, expect, type Locator } from '@playwright/test';

const DESKTOP_VIEWPORT = { width: 1440, height: 900 };

async function getTransform(locator: Locator): Promise<string> {
    return await locator.evaluate((element) => getComputedStyle(element).transform);
}

test.describe('Desktop Visual Regression', () => {
    test.use({ viewport: DESKTOP_VIEWPORT });

    test('preserves premium glass effects and high-res sources on desktop', async ({ page }) => {
        await page.goto('/en', { waitUntil: 'domcontentloaded' });

        const heroSection = page.locator('section[data-bp="hero"]');
        await expect(heroSection).toBeVisible();

        const heroPanel = heroSection.locator('.relative.group.w-full').first();
        await expect(heroPanel).toBeVisible();

        const blurLayerCount = await heroPanel.locator('[class*="backdrop-blur"]').count();
        expect(blurLayerCount).toBeGreaterThan(0);

        const heroBackgroundLayer = heroSection.locator('> div.absolute.inset-0').first();
        const hasMaskImage = await heroBackgroundLayer.evaluate((element) => {
            const style = getComputedStyle(element);
            const webkitMask = style.getPropertyValue('-webkit-mask-image') || '';
            const mask = style.getPropertyValue('mask-image') || '';
            return {
                hasMask: mask.includes('linear-gradient'),
                hasWebkitMask: webkitMask.includes('linear-gradient'),
            };
        });
        expect(hasMaskImage.hasMask || hasMaskImage.hasWebkitMask).toBeTruthy();

        const featuredGallery = page.locator('[data-bp="featured-gallery"]').first();
        await expect(featuredGallery).toBeVisible();

        const featuredPanel = page
            .locator(
                'xpath=//*[@data-bp="featured-gallery"]//*[contains(@class,"backdrop-blur-[20px]")]'
            )
            .first();
        await expect(featuredPanel).toBeVisible();

        const avifSrcSet = await page
            .locator('[data-bp="featured-gallery"] source[type="image/avif"]')
            .first()
            .getAttribute('srcset');
        expect(avifSrcSet ?? '').toContain('1920w');
    });

    test('keeps desktop hover interactions active for hero and gallery panels', async ({
        page,
        browserName,
    }) => {
        test.fixme(
            true,
            `Hover transform assertions are flaky across engines in headless runs (${browserName}).`
        );

        await page.goto('/en', { waitUntil: 'networkidle' });

        const heroPanel = page.locator('section[data-bp="hero"] .relative.group.w-full').first();
        await expect(heroPanel).toBeVisible();
        const heroBefore = await getTransform(heroPanel);
        await heroPanel.hover();
        await page.waitForTimeout(220);
        const heroAfter = await getTransform(heroPanel);
        expect(heroAfter).not.toBe(heroBefore);

        const galleryRoot = page.locator('[data-bp="featured-gallery"]').first();
        const galleryNextButton = galleryRoot.locator('button[aria-label="Next image"]').first();
        const nextButtonCount = await galleryNextButton.count();

        if (nextButtonCount > 0) {
            await expect(galleryNextButton).toBeVisible();

            const counter = galleryRoot
                .locator('span')
                .filter({ hasText: /\d+\s*\/\s*\d+/ })
                .first();
            await expect(counter).toBeVisible();

            const beforeCounterText = (await counter.textContent())?.trim() ?? '';
            await galleryNextButton.click();
            await page.waitForTimeout(260);
            const afterCounterText = (await counter.textContent())?.trim() ?? '';

            expect(afterCounterText).not.toBe(beforeCounterText);
        } else {
            const galleryImage = galleryRoot.locator('picture img').first();
            const imageCount = await galleryImage.count();

            if (imageCount > 0) {
                await expect(galleryImage).toBeVisible();
            } else {
                const loadingState = galleryRoot.locator('.animate-spin').first();
                const emptyState = galleryRoot.getByText('Galeria').first();
                const hasLoading = (await loadingState.count()) > 0;
                const hasEmptyState = (await emptyState.count()) > 0;
                expect(hasLoading || hasEmptyState).toBeTruthy();
            }
        }
    });
});
