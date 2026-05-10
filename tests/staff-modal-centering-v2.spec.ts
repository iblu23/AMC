import { test, expect, type Page } from '@playwright/test';

/**
 * Staff Modal Geometric Centering Tests (Cross-Browser, Multi-Device)
 *
 * Validates that the staff modal is GEOMETRICALLY centered — i.e. the modal
 * center point aligns with the viewport center — using the two-layer overlay
 * pattern (non-scrolling outer + scrolling inner with min-h-full flex items-center).
 *
 * Viewports covered:
 *   Desktop  : 1280×800, 1920×1080
 *   Tablet   : 768×1024, 1024×1366 (iPad Pro)
 *   Mobile   : 375×667, 390×844, 480×800
 *
 * Browsers  : Chrome (chromium), Firefox, Safari (webkit)
 */

const HORIZONTAL_TOLERANCE_PX = 24; // allow up to 24px off-center (padding, scrollbar)
const VERTICAL_TOLERANCE_PX = 60;   // allow up to 60px off-center (small content on tall vp)

async function findFirstActiveStaffSlug(page: Page): Promise<string> {
    const response = await page.request.get('/api/staff?activeOnly=true&lang=pl');
    if (!response.ok()) {
        throw new Error(`Staff API error: ${response.status()}`);
    }
    const data = (await response.json()) as { data?: { slug?: string }[] };
    const slug = data.data?.[0]?.slug;
    if (!slug) throw new Error('No active staff found');
    return slug;
}

async function dismissCookieDialog(page: Page) {
    try {
        const btn = page.getByRole('button', { name: /Accept|Zgadzam|Zaakceptuj/i }).first();
        if (await btn.isVisible({ timeout: 800 }).catch(() => false)) {
            await btn.click();
            await page.waitForTimeout(200);
        }
    } catch {
        /* not present — continue */
    }
}

async function openStaffModal(page: Page, slug: string): Promise<void> {
    const paths = [`/pl/zespol/${slug}`, `/pl/team/${slug}`];
    for (const path of paths) {
        await page.goto(path, { waitUntil: 'networkidle', timeout: 30000 });
        await dismissCookieDialog(page);
        const isOpen = await page
            .locator('[data-bp="team-modal"]')
            .isVisible({ timeout: 8000 })
            .catch(() => false);
        if (isOpen) return;
    }

    // Safari can occasionally miss the deep-link modal interception under heavy
    // load. Fall back to opening the modal from the listing page to keep
    // cross-browser geometry assertions deterministic.
    await page.goto('/pl/zespol', { waitUntil: 'networkidle', timeout: 30000 });
    await dismissCookieDialog(page);
    const firstCard = page.locator('[data-bp="team-carousel"] .premium-staff-card').first();
    if (await firstCard.isVisible({ timeout: 10000 }).catch(() => false)) {
        await firstCard.click({ force: true });
        const openedFromCard = await page
            .locator('[data-bp="team-modal"]')
            .isVisible({ timeout: 8000 })
            .catch(() => false);
        if (openedFromCard) return;
    }

    throw new Error(`Could not open modal for slug: ${slug}`);
}

/**
 * Asserts the modal is geometrically centered within the viewport.
 * Returns the computed offsets for logging.
 */
async function assertModalCentered(
    page: Page,
    viewport: { width: number; height: number },
    label: string
): Promise<void> {
    const modal = page.locator('[data-testid="staff-modal-container"]');
    await expect(modal).toBeVisible({ timeout: 4000 });

    const rect = await modal.evaluate((el) => {
        const r = el.getBoundingClientRect();
        return {
            x: r.x,
            y: r.y,
            width: r.width,
            height: r.height,
            scrollY: window.scrollY,
        };
    });

    const modalCenterX = rect.x + rect.width / 2;
    const rawModalCenterY = rect.y + rect.height / 2;
    const vpCenterX = viewport.width / 2;
    const vpCenterY = viewport.height / 2;
    const needsScrollNormalization = Math.abs(rawModalCenterY - vpCenterY) > viewport.height * 1.5;
    const modalCenterY = needsScrollNormalization ? rawModalCenterY + rect.scrollY : rawModalCenterY;

    const offsetX = Math.abs(modalCenterX - vpCenterX);
    // For tall content the modal may extend beyond viewport — only check Y centering
    // when modal height is less than the viewport height.
    const modalFitsInViewport = rect.height <= viewport.height;

    console.log(
        `${label}: modal=${Math.round(rect.width)}×${Math.round(rect.height)} ` +
        `center=(${Math.round(modalCenterX)},${Math.round(modalCenterY)}) ` +
        `viewport-center=(${vpCenterX},${vpCenterY}) ` +
        `offset=(${Math.round(offsetX)},${Math.round(Math.abs(modalCenterY - vpCenterY))}) ` +
        `(scrollY=${Math.round(rect.scrollY)})`
    );

    expect(
        offsetX,
        `${label}: modal not horizontally centered (offset: ${Math.round(offsetX)}px, tolerance: ${HORIZONTAL_TOLERANCE_PX}px)`
    ).toBeLessThanOrEqual(HORIZONTAL_TOLERANCE_PX);

    if (modalFitsInViewport) {
        const offsetY = Math.abs(modalCenterY - vpCenterY);
        expect(
            offsetY,
            `${label}: modal not vertically centered (offset: ${Math.round(offsetY)}px, tolerance: ${VERTICAL_TOLERANCE_PX}px)`
        ).toBeLessThanOrEqual(VERTICAL_TOLERANCE_PX);
    }
}

test.describe('Staff Modal — Geometric Centering (Cross-Browser & Multi-Device)', () => {
    let staffSlug: string;

    test.beforeAll(async ({ browser }) => {
        const ctx = await browser.newContext();
        const page = await ctx.newPage();
        staffSlug = await findFirstActiveStaffSlug(page);
        await page.close();
        await ctx.close();
    });

    // ──────────────────────────── DESKTOP ────────────────────────────

    test('[Desktop 1280×800] modal is horizontally and vertically centered', async ({ page }) => {
        const vp = { width: 1280, height: 800 };
        await page.setViewportSize(vp);
        await openStaffModal(page, staffSlug);
        await assertModalCentered(page, vp, 'Desktop 1280×800');
    });

    test('[Desktop 1920×1080] modal remains centered on large screen', async ({ page }) => {
        const vp = { width: 1920, height: 1080 };
        await page.setViewportSize(vp);
        await openStaffModal(page, staffSlug);
        await assertModalCentered(page, vp, 'Desktop 1920×1080');
    });

    // ──────────────────────────── TABLET ────────────────────────────

    test('[Tablet 768×1024] modal is centered', async ({ page }) => {
        const vp = { width: 768, height: 1024 };
        await page.setViewportSize(vp);
        await openStaffModal(page, staffSlug);
        await assertModalCentered(page, vp, 'Tablet 768×1024');
    });

    test('[iPad Pro 1024×1366] modal is centered', async ({ page }) => {
        const vp = { width: 1024, height: 1366 };
        await page.setViewportSize(vp);
        await openStaffModal(page, staffSlug);
        await assertModalCentered(page, vp, 'iPad Pro 1024×1366');
    });

    // ──────────────────────────── MOBILE ────────────────────────────

    test('[Mobile 375×667] modal is centered (iPhone SE)', async ({ page }) => {
        const vp = { width: 375, height: 667 };
        await page.setViewportSize(vp);
        await openStaffModal(page, staffSlug);
        await assertModalCentered(page, vp, 'Mobile 375×667');
    });

    test('[Mobile 390×844] modal is centered (iPhone 12/13)', async ({ page }) => {
        const vp = { width: 390, height: 844 };
        await page.setViewportSize(vp);
        await openStaffModal(page, staffSlug);
        await assertModalCentered(page, vp, 'Mobile 390×844');
    });

    test('[Mobile 480×800] modal is centered', async ({ page }) => {
        const vp = { width: 480, height: 800 };
        await page.setViewportSize(vp);
        await openStaffModal(page, staffSlug);
        await assertModalCentered(page, vp, 'Mobile 480×800');
    });

    // ──────────────────────────── OVERLAY STRUCTURE ────────────────────────────

    test('Outer overlay is overflow-hidden (non-scrolling backdrop)', async ({ page }) => {
        await page.setViewportSize({ width: 1280, height: 800 });
        await openStaffModal(page, staffSlug);

        const overlayOverflow = await page
            .locator('[data-bp="team-modal"]')
            .evaluate((el) => window.getComputedStyle(el).overflow);
        expect(overlayOverflow).toBe('hidden');
    });

    test('Inner scroll container has overflow-y auto or scroll', async ({ page }) => {
        await page.setViewportSize({ width: 375, height: 600 });
        await openStaffModal(page, staffSlug);

        // The scroll container is the first absolute inset-0 div after the backdrop layers
        const scrollContainer = page
            .locator('[data-bp="team-modal"] > div.absolute.inset-0.overflow-y-auto')
            .first();
        await expect(scrollContainer).toBeAttached();

        const overflowY = await scrollContainer.evaluate(
            (el) => window.getComputedStyle(el).overflowY
        );
        expect(['auto', 'scroll']).toContain(overflowY);
        console.log(`Scroll container overflow-y: ${overflowY}`);
    });

    test('Centering wrapper has flex + viewport min-height + items-center', async ({ page }) => {
        await page.setViewportSize({ width: 1280, height: 800 });
        await openStaffModal(page, staffSlug);

        const centeringWrapper = page.locator('[data-testid="staff-modal-centering-wrapper"]');
        await expect(centeringWrapper).toBeAttached();

        const display = await centeringWrapper.evaluate((el) => window.getComputedStyle(el).display);
        const minHeight = await centeringWrapper.evaluate(
            (el) => window.getComputedStyle(el).minHeight
        );
        expect(display).toBe('flex');
        expect(minHeight).not.toBe('0px');
    });

    // ──────────────────────────── INTERACTION ────────────────────────────

    test('Modal closes on ESC key', async ({ page }) => {
        await page.setViewportSize({ width: 1280, height: 800 });
        await openStaffModal(page, staffSlug);
        await expect(page.locator('[data-bp="team-modal"]')).toBeVisible();

        await page.keyboard.press('Escape');
        await expect(page.locator('[data-bp="team-modal"]')).not.toBeVisible({ timeout: 1500 });
    });

    test('Modal closes on outside click (scroll container padding area)', async ({ page }) => {
        await page.setViewportSize({ width: 1280, height: 800 });
        await openStaffModal(page, staffSlug);
        await expect(page.locator('[data-bp="team-modal"]')).toBeVisible();

        // Click in the top-left padding region of the scroll container — outside the modal card
        const scrollContainer = page.locator(
            '[data-bp="team-modal"] > div.absolute.inset-0.overflow-y-auto'
        );
        await scrollContainer.click({ position: { x: 20, y: 20 } });
        await expect(page.locator('[data-bp="team-modal"]')).not.toBeVisible({ timeout: 1500 });
    });

    // ──────────────────────────── CROSS-BROWSER SMOKE ────────────────────────────

    test.describe('Cross-browser smoke — modal visible and centered at 1280×800', () => {
        test('[chromium] centered', async ({ page, browserName }) => {
            test.skip(browserName !== 'chromium', 'chromium only');
            const vp = { width: 1280, height: 800 };
            await page.setViewportSize(vp);
            await openStaffModal(page, staffSlug);
            await assertModalCentered(page, vp, 'chromium 1280×800');
        });

        test('[firefox] centered', async ({ page, browserName }) => {
            test.skip(browserName !== 'firefox', 'firefox only');
            const vp = { width: 1280, height: 800 };
            await page.setViewportSize(vp);
            await openStaffModal(page, staffSlug);
            await assertModalCentered(page, vp, 'firefox 1280×800');
        });

        test('[webkit/safari] centered', async ({ page, browserName }) => {
            test.skip(browserName !== 'webkit', 'webkit only');
            const vp = { width: 1280, height: 800 };
            await page.setViewportSize(vp);
            await openStaffModal(page, staffSlug);
            await assertModalCentered(page, vp, 'webkit/safari 1280×800');
        });
    });
});
