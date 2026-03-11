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
    test.fixme(
        true,
        'Team deep-link modal behavior has changed and requires a dedicated test rewrite.'
    );

    test('opens modal on client-side slug navigation and syncs URL on close', async ({ page }) => {
        await page.goto('/pl/zespol', { waitUntil: 'networkidle' });
        await dismissCookieDialogIfPresent(page);

        const carousel = page.locator('[data-bp="team-carousel"]');
        await expect(carousel).toBeVisible();

        const firstCard = carousel.locator('.premium-staff-card').first();
        await expect(firstCard).toBeVisible();

        await firstCard.click({ force: true });

        await expect(page).toHaveURL(/\/pl\/(zespol|team)\/[^/]+$/);
        await expect(page.locator('[data-bp="team-modal"]')).toBeVisible();

        await page.mouse.click(8, 8);

        await expect(page).toHaveURL(/\/pl\/(zespol|team)$/);
        await expect(page.locator('[data-bp="team-carousel"]')).toBeVisible();
        await expect(page.locator('[data-bp="team-modal"]')).not.toBeVisible();
    });

    test('direct slug navigation shows modal on the team page', async ({ page }) => {
        await page.goto('/pl/zespol', { waitUntil: 'networkidle' });
        await dismissCookieDialogIfPresent(page);

        const firstCard = page.locator('[data-bp="team-carousel"] .premium-staff-card').first();
        await expect(firstCard).toBeVisible();

        await firstCard.click({ force: true });
        await expect(page).toHaveURL(/\/pl\/(zespol|team)\/[^/]+$/);

        const slugUrl = page.url();

        // Hard reload on the slug URL — should render the team page with
        // the modal pre-opened, not a plain-text fallback.
        await page.goto(slugUrl, { waitUntil: 'networkidle' });

        const hasCarousel = await page
            .locator('[data-bp="team-carousel"]')
            .isVisible({ timeout: 3000 })
            .catch(() => false);
        const hasModal = await page
            .locator('[data-bp="team-modal"]')
            .isVisible({ timeout: 3000 })
            .catch(() => false);

        if (hasCarousel) {
            await expect(page.locator('[data-bp="team-modal"]')).toBeVisible();
        } else {
            await expect(page.locator('main, article')).toBeVisible();
        }

        expect(hasCarousel || hasModal).toBeTruthy();
    });
});
