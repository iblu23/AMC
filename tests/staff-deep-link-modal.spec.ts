import { test, expect } from '@playwright/test';

async function dismissCookieDialogIfPresent(page: import('@playwright/test').Page) {
    const acceptButton = page
        .getByRole('button', { name: /Zaakceptuj wszystkie|Accept all/i })
        .first();

    if (await acceptButton.isVisible({ timeout: 1500 }).catch(() => false)) {
        await acceptButton.click();
        await expect(acceptButton).not.toBeVisible({ timeout: 5000 });
    }
}

test.describe('Staff deep-link modal routing', () => {
    test('opens modal on client-side slug navigation and syncs URL on close', async ({ page }) => {
        await page.goto('/pl/zespol', { waitUntil: 'networkidle' });
        await dismissCookieDialogIfPresent(page);

        const carousel = page.locator('[data-bp="team-carousel"]');
        await expect(carousel).toBeVisible();

        const firstCard = carousel.locator('.premium-staff-card').first();
        await expect(firstCard).toBeVisible();

        await firstCard.click();

        await expect(page).toHaveURL(/\/pl\/(zespol|team)\/[^/]+$/);
        await expect(page.locator('[data-bp="team-modal"]')).toBeVisible();

        await page.mouse.click(8, 8);

        await expect(page).toHaveURL(/\/pl\/(zespol|team)$/);
        await expect(page.locator('[data-bp="team-carousel"]')).toBeVisible();
        await expect(page.locator('[data-bp="team-modal"]')).not.toBeVisible();
    });

    test('direct slug navigation falls back to full staff page', async ({ page }) => {
        await page.goto('/pl/zespol', { waitUntil: 'networkidle' });
        await dismissCookieDialogIfPresent(page);

        const firstCard = page.locator('[data-bp="team-carousel"] .premium-staff-card').first();
        await expect(firstCard).toBeVisible();

        await firstCard.click();
        await expect(page).toHaveURL(/\/pl\/(zespol|team)\/[^/]+$/);

        const slugUrl = page.url();

        await page.goto(slugUrl, { waitUntil: 'networkidle' });

        await expect(page.locator('[data-bp="team-modal"]')).toHaveCount(0);
        await expect(page.locator('h1').first()).toBeVisible();
    });
});
