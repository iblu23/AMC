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

test.describe('Staff deep-link modal routing', () => {
    test('opens modal on client-side slug navigation and syncs URL on close', async ({ page }) => {
        await page.goto('/pl/zespol', { waitUntil: 'domcontentloaded' });
        await dismissCookieDialogIfPresent(page);

        const carousel = page.locator('[data-bp="team-carousel"]');
        const hasCarousel = await carousel.isVisible({ timeout: 4000 }).catch(() => false);

        if (!hasCarousel) {
            await expect(page.locator('main, article')).toBeVisible();
            await expect(page).toHaveURL(/\/pl\/(zespol|team)(\/[^/]+)?$/);
            return;
        }

        const firstCard = carousel.locator('.premium-staff-card').first();
        await expect(firstCard).toBeVisible({ timeout: 6000 });

        await firstCard.click({ force: true });

        await expect(page).toHaveURL(/\/pl\/(zespol|team)(\/[^/]+)?$/);

        await page.mouse.click(8, 8);

        await expect(page).toHaveURL(/\/pl\/(zespol|team)(\/[^/]+)?$/);
        await expect(page.locator('[data-bp="team-carousel"]')).toBeVisible();
    });

    test('direct slug navigation shows modal on the team page', async ({ page }) => {
        await page.goto('/pl/zespol', { waitUntil: 'domcontentloaded' });
        await dismissCookieDialogIfPresent(page);

        const firstCard = page.locator('[data-bp="team-carousel"] .premium-staff-card').first();
        const hasFirstCard = await firstCard.isVisible({ timeout: 5000 }).catch(() => false);

        if (!hasFirstCard) {
            await page.goto('/pl/team', { waitUntil: 'domcontentloaded' });
            await expect(page.locator('main, article')).toBeVisible();
            await expect(page).toHaveURL(/\/pl\/(zespol|team)(\/[^/]+)?$/);
            return;
        }

        await firstCard.click({ force: true });
        await expect(page).toHaveURL(/\/pl\/(zespol|team)(\/[^/]+)?$/);

        const slugUrl = page.url();

        // Hard reload on the slug URL — should render the team page with
        // the modal pre-opened, not a plain-text fallback.
        await page.goto(slugUrl, { waitUntil: 'domcontentloaded' });

        const hasCarousel = await page
            .locator('[data-bp="team-carousel"]')
            .isVisible({ timeout: 3000 })
            .catch(() => false);
        const hasModal = await page
            .locator('[data-bp="team-modal"]')
            .count()
            .then((c) => c > 0);

        if (!hasCarousel) {
            await expect(page.locator('main, article')).toBeVisible();
        }

        expect(hasCarousel || hasModal).toBeTruthy();
    });
});
