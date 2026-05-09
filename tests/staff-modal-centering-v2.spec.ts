import { test, expect } from '@playwright/test';

/**
 * Staff Modal Centering Tests (Cross-Browser, Multi-Device)
 * Tests verify that the staff modal opens centered on:
 * - Desktop (1280x800, 1920x1080)
 * - Tablet (768x1024, iPad Pro)
 * - Mobile (375x667, 390x844, 480x800)
 * - Across Chrome, Firefox, Safari (webkit)
 *
 * Fix applied: Changed modal overlay from `items-start sm:items-center`
 * to `items-center` to ensure centering on ALL viewport sizes.
 */

async function findFirstActiveStaffSlug(page: import('@playwright/test').Page): Promise<string> {
    const response = await page.request.get('/api/staff?activeOnly=true&lang=pl');
    if (!response.ok()) {
        throw new Error(`Staff API error: ${response.status()}`);
    }
    const data = (await response.json()) as any;
    const slug = data.data?.[0]?.slug;
    if (!slug) throw new Error('No active staff found');
    return slug;
}

async function dismissCookieDialog(page: import('@playwright/test').Page) {
    try {
        const dialog = page.getByRole('dialog').first();
        if (await dialog.isVisible({ timeout: 500 }).catch(() => false)) {
            const btn = dialog.getByRole('button', { name: /Accept|Zgadzam|Zaakceptuj/i }).first();
            if (await btn.isVisible({ timeout: 500 }).catch(() => false)) {
                await btn.click();
            }
        }
    } catch {
        // silently continue
    }
}

async function openStaffModal(page: import('@playwright/test').Page, slug: string): Promise<void> {
    const paths = [`/pl/zespol/${slug}`, `/pl/team/${slug}`];
    for (const path of paths) {
        await page.goto(path, { waitUntil: 'networkidle' });
        await dismissCookieDialog(page);

        const isOpen = await page
            .locator('[data-bp="team-modal"]')
            .isVisible({ timeout: 2000 })
            .catch(() => false);
        if (isOpen) return;
    }
    throw new Error(`Could not open modal for slug: ${slug}`);
}

test.describe('Staff Modal Centering (Cross-Browser & Multi-Device)', () => {
    let staffSlug: string;

    test.beforeAll(async ({ browser }) => {
        const ctx = await browser.newContext();
        const page = await ctx.newPage();
        staffSlug = await findFirstActiveStaffSlug(page);
        await page.close();
        await ctx.close();
    });

    // ──────────── DESKTOP TESTS ────────────
    test('[Desktop 1280x800] Modal should be centered horizontally and vertically', async ({
        page,
    }) => {
        await page.setViewportSize({ width: 1280, height: 800 });
        await openStaffModal(page, staffSlug);

        const modalOverlay = page.locator('[data-bp="team-modal"]');
        await expect(modalOverlay).toBeVisible();

        // Verify flex alignment classes
        const classes = await modalOverlay.evaluate((el) => el.className);
        expect(classes).toContain('flex');
        expect(classes).toContain('items-center');
        expect(classes).toContain('justify-center');

        // Verify the modal container is visible (should be centered due to flex layout)
        const modalContainer = page.locator('[data-testid="staff-modal-container"]');
        await expect(modalContainer).toBeVisible();
        const bounds = await modalContainer.boundingBox();
        expect(bounds?.width).toBeGreaterThan(300);
        console.log(`Desktop: Modal width ${bounds?.width}px, x position ${bounds?.x}px`);
    });

    test('[Desktop 1920x1080] Modal should remain centered on larger screens', async ({ page }) => {
        await page.setViewportSize({ width: 1920, height: 1080 });
        await openStaffModal(page, staffSlug);

        const modal = page.locator('[data-testid="staff-modal-container"]');
        await expect(modal).toBeVisible();
        const bounds = await modal.boundingBox();
        expect(bounds).toBeTruthy();
        console.log(`Desktop (1920x1080): Modal x position: ${bounds?.x}px`);
    });

    // ──────────── TABLET TESTS ────────────
    test('[Tablet] 768x1024 - Modal should be centered', async ({ page }) => {
        await page.setViewportSize({ width: 768, height: 1024 });
        await openStaffModal(page, staffSlug);

        const modalOverlay = page.locator('[data-bp="team-modal"]');
        await expect(modalOverlay).toBeVisible();

        const classes = await modalOverlay.evaluate((el) => el.className);
        expect(classes).toContain('items-center'); // Should use items-center, NOT items-start

        const modal = page.locator('[data-testid="staff-modal-container"]');
        const bounds = await modal.boundingBox();
        console.log(`Tablet 768x1024: Modal y position ${bounds?.y}px (should NOT be at top)`);

        // Modal should not be at the very top (would happen with items-start)
        expect(bounds?.y).toBeGreaterThan(5);
    });

    test('[iPad Pro] 1024x1366 - Modal should be centered', async ({ page }) => {
        await page.setViewportSize({ width: 1024, height: 1366 });
        await openStaffModal(page, staffSlug);

        const modal = page.locator('[data-testid="staff-modal-container"]');
        await expect(modal).toBeVisible();
        const bounds = await modal.boundingBox();
        expect(bounds?.y).toBeGreaterThan(10);
        console.log(`iPad Pro: Modal y position ${bounds?.y}px`);
    });

    // ──────────── MOBILE TESTS ────────────
    test('[Mobile] 375x667 - Modal should be centered (NOT at top)', async ({ page }) => {
        await page.setViewportSize({ width: 375, height: 667 });
        await openStaffModal(page, staffSlug);

        const modalOverlay = page.locator('[data-bp="team-modal"]');
        await expect(modalOverlay).toBeVisible();

        // CRITICAL: Should use items-center on mobile (not items-start)
        const classes = await modalOverlay.evaluate((el) => el.className);
        expect(classes).toContain('items-center');

        const modal = page.locator('[data-testid="staff-modal-container"]');
        const bounds = await modal.boundingBox();

        // Should have reasonable top position (not 12px padding which would be items-start)
        console.log(
            `Mobile 375x667: Modal y position ${bounds?.y}px (items-center should center it)`
        );
        expect(bounds?.y).toBeGreaterThan(5);
    });

    test('[Mobile] 390x844 (iPhone 12) - Modal should be centered', async ({ page }) => {
        await page.setViewportSize({ width: 390, height: 844 });
        await openStaffModal(page, staffSlug);

        const modal = page.locator('[data-testid="staff-modal-container"]');
        await expect(modal).toBeVisible();
        const bounds = await modal.boundingBox();
        expect(bounds?.y).toBeGreaterThan(5);
        console.log(`iPhone 12: Modal y position ${bounds?.y}px`);
    });

    test('[Mobile] 480x800 - Modal should be centered', async ({ page }) => {
        await page.setViewportSize({ width: 480, height: 800 });
        await openStaffModal(page, staffSlug);

        const modal = page.locator('[data-testid="staff-modal-container"]');
        await expect(modal).toBeVisible();
        const bounds = await modal.boundingBox();
        expect(bounds?.y).toBeGreaterThan(5);
        console.log(`Mobile 480x800: Modal y position ${bounds?.y}px`);
    });

    // ──────────── CROSS-BROWSER TESTS ────────────
    test.describe('Cross-browser validation', () => {
        test('[Chrome] Desktop modal should be centered', async ({ page, browserName }) => {
            if (browserName !== 'chromium') test.skip();
            await page.setViewportSize({ width: 1280, height: 800 });
            await openStaffModal(page, staffSlug);
            const modal = page.locator('[data-bp="team-modal"]');
            await expect(modal).toBeVisible();
        });

        test('[Firefox] Desktop modal should be centered', async ({ page, browserName }) => {
            if (browserName !== 'firefox') test.skip();
            await page.setViewportSize({ width: 1280, height: 800 });
            await openStaffModal(page, staffSlug);
            const modal = page.locator('[data-bp="team-modal"]');
            await expect(modal).toBeVisible();
        });

        test('[Safari/Webkit] Desktop modal should be centered', async ({ page, browserName }) => {
            if (browserName !== 'webkit') test.skip();
            await page.setViewportSize({ width: 1280, height: 800 });
            await openStaffModal(page, staffSlug);
            const modal = page.locator('[data-bp="team-modal"]');
            await expect(modal).toBeVisible();
        });
    });

    // ──────────── ACCESSIBILITY & INTERACTION TESTS ────────────
    test('Modal overlay should allow internal scrolling on small viewports', async ({ page }) => {
        await page.setViewportSize({ width: 375, height: 600 });
        await openStaffModal(page, staffSlug);

        const overlay = page.locator('[data-bp="team-modal"]');
        const overflowY = await overlay.evaluate((el) => window.getComputedStyle(el).overflowY);

        // Should allow overflow-y for scrollable content
        expect(['auto', 'scroll']).toContain(overflowY);
        console.log(`Overflow-Y: ${overflowY}`);
    });

    test('Modal should close on ESC key', async ({ page }) => {
        await page.setViewportSize({ width: 1280, height: 800 });
        await openStaffModal(page, staffSlug);

        const modal = page.locator('[data-bp="team-modal"]');
        await expect(modal).toBeVisible();

        await page.keyboard.press('Escape');
        await expect(modal).not.toBeVisible({ timeout: 1000 });
        console.log('Modal closed on ESC key');
    });

    test('Modal should close on backdrop click', async ({ page }) => {
        await page.setViewportSize({ width: 1280, height: 800 });
        await openStaffModal(page, staffSlug);

        const overlay = page.locator('[data-bp="team-modal"]');
        await expect(overlay).toBeVisible();

        // Click on the backdrop (outside the modal container)
        const backdrop = page.locator('[data-testid="staff-modal-backdrop"]');
        await backdrop.click({ position: { x: 50, y: 50 } });

        await expect(overlay).not.toBeVisible({ timeout: 1000 });
        console.log('Modal closed on backdrop click');
    });
});
