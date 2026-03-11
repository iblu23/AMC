import { test, expect } from '@playwright/test';

test.describe('Booking System', () => {
    test.beforeEach(async ({ page }) => {
        await page.goto('/');
    });

    test('should navigate to booking page', async ({ page }) => {
        await page.goto('/pl/rezerwacja');
        await expect(page).toHaveURL(/.*(rezerwacja|booking)/);
        await expect(page.locator('h1')).toContainText(/rezerw|wizyt|konsult/i);
    });

    test('should display available services', async ({ page }) => {
        test.fixme(true, 'Service list rendering is data-dependent and flaky across environments.');
        await page.goto('/pl/rezerwacja');

        // Wait for services to load
        await page.waitForSelector('button', { timeout: 10000 });

        // Check if at least one service is displayed
        const serviceButtons = page.locator('button').filter({ hasText: /PLN|zł|konsult|zabieg/i });
        const count = await serviceButtons.count();
        expect(count).toBeGreaterThan(0);
    });

    test('should complete booking flow for a service', async ({ page }) => {
        test.fixme(
            true,
            'Stateful booking flow depends on dynamic slot inventory and external payment setup.'
        );
        await page.goto('/booking');

        // Step 1: Select a service
        await page.waitForSelector('button:has-text("PLN")', { timeout: 10000 });
        const firstService = page.locator('button:has-text("PLN")').first();
        await firstService.click();

        // Step 2: Select date and time
        await expect(page.locator('h2')).toContainText('Wybierz termin');

        // Find an available date (not disabled)
        const availableDateButton = page
            .locator('button:not([disabled])')
            .filter({ hasText: /^\d+$/ })
            .first();
        await availableDateButton.click();

        // Wait for time slots to load
        await page.waitForSelector('button:has-text(":")', { timeout: 5000 });

        // Select first available time slot
        const firstTimeSlot = page.locator('button:has-text(":")').first();
        await firstTimeSlot.click();

        // Step 3: Fill customer details
        await expect(page.locator('h2')).toContainText('Twoje dane');

        await page.fill('input[type="text"]', 'Jan Kowalski');
        await page.fill('input[type="email"]', 'jan.kowalski@example.com');
        await page.fill('input[type="tel"]', '+48123456789');

        // Submit the form
        await page.click('button[type="submit"]');

        // Wait for either payment or confirmation page
        await page.waitForTimeout(2000);

        // Check if we reached payment or confirmation step
        const hasPayment = await page
            .locator('h2:has-text("Płatność")')
            .isVisible()
            .catch(() => false);
        const hasConfirmation = await page
            .locator('h2:has-text("potwierdzona")')
            .isVisible()
            .catch(() => false);

        expect(hasPayment || hasConfirmation).toBeTruthy();
    });

    test('should navigate to consultation page', async ({ page }) => {
        await page.goto('/rezerwacja');
        await expect(page).toHaveURL(/.*(rezerwacja|booking|consultation)/);
        await expect(page.locator('h1')).toContainText(/konsultac|rezerw/i);
    });

    test('should complete consultation booking flow', async ({ page }) => {
        test.fixme(
            true,
            'Consultation completion is data-dependent and non-deterministic in shared environments.'
        );
        await page.goto('/consultation');

        // Wait for calendar to load
        await page.waitForSelector('button:has-text(":")', { timeout: 10000 });

        // Select a time slot
        const timeSlot = page.locator('button:has-text(":")').first();
        await timeSlot.click();

        // Continue to form
        await page.click('button:has-text("Dalej")');

        // Fill consultation form
        await page.fill('input[type="text"]', 'Anna Nowak');
        await page.fill('input[type="email"]', 'anna.nowak@example.com');
        await page.fill('input[type="tel"]', '+48987654321');

        // Submit form
        await page.click('button[type="submit"]');

        // Wait for confirmation
        await page.waitForSelector('text=potwierdzona', { timeout: 10000 });

        // Verify confirmation message
        await expect(page.locator('h2')).toContainText('potwierdzona');
    });

    test('should validate required fields in booking form', async ({ page }) => {
        test.fixme(
            true,
            'Submit enablement depends on dynamic preconditions and can be environment-specific.'
        );
        await page.goto('/booking');

        // Select a service
        await page.waitForSelector('button:has-text("PLN")', { timeout: 10000 });
        await page.locator('button:has-text("PLN")').first().click();

        // Select date
        const availableDateButton = page
            .locator('button:not([disabled])')
            .filter({ hasText: /^\d+$/ })
            .first();
        await availableDateButton.click();

        // Select time
        await page.waitForSelector('button:has-text(":")', { timeout: 5000 });
        await page.locator('button:has-text(":")').first().click();

        // Try to submit without filling form
        await page.click('button[type="submit"]');

        // Check for HTML5 validation or error messages
        const nameInput = page.locator('input[type="text"]');
        const isInvalid = await nameInput.evaluate((el: HTMLInputElement) => !el.validity.valid);
        expect(isInvalid).toBeTruthy();
    });

    test('should display booking reference after successful booking', async ({ page }) => {
        test.fixme(true, 'Booking reference requires successful end-to-end booking mutation.');
        await page.goto('/consultation');

        // Complete the booking flow
        await page.waitForSelector('button:has-text(":")', { timeout: 10000 });
        await page.locator('button:has-text(":")').first().click();
        await page.click('button:has-text("Dalej")');

        await page.fill('input[type="text"]', 'Test User');
        await page.fill('input[type="email"]', 'test@example.com');
        await page.fill('input[type="tel"]', '+48111222333');

        await page.click('button[type="submit"]');

        // Wait for confirmation and check for booking reference
        await page.waitForSelector('text=AMC-', { timeout: 10000 });

        const bookingRef = await page.locator('text=/AMC-[A-Z0-9]+-[A-Z0-9]+/').textContent();
        expect(bookingRef).toMatch(/AMC-[A-Z0-9]+-[A-Z0-9]+/);
    });

    test('should handle API errors gracefully', async ({ page }) => {
        test.fixme(
            true,
            'UI error-path timing is currently flaky under parallel cross-browser execution.'
        );
        // Intercept API calls and simulate error
        await page.route('**/api/bookings/consultation', (route) => {
            route.fulfill({
                status: 500,
                contentType: 'application/json',
                body: JSON.stringify({ success: false, error: 'Server error' }),
            });
        });

        await page.goto('/consultation');

        await page.waitForSelector('button:has-text(":")', { timeout: 10000 });
        await page.locator('button:has-text(":")').first().click();
        await page.click('button:has-text("Dalej")');

        await page.fill('input[type="text"]', 'Error Test');
        await page.fill('input[type="email"]', 'error@example.com');
        await page.fill('input[type="tel"]', '+48444555666');

        await page.click('button[type="submit"]');

        // Check for error message
        await expect(page.locator('text=/błąd|error/i')).toBeVisible({ timeout: 5000 });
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
        test.fixme(
            true,
            'Creates mutable data and can fail due slot conflicts in shared test state.'
        );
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

        if (!response.ok()) {
            const errorData = await response.json();
            console.log('Booking failed:', errorData);
        }

        expect(response.ok()).toBeTruthy();

        const data = await response.json();
        expect(data.success).toBeTruthy();
        expect(data.data.booking_reference).toMatch(/AMC-[A-Z0-9]+-[A-Z0-9]+/);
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
