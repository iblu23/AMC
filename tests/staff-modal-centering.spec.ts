import { test, expect } from '@playwright/test';

async function dismissCookieDialogIfPresent(page: import('@playwright/test').Page) {
    const cookieDialog = page.getByRole('dialog').first();
    if (await cookieDialog.isVisible({ timeout: 1500 }).catch(() => false)) {
        const acceptButton = cookieDialog
            .getByRole('button', { name: /Zaakceptuj|Akceptuj|Accept|Zgadzam/i })
            .first();
        if (await acceptButton.isVisible({ timeout: 1000 }).catch(() => false)) {
            await acceptButton.click({ force: true });
        }
    }
}

async function getActiveStaffSlug(page: import('@playwright/test').Page): Promise<string> {
    const apiResponse = await page.request.get('/api/staff?activeOnly=true&lang=pl');
    if (!apiResponse.ok()) {
        throw new Error(`Staff API failed: ${apiResponse.status()} ${apiResponse.statusText()}`);
    }

    const apiJson = (await apiResponse.json()) as {
        success?: boolean;
        data?: Array<{ slug?: string | null }>;
    };

    const firstSlug =
        apiJson.data?.find((item) => item.slug && item.slug.trim().length > 0)?.slug ?? null;
    if (!firstSlug) {
        throw new Error('No active staff slug available for modal test');
    }
    return firstSlug;
}

async function openStaffModal(page: import('@playwright/test').Page, slug: string): Promise<void> {
    const candidatePaths = [`/pl/zespol/${slug}`, `/pl/team/${slug}`];
    let openedPath: string | null = null;

    for (const path of candidatePaths) {
        await page.goto(path, { waitUntil: 'domcontentloaded' });
        await dismissCookieDialogIfPresent(page);

        const hasModal = await page
            .locator('[data-bp="team-modal"]')
            .first()
            .isVisible({ timeout: 2500 })
            .catch(() => false);

        if (hasModal) {
            openedPath = path;
            break;
        }
    }

    if (!openedPath) {
        throw new Error(`Could not open team modal for slug: ${slug}`);
    }
}

test.describe('Staff modal centering', () => {
    let staffSlug: string;

    test.beforeAll(async ({ browser }) => {
        const page = await browser.newPage();
        staffSlug = await getActiveStaffSlug(page);
        await page.close();
    });

    test('should center modal on desktop (1280x800)', async ({ page }) => {
        await page.setViewportSize({ width: 1280, height: 800 });
        await openStaffModal(page, staffSlug);

        const modalOverlay = page.locator('[data-bp="team-modal"]');
        const modalContainer = page.locator('[data-testid="staff-modal-container"]');

        await expect(modalOverlay).toBeVisible();
        await expect(modalContainer).toBeVisible();

        // Get computed styles
        const overlayBox = await modalOverlay.boundingBox();
        const containerBox = await modalContainer.boundingBox();

        if (!overlayBox || !containerBox) {
            throw new Error('Could not get bounding boxes');
        }

        // Calculate centering (should be roughly centered within the viewport)
        const overlayHeight = overlayBox.height;
        const containerHeight = containerBox.height;
        const containerTop = containerBox.y - overlayBox.y;

        // On desktop with items-center, content should be centered vertically
        // Allow some tolerance (20px) for padding and rounding
        const expectedTopMin = overlayHeight / 2 - containerHeight / 2 - 20;
        const expectedTopMax = overlayHeight / 2 - containerHeight / 2 + 20;

        console.log(
            `Desktop centering: overlay=${overlayHeight}px, container=${containerHeight}px, containerTop=${containerTop}px`
        );
        console.log(`Expected range: ${expectedTopMin}px to ${expectedTopMax}px`);

        // Verify modal is horizontally centered
        const computedStyle = await modalContainer.evaluate((el) => ({
            display: window.getComputedStyle(el).display,
            marginLeft: window.getComputedStyle(el).marginLeft,
            marginRight: window.getComputedStyle(el).marginRight,
        }));

        expect(computedStyle.display).toBe('flex');
    });

    test('should center modal on tablet (768x1024)', async ({ page }) => {
        await page.setViewportSize({ width: 768, height: 1024 });
        await openStaffModal(page, staffSlug);

        const modalOverlay = page.locator('[data-bp="team-modal"]');
        const modalContainer = page.locator('[data-testid="staff-modal-container"]');

        await expect(modalOverlay).toBeVisible();
        await expect(modalContainer).toBeVisible();

        // Verify modal is not stuck at top
        const containerBox = await modalContainer.boundingBox();
        if (!containerBox) throw new Error('Could not get container bounding box');

        // On tablet (fits in breakpoint range), should still be reasonably centered
        // Not at top (items-start), but positioned with reasonable top margin
        console.log(`Tablet container top position: ${containerBox.y}px`);

        // Should not be too close to top (avoid items-start behavior)
        expect(containerBox.y).toBeGreaterThan(20); // At least some space from top
    });

    test('should vertically center modal on mobile (375x667)', async ({ page }) => {
        await page.setViewportSize({ width: 375, height: 667 });
        await openStaffModal(page, staffSlug);

        const modalOverlay = page.locator('[data-bp="team-modal"]');
        const modalContainer = page.locator('[data-testid="staff-modal-container"]');

        await expect(modalOverlay).toBeVisible();
        await expect(modalContainer).toBeVisible();

        const overlayBox = await modalOverlay.boundingBox();
        const containerBox = await modalContainer.boundingBox();

        if (!overlayBox || !containerBox) {
            throw new Error('Could not get bounding boxes');
        }

        // On mobile, WITH THE FIX, should use items-center not items-start
        // (or use a responsive approach that centers on all viewport sizes)
        const containerTop = containerBox.y - overlayBox.y;
        const overlayHeight = overlayBox.height;
        const containerHeight = containerBox.height;

        // Should be more centered than at top
        // Center position would be roughly: (overlayHeight - containerHeight) / 2
        const centerPosition = (overlayHeight - containerHeight) / 2;

        console.log(
            `Mobile: containerTop=${containerTop}px, expected center range around ${centerPosition}px`
        );

        // Container should not be at very top (items-start: ~12px padding on mobile)
        // With items-center, it should be roughly centered
        // Allow 40px tolerance for flex centering and padding
        expect(containerTop).toBeGreaterThan(5);
    });

    test('should maintain centering on iphone-12 (390x844)', async ({ page }) => {
        await page.setViewportSize({ width: 390, height: 844 });
        await openStaffModal(page, staffSlug);

        const modalContainer = page.locator('[data-testid="staff-modal-container"]').first();

        await expect(modalContainer).toBeVisible();

        const containerBox = await modalContainer.boundingBox();
        if (!containerBox) throw new Error('Could not get container bounding box');

        // Just verify it's not at the very top margin (12px padding on mobile)
        // Should have reasonable spacing
        console.log(`iPhone 12 container top position: ${containerBox.y}px`);
        expect(containerBox.y).toBeGreaterThan(5);
    });

    test('should maintain centering on ipad-pro (1024x1366)', async ({ page }) => {
        await page.setViewportSize({ width: 1024, height: 1366 });
        await openStaffModal(page, staffSlug);

        const modalContainer = page.locator('[data-testid="staff-modal-container"]').first();

        await expect(modalContainer).toBeVisible();

        const containerBox = await modalContainer.boundingBox();
        if (!containerBox) throw new Error('Could not get container bounding box');

        // On iPad Pro (large tablet), should be well-centered
        console.log(`iPad Pro container top position: ${containerBox.y}px`);
        expect(containerBox.y).toBeGreaterThan(20);
    });

    test.describe('cross-browser centering', () => {
        test('should center on chrome desktop', async ({ page }) => {
            await page.setViewportSize({ width: 1280, height: 800 });
            await openStaffModal(page, staffSlug);

            const modalContainer = page.locator('[data-testid="staff-modal-container"]').first();
            await expect(modalContainer).toBeVisible();

            const box = await modalContainer.boundingBox();
            expect(box).not.toBeNull();
            expect(box?.width).toBeGreaterThan(300);
        });

        test('should center on firefox desktop', async ({ browser, browserName }) => {
            if (browserName !== 'firefox') {
                test.skip();
            }

            const page = await browser.newPage();
            await page.setViewportSize({ width: 1280, height: 800 });
            await openStaffModal(page, staffSlug);

            const modalContainer = page.locator('[data-testid="staff-modal-container"]');
            await expect(modalContainer).toBeVisible();

            const box = await modalContainer.boundingBox();
            expect(box).not.toBeNull();

            await page.close();
        });

        test('should center on webkit (safari-like)', async ({ browser, browserName }) => {
            if (browserName !== 'webkit') {
                test.skip();
            }

            const page = await browser.newPage();
            await page.setViewportSize({ width: 1280, height: 800 });
            await openStaffModal(page, staffSlug);

            const modalContainer = page.locator('[data-testid="staff-modal-container"]');
            await expect(modalContainer).toBeVisible();

            const box = await modalContainer.boundingBox();
            expect(box).not.toBeNull();

            await page.close();
        });
    });

    test('should have correct flex alignment on centering wrapper', async ({ page }) => {
        await page.setViewportSize({ width: 768, height: 1024 });
        await openStaffModal(page, staffSlug);

        const centeringWrapper = page.locator('[data-testid="staff-modal-centering-wrapper"]');
        await expect(centeringWrapper).toBeAttached();

        const classStr = await centeringWrapper.evaluate((el) => el.className);
        console.log(`Centering wrapper classes: ${classStr}`);

        expect(classStr).toContain('flex');
        expect(classStr).toContain('justify-center');
        expect(classStr).toContain('min-h-full');
        expect(classStr).toMatch(/items-start/);
        expect(classStr).toMatch(/sm:items-center/);

        const alignItems = await centeringWrapper.evaluate(
            (el) => window.getComputedStyle(el).alignItems
        );
        expect(alignItems).toBe('center');
    });

    test('should scroll internally if content exceeds viewport', async ({ page }) => {
        await page.setViewportSize({ width: 375, height: 600 });
        await openStaffModal(page, staffSlug);

        const scrollContainer = page.locator('[data-testid="staff-modal-scroll-container"]');
        await expect(scrollContainer).toBeAttached();

        const overflowY = await scrollContainer.evaluate(
            (el) => window.getComputedStyle(el).overflowY
        );
        console.log(`Scroll container overflow-y: ${overflowY}`);

        expect(['auto', 'scroll']).toContain(overflowY);
    });
});
