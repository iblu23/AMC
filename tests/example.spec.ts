import { test, expect } from '@playwright/test';

test('homepage has correct title', async ({ page }) => {
  await page.goto('/');
  
  // Expect a title "to contain" a substring.
  await expect(page).toHaveTitle(/Art Medical Center/);
});

test('navigation works', async ({ page }) => {
  await page.goto('/');
  
  // Click the "About" link (adjust selector based on your actual navigation)
  const aboutLink = page.locator('a[href*="/about"]');
  if (await aboutLink.isVisible()) {
    await aboutLink.click();
    await expect(page).toHaveURL(/.*\/about/);
  }
});
