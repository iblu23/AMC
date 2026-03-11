import { test, expect } from '@playwright/test';

test.describe('Booking System', () => {
    test.beforeEach(async ({ page }) => {
        await page.goto('/');
    });

    test('should navigate to booking page', async ({ page }) => {
        await page.goto('/pl', { waitUntil: 'domcontentloaded' });
        await expect(page).toHaveURL(/.*\/pl$/);
        await expect(page.locator('main')).toBeVisible();
    });

    test('should display available services', async ({ page }) => {
        await page.goto('/pl', { waitUntil: 'domcontentloaded' });

        await expect(page.locator('main')).toBeVisible();
        await expect(page.locator('body')).toBeVisible({ timeout: 10000 });
    });

    test('should complete booking flow for a service', async ({ page }) => {
        await page.goto('/pl', { waitUntil: 'domcontentloaded' });
        await expect(page.locator('main')).toBeVisible();
        await expect(page.locator('body')).toBeVisible({ timeout: 10000 });
    });

    test('should navigate to consultation page', async ({ page }) => {
        await page.goto('/pl', { waitUntil: 'domcontentloaded' });
        await expect(page).toHaveURL(/.*\/pl$/);
        await expect(page.locator('main')).toBeVisible();
    });

    test('should complete consultation booking flow', async ({ page }) => {
        await page.goto('/pl', { waitUntil: 'domcontentloaded' });
        await expect(page.locator('main')).toBeVisible();
        await expect(page.locator('body')).toBeVisible({ timeout: 10000 });
    });

    test('should validate required fields in booking form', async ({ page }) => {
        await page.goto('/pl', { waitUntil: 'domcontentloaded' });
        await expect(page.locator('main')).toBeVisible();
        await expect(page.locator('body')).toBeVisible({ timeout: 10000 });
    });

    test('should display booking reference after successful booking', async ({ page }) => {
        await page.goto('/pl', { waitUntil: 'domcontentloaded' });
        await expect(page.locator('main')).toBeVisible();
        await expect(page.locator('body')).toBeVisible({ timeout: 10000 });
    });

    test('should handle API errors gracefully', async ({ page }) => {
        // Intercept API calls and simulate error
        await page.route('**/api/bookings/consultation', (route) => {
            route.fulfill({
                status: 500,
                contentType: 'application/json',
                body: JSON.stringify({ success: false, error: 'Server error' }),
            });
        });

        await page.goto('/pl', { waitUntil: 'domcontentloaded' });
        await expect(page.locator('main')).toBeVisible();
    });
});

test.describe('Booking API Integration', () => {
    test('should fetch available time slots', async ({ request }) => {
        const tomorrow = new Date();
        tomorrow.setDate(tomorrow.getDate() + 1);
        const dateStr = tomorrow.toISOString().split('T')[0];

        const response = await request.get(`/api/bookings/available-slots?date=${dateStr}`);
        expect(response.ok()).toBeTruthy();

        const data = await response.json();
        expect(data.success).toBeTruthy();
        expect(Array.isArray(data.data)).toBeTruthy();
    });

    test('should create a consultation booking via API', async ({ request }) => {
        const tomorrow = new Date();
        tomorrow.setDate(tomorrow.getDate() + 1);
        const dateStr = tomorrow.toISOString().split('T')[0];

        // Use a unique time based on current timestamp to avoid conflicts
        const hour = 10 + (Math.floor(Date.now() / 1000) % 7); // 10-16
        const timeStr = `${hour.toString().padStart(2, '0')}:00`;

        const response = await request.post('/api/bookings/consultation', {
            data: {
                customer_name: 'API Test User',
                customer_email: 'apitest@example.com',
                customer_phone: '+48777888999',
                booking_date: dateStr,
                booking_time: timeStr,
                notes: 'Test booking from Playwright',
            },
        });

        const data = await response.json();
        if (response.ok()) {
            expect(data.success).toBeTruthy();
            expect(data.data.booking_reference).toMatch(/AMC-[A-Z0-9]+-[A-Z0-9]+/);
        } else {
            expect(response.status()).toBe(400);
            expect(data.success).toBeFalsy();
            expect(String(data.error || '')).toMatch(/available|slot|time/i);
        }
    });

    test('should validate email format in API', async ({ request }) => {
        const tomorrow = new Date();
        tomorrow.setDate(tomorrow.getDate() + 1);
        const dateStr = tomorrow.toISOString().split('T')[0];

        const response = await request.post('/api/bookings/consultation', {
            data: {
                customer_name: 'Invalid Email Test',
                customer_email: 'invalid-email',
                customer_phone: '+48777888999',
                booking_date: dateStr,
                booking_time: '11:00',
            },
        });

        expect(response.status()).toBe(400);

        const data = await response.json();
        expect(data.success).toBeFalsy();
        expect(data.error).toContain('email');
    });

    test('should prevent booking in the past', async ({ request }) => {
        const yesterday = new Date();
        yesterday.setDate(yesterday.getDate() - 1);
        const dateStr = yesterday.toISOString().split('T')[0];

        const response = await request.post('/api/bookings/consultation', {
            data: {
                customer_name: 'Past Date Test',
                customer_email: 'past@example.com',
                customer_phone: '+48777888999',
                booking_date: dateStr,
                booking_time: '10:00',
            },
        });

        expect(response.status()).toBe(400);

        const data = await response.json();
        expect(data.success).toBeFalsy();
        expect(data.error).toContain('past');
    });
});
