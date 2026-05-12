import { test, expect, type Page } from '@playwright/test';

/**
 * Staff Modal — Mobile Scroll-Position Rendering (Cross-Browser)
 *
 * On mobile (< 640px): modal opens top-aligned so the profile picture header
 * is immediately visible. The scroll container scrolls internally.
 *
 * On desktop (≥ 640px): modal is vertically centered via `sm:items-center`.
 *
 * Both layouts share `min-h-full` on the centering wrapper (no 100vh mismatch)
 * and progressive `dvh` enhancement for modal height constraints.
 */

const VP = {
    iphoneSE: { width: 375, height: 667 },
    iphone14: { width: 393, height: 852 },
    pixel7: { width: 412, height: 915 },
    galaxyS9: { width: 360, height: 740 },
    desktop: { width: 1280, height: 800 },
    desktopLg: { width: 1920, height: 1080 },
    tablet: { width: 768, height: 1024 },
} as const;

const H_TOL = 28;
const V_TOL = 65;

/* ─── helpers ──────────────────────────────────────────────────────────────── */

async function firstSlug(page: Page): Promise<string> {
    const res = await page.request.get('/api/staff?activeOnly=true&lang=pl');
    if (!res.ok()) throw new Error(`Staff API ${res.status()}`);
    const json = (await res.json()) as { data?: { slug?: string }[] };
    const slug = json.data?.find((s) => s.slug?.trim())?.slug;
    if (!slug) throw new Error('No active staff slug');
    return slug;
}

async function dismissCookies(page: Page) {
    try {
        const btn = page.getByRole('button', { name: /Accept|Zgadzam|Zaakceptuj/i }).first();
        if (await btn.isVisible({ timeout: 1200 }).catch(() => false)) {
            await btn.click();
            await page.waitForTimeout(250);
        }
    } catch {
        /* not present */
    }
}

async function openModal(page: Page, slug: string) {
    for (const path of [`/pl/zespol/${slug}`, `/pl/team/${slug}`]) {
        await page.goto(path, { waitUntil: 'domcontentloaded', timeout: 25_000 });
        await dismissCookies(page);
        if (
            await page
                .locator('[data-bp="team-modal"]')
                .isVisible({ timeout: 6000 })
                .catch(() => false)
        )
            return;
    }
    throw new Error(`Could not open modal for "${slug}"`);
}

async function scrollThenOpenModal(page: Page, slug: string) {
    await page.goto('/pl/zespol', { waitUntil: 'domcontentloaded', timeout: 25_000 });
    await dismissCookies(page);

    await page.evaluate(() =>
        window.scrollTo({ top: document.body.scrollHeight, behavior: 'instant' })
    );
    await page.waitForTimeout(350);
    expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(50);

    const card = page.locator('.premium-staff-card').first();
    if (await card.isVisible({ timeout: 4000 }).catch(() => false)) {
        await card.click({ force: true });
        if (
            await page
                .locator('[data-bp="team-modal"]')
                .isVisible({ timeout: 6000 })
                .catch(() => false)
        )
            return;
    }

    await page.goto(`/pl/zespol/${slug}`, { waitUntil: 'domcontentloaded', timeout: 25_000 });
    await dismissCookies(page);
    await expect(page.locator('[data-bp="team-modal"]')).toBeVisible({ timeout: 6000 });
}

/* ─── measurement ─────────────────────────────────────────────────────────── */

async function getModalRect(page: Page) {
    const modal = page.locator('[data-testid="staff-modal-container"]');
    await expect(modal).toBeVisible({ timeout: 5000 });
    return modal.evaluate((el) => {
        const r = el.getBoundingClientRect();
        return { x: r.x, y: r.y, width: r.width, height: r.height };
    });
}

function assertDesktopCentered(
    rect: { x: number; y: number; width: number; height: number },
    vp: { width: number; height: number },
    label: string
) {
    const offsetX = Math.abs(rect.x + rect.width / 2 - vp.width / 2);
    expect(offsetX, `${label}: H offset ${Math.round(offsetX)}px`).toBeLessThanOrEqual(H_TOL);

    if (rect.height <= vp.height) {
        const offsetY = Math.abs(rect.y + rect.height / 2 - vp.height / 2);
        expect(offsetY, `${label}: V offset ${Math.round(offsetY)}px`).toBeLessThanOrEqual(V_TOL);
    }
}

function assertProfilePicVisible(
    rect: { x: number; y: number; width: number; height: number },
    vp: { width: number; height: number },
    label: string
) {
    expect(rect.y, `${label}: modal top ${rect.y}px should be >= -2`).toBeGreaterThanOrEqual(-2);
    expect(
        rect.y,
        `${label}: modal top ${rect.y}px should be within top 20% of viewport`
    ).toBeLessThan(vp.height * 0.2);
}

/* ═══════════════════════════════════════════════════════════════════════════ */

test.describe('Staff Modal — Profile-Pic-First Mobile Rendering', () => {
    let slug: string;

    test.beforeAll(async ({ browser }) => {
        const ctx = await browser.newContext();
        const p = await ctx.newPage();
        slug = await firstSlug(p);
        await p.close();
        await ctx.close();
    });

    /* ─── MOBILE: profile picture visible at top ─── */

    test('[iPhone SE 375×667] profile pic visible on open', async ({ page }) => {
        await page.setViewportSize(VP.iphoneSE);
        await openModal(page, slug);
        const rect = await getModalRect(page);
        assertProfilePicVisible(rect, VP.iphoneSE, 'iPhone SE');
    });

    test('[iPhone 14 393×852] profile pic visible on open', async ({ page }) => {
        await page.setViewportSize(VP.iphone14);
        await openModal(page, slug);
        const rect = await getModalRect(page);
        assertProfilePicVisible(rect, VP.iphone14, 'iPhone 14');
    });

    test('[Pixel 7 412×915] profile pic visible on open', async ({ page }) => {
        await page.setViewportSize(VP.pixel7);
        await openModal(page, slug);
        const rect = await getModalRect(page);
        assertProfilePicVisible(rect, VP.pixel7, 'Pixel 7');
    });

    test('[Galaxy S9 360×740] profile pic visible on open', async ({ page }) => {
        await page.setViewportSize(VP.galaxyS9);
        await openModal(page, slug);
        const rect = await getModalRect(page);
        assertProfilePicVisible(rect, VP.galaxyS9, 'Galaxy S9');
    });

    /* ─── MOBILE: profile pic visible after page scroll ─── */

    test('[iPhone SE] profile pic visible after scrolling page to bottom', async ({ page }) => {
        await page.setViewportSize(VP.iphoneSE);
        await scrollThenOpenModal(page, slug);
        const rect = await getModalRect(page);
        assertProfilePicVisible(rect, VP.iphoneSE, 'iPhone SE scrolled');
    });

    test('[iPhone 14] profile pic visible after scrolling page to bottom', async ({ page }) => {
        await page.setViewportSize(VP.iphone14);
        await scrollThenOpenModal(page, slug);
        const rect = await getModalRect(page);
        assertProfilePicVisible(rect, VP.iphone14, 'iPhone 14 scrolled');
    });

    /* ─── MOBILE: scroll container resets to top ─── */

    test('[Mobile 375×667] scroll container starts at top', async ({ page }) => {
        await page.setViewportSize(VP.iphoneSE);
        await openModal(page, slug);

        const scrollTop = await page
            .locator('[data-testid="staff-modal-scroll-container"]')
            .evaluate((el) => el.scrollTop);
        expect(scrollTop).toBeLessThanOrEqual(2);
    });

    /* ─── MOBILE: internal scrolling works ─── */

    test('[Mobile 375×600] modal internal content scrolls', async ({ page }) => {
        await page.setViewportSize({ width: 375, height: 600 });
        await openModal(page, slug);

        const scrollArea = page
            .locator('[data-testid="staff-modal-container"] .overflow-y-auto')
            .first();

        if (await scrollArea.isVisible({ timeout: 2000 }).catch(() => false)) {
            const canScroll = await scrollArea.evaluate((el) => el.scrollHeight > el.clientHeight);
            if (canScroll) {
                await scrollArea.evaluate((el) =>
                    el.scrollTo({ top: 200, behavior: 'instant' })
                );
                const scrolled = await scrollArea.evaluate((el) => el.scrollTop);
                expect(scrolled).toBeGreaterThan(0);
            }
        }
    });

    /* ─── MOBILE: structural assertions ─── */

    test('[Mobile] centering wrapper uses items-start on small viewport', async ({ page }) => {
        await page.setViewportSize(VP.iphoneSE);
        await openModal(page, slug);

        const alignItems = await page
            .locator('[data-testid="staff-modal-centering-wrapper"]')
            .evaluate((el) => window.getComputedStyle(el).alignItems);

        expect(alignItems).toBe('flex-start');
    });

    test('[Mobile] max-height uncapped below 640px', async ({ page }) => {
        await page.setViewportSize(VP.iphoneSE);
        await openModal(page, slug);

        const maxH = await page
            .locator('[data-testid="staff-modal-container"]')
            .evaluate((el) => window.getComputedStyle(el).maxHeight);

        expect(maxH).toBe('none');
    });

    /* ─── DESKTOP: centering preserved (regression) ─── */

    test('[Desktop 1280×800] modal centered', async ({ page }) => {
        await page.setViewportSize(VP.desktop);
        await openModal(page, slug);
        const rect = await getModalRect(page);
        assertDesktopCentered(rect, VP.desktop, 'Desktop 1280');
    });

    test('[Desktop 1920×1080] modal centered', async ({ page }) => {
        await page.setViewportSize(VP.desktopLg);
        await openModal(page, slug);
        const rect = await getModalRect(page);
        assertDesktopCentered(rect, VP.desktopLg, 'Desktop 1920');
    });

    test('[Tablet 768×1024] modal centered', async ({ page }) => {
        await page.setViewportSize(VP.tablet);
        await openModal(page, slug);
        const rect = await getModalRect(page);
        assertDesktopCentered(rect, VP.tablet, 'Tablet 768');
    });

    test('[Desktop] centering wrapper uses items-center at sm+', async ({ page }) => {
        await page.setViewportSize(VP.desktop);
        await openModal(page, slug);

        const alignItems = await page
            .locator('[data-testid="staff-modal-centering-wrapper"]')
            .evaluate((el) => window.getComputedStyle(el).alignItems);

        expect(alignItems).toBe('center');
    });

    test('[Desktop] max-height is constrained', async ({ page }) => {
        await page.setViewportSize(VP.desktop);
        await openModal(page, slug);

        const maxH = await page
            .locator('[data-testid="staff-modal-container"]')
            .evaluate((el) => window.getComputedStyle(el).maxHeight);

        expect(maxH).not.toBe('none');
    });

    /* ─── DESKTOP: interaction regression ─── */

    test('[Desktop] ESC close works', async ({ page }) => {
        await page.setViewportSize(VP.desktop);
        await openModal(page, slug);
        await expect(page.locator('[data-bp="team-modal"]')).toBeVisible();
        await page.keyboard.press('Escape');
        await expect(page.locator('[data-bp="team-modal"]')).not.toBeVisible({ timeout: 2000 });
    });

    test('[Desktop] backdrop click close works', async ({ page }) => {
        await page.setViewportSize(VP.desktop);
        await openModal(page, slug);
        await expect(page.locator('[data-bp="team-modal"]')).toBeVisible();

        const sc = page.locator('[data-testid="staff-modal-scroll-container"]');
        await sc.click({ position: { x: 15, y: 15 } });
        await expect(page.locator('[data-bp="team-modal"]')).not.toBeVisible({ timeout: 2000 });
    });

    /* ─── CROSS-BROWSER: mobile smoke ─── */

    test.describe('Cross-browser mobile (393×852)', () => {
        test('[chromium] profile pic visible', async ({ page, browserName }) => {
            test.skip(browserName !== 'chromium', 'chromium only');
            await page.setViewportSize(VP.iphone14);
            await openModal(page, slug);
            const rect = await getModalRect(page);
            assertProfilePicVisible(rect, VP.iphone14, 'chromium mobile');
        });

        test('[firefox] profile pic visible', async ({ page, browserName }) => {
            test.skip(browserName !== 'firefox', 'firefox only');
            await page.setViewportSize(VP.iphone14);
            await openModal(page, slug);
            const rect = await getModalRect(page);
            assertProfilePicVisible(rect, VP.iphone14, 'firefox mobile');
        });

        test('[webkit] profile pic visible', async ({ page, browserName }) => {
            test.skip(browserName !== 'webkit', 'webkit only');
            await page.setViewportSize(VP.iphone14);
            await openModal(page, slug);
            const rect = await getModalRect(page);
            assertProfilePicVisible(rect, VP.iphone14, 'webkit mobile');
        });
    });

    /* ─── CROSS-BROWSER: desktop smoke ─── */

    test.describe('Cross-browser desktop (1280×800)', () => {
        test('[chromium] centered', async ({ page, browserName }) => {
            test.skip(browserName !== 'chromium', 'chromium only');
            await page.setViewportSize(VP.desktop);
            await openModal(page, slug);
            assertDesktopCentered(await getModalRect(page), VP.desktop, 'chromium desktop');
        });

        test('[firefox] centered', async ({ page, browserName }) => {
            test.skip(browserName !== 'firefox', 'firefox only');
            await page.setViewportSize(VP.desktop);
            await openModal(page, slug);
            assertDesktopCentered(await getModalRect(page), VP.desktop, 'firefox desktop');
        });

        test('[webkit] centered', async ({ page, browserName }) => {
            test.skip(browserName !== 'webkit', 'webkit only');
            await page.setViewportSize(VP.desktop);
            await openModal(page, slug);
            assertDesktopCentered(await getModalRect(page), VP.desktop, 'webkit desktop');
        });
    });
});
