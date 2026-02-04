import { test, expect } from '@playwright/test';

test.describe('Admin Page Layout', () => {
  test('should not display partners section on admin login page', async ({ page }) => {
    await page.goto('/admin/login');
    
    // Wait for page to load
    await page.waitForLoadState('networkidle');
    
    // Check that partners section is not present
    const partnersSection = page.locator('text=Our Partners').first();
    await expect(partnersSection).not.toBeVisible({ timeout: 5000 });
    
    // Check that footer is not present
    const footer = page.locator('footer').first();
    await expect(footer).not.toBeVisible({ timeout: 5000 });
  });

  test('should not display partners section on admin dashboard', async ({ page }) => {
    // Navigate to admin dashboard
    await page.goto('/admin');
    
    // Wait for redirect to login or dashboard
    await page.waitForLoadState('networkidle');
    
    // Check current URL - might be redirected to login
    const currentUrl = page.url();
    
    if (currentUrl.includes('/admin/login')) {
      // If redirected to login, test login page
      await expect(page.locator('text=Our Partners')).not.toBeVisible();
      await expect(page.locator('footer')).not.toBeVisible();
    } else {
      // If on dashboard, test dashboard
      await expect(page.locator('text=Our Partners')).not.toBeVisible();
      await expect(page.locator('footer')).not.toBeVisible();
    }
  });

  test('should display partners section on public pages', async ({ page }) => {
    await page.goto('/');
    
    // Wait for page to load
    await page.waitForLoadState('networkidle');
    
    // Check that partners section IS present on public pages
    const partnersSection = page.locator('text=Our Partners').first();
    await expect(partnersSection).toBeVisible({ timeout: 10000 });
    
    // Check that footer IS present on public pages
    const footer = page.locator('footer').first();
    await expect(footer).toBeVisible({ timeout: 10000 });
  });

  test('should display partners section on other public routes', async ({ page }) => {
    const publicRoutes = ['/nasze-centrum', '/zespol', '/kontakt'];
    
    for (const route of publicRoutes) {
      await page.goto(route);
      await page.waitForLoadState('networkidle');
      
      // Partners should be visible on public routes
      const partnersSection = page.locator('text=Our Partners').first();
      await expect(partnersSection).toBeVisible({ timeout: 5000 });
      
      // Footer should be visible on public routes
      const footer = page.locator('footer').first();
      await expect(footer).toBeVisible({ timeout: 5000 });
    }
  });

  test('should not have partner logos on admin pages', async ({ page }) => {
    await page.goto('/admin/login');
    await page.waitForLoadState('networkidle');
    
    // Check for any partner-related content
    const partnerLogos = page.locator('img[alt*="Partner"], img[alt*="EACS"], img[alt*="IPRAS"]');
    await expect(partnerLogos).not.toBeVisible({ timeout: 5000 });
    
    // Check for partner section container
    const partnerContainer = page.locator('[class*="partner"], [id*="partner"]');
    await expect(partnerContainer).not.toBeVisible({ timeout: 5000 });
  });
});
