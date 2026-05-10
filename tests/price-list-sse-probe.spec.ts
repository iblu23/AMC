import { test, expect } from '@playwright/test';

test.describe('Price list SSE probe', () => {
    test('probe emits SSE handshake and closes', async ({ request }) => {
        const response = await request.get('/api/procedures/price-list/updates?probe=1', {
            headers: { Accept: 'text/event-stream' },
        });

        expect(response.status()).toBe(200);
        expect(response.headers()['content-type']).toContain('text/event-stream');
        expect(response.headers()['cache-control']).toContain('no-cache');

        const body = await response.text();
        expect(body).toContain('retry: 3000');
        expect(body).toContain('event: connected');
        expect(body).toContain('event: probe-complete');
    });
});
