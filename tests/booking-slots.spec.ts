import { test, expect } from '@playwright/test';

test.describe('Booking Slot Availability', () => {
    test('returns valid slots payload for a future date', async ({ request }) => {
        const date = new Date();
        date.setDate(date.getDate() + 2);
        const testDate = date.toISOString().split('T')[0];

        const response = await request.get(`/api/bookings/available-slots?date=${testDate}`);
        expect(response.ok()).toBeTruthy();

        const data = await response.json();
        expect(data.success).toBeTruthy();
        expect(Array.isArray(data.data)).toBeTruthy();

        if (Array.isArray(data.data) && data.data.length > 0) {
            const first = data.data[0] as { time?: unknown; available?: unknown };
            expect(typeof first.time).toBe('string');
            expect(typeof first.available).toBe('boolean');
        }
    });

    test('returns validation error for malformed date query', async ({ request }) => {
        const response = await request.get('/api/bookings/available-slots?date=not-a-date');
        expect(response.status()).toBeGreaterThanOrEqual(400);

        const data = await response.json();
        expect(data.success).toBeFalsy();
    });
});
