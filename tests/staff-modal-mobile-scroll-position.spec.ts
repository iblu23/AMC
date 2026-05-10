import { test, expect, type Page } from '@playwright/test';

const SCROLL_TOLERANCE_PX = 12;

async function dismissCookieDialog(page: Page) {
    const button = page.getByRole('button', { name: /accept|zgadzam|zaakceptuj/i }).first();
    if (await button.isVisible({ timeout: 1000 }).catch(() => false)) {
        await button.click();
        await page.waitForTimeout(150);
    }
}

async function openModalFromScrolledListing(page: Page, targetScrollY: number) {
    await page.goto('/pl/zespol', { waitUntil: 'networkidle', timeout: 30000 });
    await dismissCookieDialog(page);
    await page.waitForSelector('[data-bp="team-carousel"]', { timeout: 10000 });

    await page.evaluate((y) => window.scrollTo({ top: y, behavior: 'instant' }), targetScrollY);
    await page.waitForTimeout(250);

    const markerTopBefore = await page.evaluate(() => {
        const existing = document.getElementById('pw-scroll-marker');
        if (existing) existing.remove();

        const marker = document.createElement('div');
        marker.id = 'pw-scroll-marker';
        marker.style.position = 'absolute';
        marker.style.left = '0';
        marker.style.top = `${window.scrollY + 20}px`;
        marker.style.width = '1px';
        marker.style.height = '1px';
        marker.style.pointerEvents = 'none';
        marker.style.opacity = '0';
        document.body.appendChild(marker);

        return marker.getBoundingClientRect().top;
    });

    const opened = await page.evaluate(() => {
        const cards = Array.from(document.querySelectorAll('.premium-staff-card')) as HTMLElement[];
        const visibleCard = cards.find((card) => {
            const rect = card.getBoundingClientRect();
            return rect.bottom > 24 && rect.top < window.innerHeight - 24;
        });
        if (!visibleCard) return false;
        visibleCard.click();
        return true;
    });
    expect(opened, 'should find and click a visible staff card').toBeTruthy();

    await expect(page.locator('[data-bp="team-modal"]')).toBeVisible({ timeout: 5000 });
    await page.waitForTimeout(200);
    const markerTopAfterOpen = await page.evaluate(() => {
        const marker = document.getElementById('pw-scroll-marker');
        if (!marker) return Number.NaN;
        return marker.getBoundingClientRect().top;
    });

    return { markerTopBefore, markerTopAfterOpen };
}

function assertApprox(value: number, expected: number, label: string) {
    const delta = Math.abs(value - expected);
    expect(delta, `${label}: value off by ${Math.round(delta)}px`).toBeLessThanOrEqual(
        SCROLL_TOLERANCE_PX
    );
}

test.describe('Staff Modal - scroll position stability', () => {
    test('Opening modal preserves page scroll position', async ({ page }) => {
        const { markerTopBefore, markerTopAfterOpen } = await openModalFromScrolledListing(page, 900);
        assertApprox(markerTopAfterOpen, markerTopBefore, 'visual viewport position after modal open');
    });

    test('Closing modal restores original page scroll', async ({ page }) => {
        const { markerTopBefore } = await openModalFromScrolledListing(page, 900);
        await page.keyboard.press('Escape');
        await expect(page.locator('[data-bp="team-modal"]')).not.toBeVisible({ timeout: 5000 });
        const markerTopAfterClose = await page.evaluate(() => {
            const marker = document.getElementById('pw-scroll-marker');
            if (!marker) return Number.NaN;
            return marker.getBoundingClientRect().top;
        });
        assertApprox(
            markerTopAfterClose,
            markerTopBefore,
            'visual viewport position restored after close'
        );
    });
});
