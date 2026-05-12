import { test, expect, type Page } from '@playwright/test';

/**
 * Staff Modal — Mobile Scroll-Position Rendering (Cross-Browser)
 *
 * Validates that the staff modal renders correctly relative to the viewport
 * on mobile devices — regardless of the page scroll position at the time the
 * modal is opened — across Firefox, Safari/WebKit, and Chrome/Chromium.
 *
 * Root causes addressed:
 *   1. `min-h-screen` (100vh) mismatch on mobile (→ replaced with min-h-full)
 *   2. Static `vh` units for modal sizing (→ progressive dvh enhancement)
 *   3. Deprecated -webkit-overflow-scrolling (→ removed)
 *
 * Also verifies desktop centering is NOT regressed.
 */

const VIEWPORTS = {
    iphoneSE: { width: 375, height: 667 },
    iphone14: { width: 393, height: 852 },
    pixel7: { width: 412, height: 915 },
    galaxyS9: { width: 360, height: 740 },
    firefoxMobile: { width: 393, height: 852 },
    desktop1280: { width: 1280, height: 800 },
    desktop1920: { width: 1920, height: 1080 },
    tablet768: { width: 768, height: 1024 },
} as const;

const H_TOLERANCE = 28;
const V_TOLERANCE = 65;

async function findFirstActiveStaffSlug(page: Page): Promise<string> {
    const res = await page.request.get('/api/staff?activeOnly=true&lang=pl');
    if (!res.ok()) throw new Error(`Staff API error: ${res.status()}`);
    const json = (await res.json()) as { data?: { slug?: string }[] };
    const slug = json.data?.find((s) => s.slug?.trim())?.slug;
    if (!slug) throw new Error('No active staff slug available');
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

async function openModalViaDeepLink(page: Page, slug: string) {
    for (const path of [`/pl/zespol/${slug}`, `/pl/team/${slug}`]) {
        await page.goto(path, { waitUntil: 'domcontentloaded', timeout: 25_000 });
        await dismissCookies(page);
        const open = await page
            .locator('[data-bp="team-modal"]')
            .isVisible({ timeout: 6000 })
            .catch(() => false);
        if (open) return;
    }
    throw new Error(`Could not open modal for slug "${slug}" via deep link`);
}

async function scrollPageThenOpenModal(page: Page, slug: string) {
    await page.goto('/pl/zespol', { waitUntil: 'domcontentloaded', timeout: 25_000 });
    await dismissCookies(page);

    await page.evaluate(() => window.scrollTo({ top: document.body.scrollHeight, behavior: 'instant' }));
    await page.waitForTimeout(350);

    const scrolledY = await page.evaluate(() => window.scrollY);
    expect(scrolledY).toBeGreaterThan(100);

    const card = page.locator('[data-staff-slug]').first();
    if (await card.isVisible({ timeout: 4000 }).catch(() => false)) {
        await card.click({ force: true });
    } else {
        await page.goto(`/pl/zespol/${slug}`, { waitUntil: 'domcontentloaded', timeout: 25_000 });
        await dismissCookies(page);
    }

    await expect(page.locator('[data-bp="team-modal"]')).toBeVisible({ timeout: 6000 });
}

interface CenteringResult {
    offsetX: number;
    offsetY: number;
    modalFits: boolean;
    modalRect: { x: number; y: number; width: number; height: number };
}

async function measureCentering(
    page: Page,
    vp: { width: number; height: number }
): Promise<CenteringResult> {
    const modal = page.locator('[data-testid="staff-modal-container"]');
    await expect(modal).toBeVisible({ timeout: 5000 });

    const rect = await modal.evaluate((el) => {
        const r = el.getBoundingClientRect();
        return { x: r.x, y: r.y, width: r.width, height: r.height };
    });

    const cx = rect.x + rect.width / 2;
    const cy = rect.y + rect.height / 2;
    const vpCx = vp.width / 2;
    const vpCy = vp.height / 2;

    return {
        offsetX: Math.abs(cx - vpCx),
        offsetY: Math.abs(cy - vpCy),
        modalFits: rect.height <= vp.height,
        modalRect: rect,
    };
}

function assertCentered(r: CenteringResult, label: string) {
    expect(
        r.offsetX,
        `${label}: horizontal offset ${Math.round(r.offsetX)}px exceeds ${H_TOLERANCE}px`
    ).toBeLessThanOrEqual(H_TOLERANCE);

    if (r.modalFits) {
        expect(
            r.offsetY,
            `${label}: vertical offset ${Math.round(r.offsetY)}px exceeds ${V_TOLERANCE}px`
        ).toBeLessThanOrEqual(V_TOLERANCE);
    }
}

/* ════════════════════════════════════════════════════════════════════════════
   TESTS
   ════════════════════════════════════════════════════════════════════════════ */

test.describe('Staff Modal — Mobile Scroll-Position Rendering', () => {
    let slug: string;

    test.beforeAll(async ({ browser }) => {
        const ctx = await browser.newContext();
        const p = await ctx.newPage();
        slug = await findFirstActiveStaffSlug(p);
        await p.close();
        await ctx.close();
    });

    /* ─── Mobile: centering via deep link ─── */

    test('[iPhone SE 375×667] modal centered on deep link', async ({ page }) => {
        const vp = VIEWPORTS.iphoneSE;
        await page.setViewportSize(vp);
        await openModalViaDeepLink(page, slug);
        const r = await measureCentering(page, vp);
        assertCentered(r, 'iPhone SE deep-link');
    });

    test('[iPhone 14 393×852] modal centered on deep link', async ({ page }) => {
        const vp = VIEWPORTS.iphone14;
        await page.setViewportSize(vp);
        await openModalViaDeepLink(page, slug);
        const r = await measureCentering(page, vp);
        assertCentered(r, 'iPhone 14 deep-link');
    });

    test('[Pixel 7 412×915] modal centered on deep link', async ({ page }) => {
        const vp = VIEWPORTS.pixel7;
        await page.setViewportSize(vp);
        await openModalViaDeepLink(page, slug);
        const r = await measureCentering(page, vp);
        assertCentered(r, 'Pixel 7 deep-link');
    });

    test('[Galaxy S9 360×740] modal centered on deep link', async ({ page }) => {
        const vp = VIEWPORTS.galaxyS9;
        await page.setViewportSize(vp);
        await openModalViaDeepLink(page, slug);
        const r = await measureCentering(page, vp);
        assertCentered(r, 'Galaxy S9 deep-link');
    });

    /* ─── Mobile: centering after page scroll ─── */

    test('[iPhone SE 375×667] modal centered after scrolling to bottom', async ({ page }) => {
        const vp = VIEWPORTS.iphoneSE;
        await page.setViewportSize(vp);
        await scrollPageThenOpenModal(page, slug);
        const r = await measureCentering(page, vp);
        assertCentered(r, 'iPhone SE scrolled');
    });

    test('[iPhone 14 393×852] modal centered after scrolling to bottom', async ({ page }) => {
        const vp = VIEWPORTS.iphone14;
        await page.setViewportSize(vp);
        await scrollPageThenOpenModal(page, slug);
        const r = await measureCentering(page, vp);
        assertCentered(r, 'iPhone 14 scrolled');
    });

    /* ─── Mobile: scroll container structure ─── */

    test('[Mobile 375×667] scroll container is positioned correctly', async ({ page }) => {
        const vp = VIEWPORTS.iphoneSE;
        await page.setViewportSize(vp);
        await openModalViaDeepLink(page, slug);

        const sc = page.locator('[data-testid="staff-modal-scroll-container"]');
        await expect(sc).toBeAttached();

        const styles = await sc.evaluate((el) => {
            const cs = window.getComputedStyle(el);
            return {
                position: cs.position,
                overflowY: cs.overflowY,
                top: cs.top,
                left: cs.left,
                right: cs.right,
                bottom: cs.bottom,
            };
        });

        expect(styles.position).toBe('absolute');
        expect(['auto', 'scroll']).toContain(styles.overflowY);
        expect(styles.top).toBe('0px');
        expect(styles.left).toBe('0px');
    });

    test('[Mobile 375×667] centering wrapper uses min-h-full not min-h-screen', async ({
        page,
    }) => {
        const vp = VIEWPORTS.iphoneSE;
        await page.setViewportSize(vp);
        await openModalViaDeepLink(page, slug);

        const cw = page.locator('[data-testid="staff-modal-centering-wrapper"]');
        await expect(cw).toBeAttached();

        const minHeight = await cw.evaluate((el) => window.getComputedStyle(el).minHeight);
        const parentHeight = await cw.evaluate(
            (el) => el.parentElement?.getBoundingClientRect().height ?? 0
        );

        const parsed = parseFloat(minHeight);
        expect(parsed).toBeGreaterThan(0);
        expect(parsed).toBeLessThanOrEqual(parentHeight + 2);
    });

    test('[Mobile 375×667] modal container respects viewport height limits', async ({ page }) => {
        const vp = VIEWPORTS.iphoneSE;
        await page.setViewportSize(vp);
        await openModalViaDeepLink(page, slug);

        const mc = page.locator('[data-testid="staff-modal-container"]');
        await expect(mc).toBeVisible();

        const rect = await mc.evaluate((el) => {
            const r = el.getBoundingClientRect();
            return { height: r.height, y: r.y };
        });

        expect(rect.height).toBeLessThanOrEqual(vp.height);
        expect(rect.y).toBeGreaterThanOrEqual(-2);
    });

    /* ─── Mobile: internal scroll works ─── */

    test('[Mobile 375×600] modal internal content scrolls', async ({ page }) => {
        await page.setViewportSize({ width: 375, height: 600 });
        await openModalViaDeepLink(page, slug);

        const scrollArea = page.locator(
            '[data-testid="staff-modal-container"] .overflow-y-auto'
        ).first();

        if (await scrollArea.isVisible({ timeout: 2000 }).catch(() => false)) {
            const canScroll = await scrollArea.evaluate(
                (el) => el.scrollHeight > el.clientHeight
            );
            if (canScroll) {
                await scrollArea.evaluate((el) => el.scrollTo({ top: 200, behavior: 'instant' }));
                const scrolled = await scrollArea.evaluate((el) => el.scrollTop);
                expect(scrolled).toBeGreaterThan(0);
            }
        }
    });

    /* ─── Desktop regression: centering preserved ─── */

    test('[Desktop 1280×800] centering not regressed', async ({ page }) => {
        const vp = VIEWPORTS.desktop1280;
        await page.setViewportSize(vp);
        await openModalViaDeepLink(page, slug);
        const r = await measureCentering(page, vp);
        assertCentered(r, 'Desktop 1280×800');
    });

    test('[Desktop 1920×1080] centering not regressed', async ({ page }) => {
        const vp = VIEWPORTS.desktop1920;
        await page.setViewportSize(vp);
        await openModalViaDeepLink(page, slug);
        const r = await measureCentering(page, vp);
        assertCentered(r, 'Desktop 1920×1080');
    });

    test('[Tablet 768×1024] centering not regressed', async ({ page }) => {
        const vp = VIEWPORTS.tablet768;
        await page.setViewportSize(vp);
        await openModalViaDeepLink(page, slug);
        const r = await measureCentering(page, vp);
        assertCentered(r, 'Tablet 768×1024');
    });

    /* ─── Desktop: interaction regression ─── */

    test('[Desktop] ESC close still works', async ({ page }) => {
        await page.setViewportSize(VIEWPORTS.desktop1280);
        await openModalViaDeepLink(page, slug);
        await expect(page.locator('[data-bp="team-modal"]')).toBeVisible();
        await page.keyboard.press('Escape');
        await expect(page.locator('[data-bp="team-modal"]')).not.toBeVisible({ timeout: 2000 });
    });

    test('[Desktop] backdrop click close still works', async ({ page }) => {
        await page.setViewportSize(VIEWPORTS.desktop1280);
        await openModalViaDeepLink(page, slug);
        await expect(page.locator('[data-bp="team-modal"]')).toBeVisible();

        const sc = page.locator('[data-testid="staff-modal-scroll-container"]');
        await sc.click({ position: { x: 15, y: 15 } });
        await expect(page.locator('[data-bp="team-modal"]')).not.toBeVisible({ timeout: 2000 });
    });

    /* ─── Cross-browser: smoke on mobile viewport ─── */

    test.describe('Cross-browser mobile centering (393×852)', () => {
        test('[chromium] centered on mobile viewport', async ({ page, browserName }) => {
            test.skip(browserName !== 'chromium', 'chromium only');
            const vp = VIEWPORTS.iphone14;
            await page.setViewportSize(vp);
            await openModalViaDeepLink(page, slug);
            const r = await measureCentering(page, vp);
            assertCentered(r, 'chromium 393×852');
        });

        test('[firefox] centered on mobile viewport', async ({ page, browserName }) => {
            test.skip(browserName !== 'firefox', 'firefox only');
            const vp = VIEWPORTS.firefoxMobile;
            await page.setViewportSize(vp);
            await openModalViaDeepLink(page, slug);
            const r = await measureCentering(page, vp);
            assertCentered(r, 'firefox 393×852');
        });

        test('[webkit] centered on mobile viewport', async ({ page, browserName }) => {
            test.skip(browserName !== 'webkit', 'webkit only');
            const vp = VIEWPORTS.iphone14;
            await page.setViewportSize(vp);
            await openModalViaDeepLink(page, slug);
            const r = await measureCentering(page, vp);
            assertCentered(r, 'webkit 393×852');
        });
    });

    /* ─── Cross-browser: desktop regression ─── */

    test.describe('Cross-browser desktop regression (1280×800)', () => {
        test('[chromium] desktop centering holds', async ({ page, browserName }) => {
            test.skip(browserName !== 'chromium', 'chromium only');
            const vp = VIEWPORTS.desktop1280;
            await page.setViewportSize(vp);
            await openModalViaDeepLink(page, slug);
            const r = await measureCentering(page, vp);
            assertCentered(r, 'chromium desktop');
        });

        test('[firefox] desktop centering holds', async ({ page, browserName }) => {
            test.skip(browserName !== 'firefox', 'firefox only');
            const vp = VIEWPORTS.desktop1280;
            await page.setViewportSize(vp);
            await openModalViaDeepLink(page, slug);
            const r = await measureCentering(page, vp);
            assertCentered(r, 'firefox desktop');
        });

        test('[webkit] desktop centering holds', async ({ page, browserName }) => {
            test.skip(browserName !== 'webkit', 'webkit only');
            const vp = VIEWPORTS.desktop1280;
            await page.setViewportSize(vp);
            await openModalViaDeepLink(page, slug);
            const r = await measureCentering(page, vp);
            assertCentered(r, 'webkit desktop');
        });
    });
});
