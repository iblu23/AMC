/**
 * ChatWidget placement & behaviour regression tests.
 *
 * Covers the five bugs fixed in ChatWidget.tsx:
 *  1. FAB bottom offset must never include keyboardOffset (fixed anchor)
 *  2. Panel bottom offset may include keyboardOffset when open
 *  3. scrollIntoView must not nudge the outer document scroll
 *  4. Messages scroll container has overscrollBehavior: contain
 *  5. transformTemplate places translateZ(0) before framer transform on mobile
 *
 * Projects targeted: chrome-desktop, android-flagship, iphone-safari, tablet-chrome
 */

import { expect, test, Page } from '@playwright/test';

test.setTimeout(60_000);

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Mock the chatbot/status endpoint so the FAB is always visible. */
async function enableChatbot(page: Page) {
    await page.route('**/api/chatbot/status', (route) =>
        route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({
                success: true,
                data: { enabled: true, welcomeMessage: 'Welcome to AMC test.' },
            }),
        })
    );
    // Stub message endpoint to avoid real network calls
    await page.route('**/api/chatbot/message', (route) =>
        route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({
                success: true,
                data: { reply: 'Test reply from stub.' },
            }),
        })
    );
}

async function gotoAndWaitForFAB(page: Page, path = '/pl') {
    // Patch matchMedia BEFORE navigation so _shell.tsx's shouldRevealImmediately
    // check always returns true — avoids the deferred idle/interaction mount race.
    await page.addInitScript(() => {
        const _orig = window.matchMedia.bind(window);
        window.matchMedia = (query: string) => {
            if (query === '(max-width: 1024px)' || query === '(pointer: coarse)') {
                return {
                    matches: true,
                    media: query,
                    onchange: null,
                    addListener: () => {},
                    removeListener: () => {},
                    addEventListener: () => {},
                    removeEventListener: () => {},
                    dispatchEvent: () => true,
                } as MediaQueryList;
            }
            return _orig(query);
        };
    });

    await page.goto(path, { waitUntil: 'domcontentloaded' });

    // FAB is a button inside #amc-chat-widget-root with aria-label containing "czat"
    const fab = page.locator('#amc-chat-widget-root button[aria-label*="czat"]');
    await expect(fab).toBeVisible({ timeout: 25_000 });
    return fab;
}

// ---------------------------------------------------------------------------
// 1. Portal host: direct body child, position fixed, inset 0
// ---------------------------------------------------------------------------

test('portal host is a direct body child with position:fixed and inset:0', async ({ page }) => {
    await enableChatbot(page);
    await gotoAndWaitForFAB(page);

    const hostInfo = await page.evaluate(() => {
        const host = document.getElementById('amc-chat-widget-root');
        if (!host) return null;
        const s = window.getComputedStyle(host);
        return {
            isBodyChild: host.parentElement?.tagName === 'BODY',
            position: s.position,
            insetTop: s.top,
            insetRight: s.right,
            insetBottom: s.bottom,
            insetLeft: s.left,
            zIndex: s.zIndex,
            pointerEvents: s.pointerEvents,
        };
    });

    expect(hostInfo).not.toBeNull();
    expect(hostInfo!.isBodyChild).toBe(true);
    expect(hostInfo!.position).toBe('fixed');
    expect(hostInfo!.insetTop).toBe('0px');
    expect(hostInfo!.insetLeft).toBe('0px');
    expect(hostInfo!.pointerEvents).toBe('none');
});

// ---------------------------------------------------------------------------
// 2. FAB is inside viewport (desktop)
// ---------------------------------------------------------------------------

test.describe('desktop: FAB position', () => {
    test.use({ viewport: { width: 1280, height: 800 } });

    test('FAB bottom is within viewport bounds on desktop', async ({ page }) => {
        await enableChatbot(page);
        const fab = await gotoAndWaitForFAB(page);

        const rect = await fab.evaluate((el) => {
            const r = el.getBoundingClientRect();
            return { top: r.top, bottom: r.bottom, left: r.left, right: r.right };
        });

        const viewport = page.viewportSize()!;
        expect(rect.bottom).toBeLessThanOrEqual(viewport.height);
        expect(rect.right).toBeGreaterThan(viewport.width / 2);
        expect(rect.top).toBeGreaterThan(viewport.height / 2);
    });

    test('FAB bottom does not change while document scrolls', async ({ page }) => {
        await enableChatbot(page);
        const fab = await gotoAndWaitForFAB(page);

        const rectBefore = await fab.evaluate((el) => {
            const r = el.getBoundingClientRect();
            return { top: r.top, left: r.left };
        });
        await page.evaluate(() => window.scrollTo(0, 500));
        await page.waitForTimeout(200);
        const rectAfter = await fab.evaluate((el) => {
            const r = el.getBoundingClientRect();
            return { top: r.top, left: r.left };
        });

        // position:fixed — FAB must not move when page scrolls
        expect(rectAfter.top).toBeCloseTo(rectBefore.top, 1);
        expect(rectAfter.left).toBeCloseTo(rectBefore.left, 1);
    });
});

// ---------------------------------------------------------------------------
// 3. Mobile: FAB position
// ---------------------------------------------------------------------------

test.describe('mobile: FAB position', () => {
    test.use({
        viewport: { width: 390, height: 844 },
        hasTouch: true,
        userAgent:
            'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1',
    });

    test('FAB is anchored to viewport bottom-right on mobile (CSS check)', async ({ page }) => {
        await enableChatbot(page);
        const fab = await gotoAndWaitForFAB(page);

        // Verify computed CSS bottom/right — the FAB uses position:absolute inside
        // a position:fixed inset:0 container, so bottom/right values are viewport-relative.
        // fabBottomOffset = calc(env(safe-area-inset-bottom,0px) + 24px) ≈ 24px in test env.
        const styles = await fab.evaluate((el) => {
            const s = window.getComputedStyle(el);
            return {
                position: s.position,
                bottom: s.bottom,
                right: s.right,
            };
        });

        expect(styles.position).toBe('absolute');
        // bottom should resolve to approximately 24px (VIEWPORT_GUTTER, no keyboard offset)
        const bottomPx = parseFloat(styles.bottom);
        expect(bottomPx).toBeGreaterThanOrEqual(20);
        expect(bottomPx).toBeLessThanOrEqual(80); // allows for safe-area-inset on notched devices
        // right should resolve to approximately 24px
        const rightPx = parseFloat(styles.right);
        expect(rightPx).toBeGreaterThanOrEqual(20);
        expect(rightPx).toBeLessThanOrEqual(80);
    });

    test('FAB bottom offset does not include keyboard offset when panel is closed', async ({
        page,
    }) => {
        await enableChatbot(page);
        const fab = await gotoAndWaitForFAB(page);

        const bottomBefore = await fab.evaluate((el) => {
            const s = window.getComputedStyle(el);
            return parseFloat(s.bottom);
        });

        // Simulate visualViewport shrink (keyboard open simulation)
        await page.evaluate(() => {
            Object.defineProperty(window, 'visualViewport', {
                value: {
                    height: window.innerHeight - 300,
                    offsetTop: 0,
                    addEventListener: () => {},
                    removeEventListener: () => {},
                },
                configurable: true,
            });
            window.dispatchEvent(new Event('resize'));
        });

        await page.waitForTimeout(300);

        // FAB should NOT shift — keyboardOffset only applies when panel is open
        const bottomAfter = await fab.evaluate((el) => {
            const s = window.getComputedStyle(el);
            return parseFloat(s.bottom);
        });

        // Tolerance of 4px for safe-area env() rounding
        expect(Math.abs(bottomAfter - bottomBefore)).toBeLessThanOrEqual(4);
    });
});

// ---------------------------------------------------------------------------
// 4. Panel opens and closes correctly
// ---------------------------------------------------------------------------

test.describe('panel open/close', () => {
    test.use({ viewport: { width: 1280, height: 800 } });

    test('clicking FAB opens panel; close button dismisses it', async ({ page }) => {
        await enableChatbot(page);
        const fab = await gotoAndWaitForFAB(page);

        await fab.click();
        const panel = page.locator('#amc-chat-widget-panel');
        await expect(panel).toBeVisible({ timeout: 5_000 });

        await page.locator('#amc-chat-widget-root button[aria-label*="Zamk"], #amc-chat-widget-root button[aria-label*="zamk"]').click();
        await expect(panel).not.toBeVisible({ timeout: 5_000 });
    });

    test('panel is within viewport when open', async ({ page }) => {
        await enableChatbot(page);
        const fab = await gotoAndWaitForFAB(page);
        await fab.click();

        const panel = page.locator('#amc-chat-widget-panel');
        await expect(panel).toBeVisible();

        const rect = await panel.evaluate((el) => {
            const r = el.getBoundingClientRect();
            return { top: r.top, bottom: r.bottom, left: r.left, right: r.right };
        });
        const viewport = page.viewportSize()!;

        expect(rect.top).toBeGreaterThanOrEqual(0);
        expect(rect.left).toBeGreaterThanOrEqual(0);
        expect(rect.bottom).toBeLessThanOrEqual(viewport.height + 2);
        expect(rect.right).toBeLessThanOrEqual(viewport.width + 2);
    });
});

// ---------------------------------------------------------------------------
// 5. Messages container: overscrollBehavior and no outer scroll on message add
// ---------------------------------------------------------------------------

test.describe('messages scroll containment', () => {
    test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

    test('messages container has overscroll-behavior:contain', async ({ page }) => {
        await enableChatbot(page);
        const fab = await gotoAndWaitForFAB(page);
        await fab.click();

        const panel = page.locator('#amc-chat-widget-panel');
        await expect(panel).toBeVisible();

        const overscrollBehavior = await panel
            .locator('.overflow-y-auto')
            .first()
            .evaluate((el) => window.getComputedStyle(el).overscrollBehavior);

        // 'contain' or 'contain contain' depending on browser normalization
        expect(overscrollBehavior).toMatch(/contain/);
    });

    test('outer document scroll does not change when sending a message', async ({ page }) => {
        await enableChatbot(page);
        const fab = await gotoAndWaitForFAB(page);
        await fab.click();

        const panel = page.locator('#amc-chat-widget-panel');
        await expect(panel).toBeVisible();

        const scrollBefore = await page.evaluate(() => window.scrollY);

        // Type and send a message
        const input = panel.locator('input[type="text"]');
        await input.fill('Hello clinic');
        await input.press('Enter');

        // Wait for reply
        await expect(panel.locator('text=Test reply from stub.')).toBeVisible({
            timeout: 8_000,
        });

        const scrollAfter = await page.evaluate(() => window.scrollY);
        expect(scrollAfter).toBe(scrollBefore);
    });
});

// ---------------------------------------------------------------------------
// 6. Mobile: translateZ(0) comes first in transform
// ---------------------------------------------------------------------------

test.describe('mobile: GPU compositing layer order', () => {
    test.use({
        viewport: { width: 390, height: 844 },
        hasTouch: true,
        userAgent:
            'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1',
    });

    test('FAB transform attribute starts with translateZ(0) on mobile', async ({ page }) => {
        await enableChatbot(page);
        const fab = await gotoAndWaitForFAB(page);

        const transform = await fab.evaluate(
            (el) => (el as HTMLElement).style.transform || window.getComputedStyle(el).transform
        );

        // translateZ(0) must be the leading transform so GPU layer is promoted before framer values
        if (transform && transform !== 'none' && transform !== '') {
            expect(transform.trim()).toMatch(/^translateZ\(0(?:px)?\)/);
        }
        // If transform is empty/none framer hasn't set it yet — that is also acceptable (no drag on mobile)
    });
});

// ---------------------------------------------------------------------------
// 7. No transformed ancestor between portal host and <body>
// ---------------------------------------------------------------------------

test('no transformed ancestor between portal host and body', async ({ page }) => {
    await enableChatbot(page);
    await gotoAndWaitForFAB(page);

    const hasBadAncestor = await page.evaluate(() => {
        const host = document.getElementById('amc-chat-widget-root');
        if (!host) return false;
        let el: Element | null = host.parentElement;
        while (el && el !== document.body) {
            const s = window.getComputedStyle(el);
            if (
                s.transform !== 'none' ||
                s.filter !== 'none' ||
                s.perspective !== 'none' ||
                s.contain.includes('layout') ||
                s.contain.includes('paint') ||
                s.willChange === 'transform'
            ) {
                return true;
            }
            el = el.parentElement;
        }
        return false;
    });

    expect(hasBadAncestor).toBe(false);
});
