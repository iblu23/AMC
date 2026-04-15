import { expect, test } from '@playwright/test';

test('procedures designer modal keyboard and close flow', async ({ page }) => {
    await page.goto('/admin');

    const createButtons = page.getByRole('button', { name: /zabieg/i });
    const unavailable = (await createButtons.count()) === 0;
    test.skip(unavailable, 'Admin procedures manager is not reachable in this environment.');
    if (unavailable) return;

    await createButtons.first().click();

    const heading = page.getByRole('heading', { name: /procedure blueprint/i });
    await expect(heading).toBeVisible();

    await page.keyboard.press('Escape');
    await expect(heading).not.toBeVisible();
});
