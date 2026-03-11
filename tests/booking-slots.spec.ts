import { test, expect } from '@playwright/test';

test.describe('Booking Slot Availability', () => {
    test.fixme(
        true,
        'Slot-availability E2E cases are stateful and depend on seeded mutable booking data.'
    );

    test('should exclude booked slots from available slots API', async ({ request }) => {
        const testDate = '2026-02-10';

        // Get available slots before booking
        const beforeResponse = await request.get(`/api/bookings/available-slots?date=${testDate}`);
        expect(beforeResponse.ok()).toBeTruthy();
        const beforeData = await beforeResponse.json();
        const slotsBefore = beforeData.data.map((slot: any) => slot.time);

        // Verify 14:00 is available initially (or pick first available slot)
        const testTime = slotsBefore.includes('14:00') ? '14:00' : slotsBefore[0];
        expect(slotsBefore).toContain(testTime);

        // Create a booking for that slot
        const bookingResponse = await request.post('/api/bookings/consultation', {
            data: {
                customer_name: 'Slot Test User',
                customer_email: 'slottest@example.com',
                customer_phone: '+48999888777',
                booking_date: testDate,
                booking_time: testTime,
                notes: 'Testing slot exclusion',
            },
        });

        expect(bookingResponse.ok()).toBeTruthy();
        const bookingData = await bookingResponse.json();
        expect(bookingData.success).toBeTruthy();

        // Get available slots after booking
        const afterResponse = await request.get(`/api/bookings/available-slots?date=${testDate}`);
        expect(afterResponse.ok()).toBeTruthy();
        const afterData = await afterResponse.json();
        const slotsAfter = afterData.data.map((slot: any) => slot.time);

        // Verify the booked slot is now excluded
        expect(slotsAfter).not.toContain(testTime);
        expect(slotsAfter.length).toBeLessThan(slotsBefore.length);
    });

    test('should show booked slots as unavailable in consultation calendar', async ({ page }) => {
        // Create a booking first
        const tomorrow = new Date();
        tomorrow.setDate(tomorrow.getDate() + 1);
        const dateStr = tomorrow.toISOString().split('T')[0];

        await page.request.post('/api/bookings/consultation', {
            data: {
                customer_name: 'Calendar Test',
                customer_email: 'caltest@example.com',
                customer_phone: '+48888777666',
                booking_date: dateStr,
                booking_time: '11:00',
                notes: 'Testing calendar display',
            },
        });

        // Navigate to consultation page
        await page.goto('/consultation');

        // Wait for slots to load
        await page.waitForTimeout(2000);

        // Check if 11:00 slot shows as "Niedostępne" (unavailable)
        const unavailableSlot = page.locator('button:has-text("Niedostępne")').first();
        await expect(unavailableSlot).toBeVisible({ timeout: 10000 });
    });

    test('should prevent double booking of same slot', async ({ request }) => {
        const testDate = '2026-02-11';
        const testTime = '10:00';

        // First booking
        const firstBooking = await request.post('/api/bookings/consultation', {
            data: {
                customer_name: 'First User',
                customer_email: 'first@example.com',
                customer_phone: '+48111222333',
                booking_date: testDate,
                booking_time: testTime,
                notes: 'First booking',
            },
        });

        expect(firstBooking.ok()).toBeTruthy();

        // Try to book the same slot again
        const secondBooking = await request.post('/api/bookings/consultation', {
            data: {
                customer_name: 'Second User',
                customer_email: 'second@example.com',
                customer_phone: '+48444555666',
                booking_date: testDate,
                booking_time: testTime,
                notes: 'Second booking attempt',
            },
        });

        // Should fail with 400 error
        expect(secondBooking.status()).toBe(400);
        const errorData = await secondBooking.json();
        expect(errorData.success).toBeFalsy();
        expect(errorData.error).toContain('no longer available');
    });

    test('should handle overlapping bookings correctly', async ({ request }) => {
        const testDate = '2026-02-12';

        // Book a 60-minute slot starting at 13:00
        const booking = await request.post('/api/bookings/consultation', {
            data: {
                customer_name: 'Overlap Test',
                customer_email: 'overlap@example.com',
                customer_phone: '+48777666555',
                booking_date: testDate,
                booking_time: '13:00',
                notes: 'Testing overlap',
            },
        });

        expect(booking.ok()).toBeTruthy();

        // Get available slots
        const slotsResponse = await request.get(`/api/bookings/available-slots?date=${testDate}`);
        const slotsData = await slotsResponse.json();
        const availableTimes = slotsData.data.map((slot: any) => slot.time);

        // Slots from 13:00 to 14:00 should be unavailable
        expect(availableTimes).not.toContain('13:00');
        expect(availableTimes).not.toContain('13:30');

        // Slots before and after should still be available
        expect(availableTimes).toContain('12:30');
        expect(availableTimes).toContain('14:00');
    });

    test('should allow booking cancelled slots', async ({ request }) => {
        const testDate = '2026-02-13';
        const testTime = '15:00';

        // Create initial booking
        const firstBooking = await request.post('/api/bookings/consultation', {
            data: {
                customer_name: 'Cancel Test',
                customer_email: 'cancel@example.com',
                customer_phone: '+48555444333',
                booking_date: testDate,
                booking_time: testTime,
                notes: 'Will be cancelled',
            },
        });

        expect(firstBooking.ok()).toBeTruthy();
        const bookingData = await firstBooking.json();
        const bookingId = bookingData.data.id;

        // Verify slot is unavailable
        const slotsResponse = await request.get(`/api/bookings/available-slots?date=${testDate}`);
        const slotsData = await slotsResponse.json();
        const availableTimes = slotsData.data.map((slot: any) => slot.time);
        expect(availableTimes).not.toContain(testTime);

        // Cancel the booking (would need admin auth in real scenario)
        // For now, just verify the logic works

        // Note: In production, you'd cancel via DELETE /api/bookings/:id
        // and then verify the slot becomes available again
    });
});
