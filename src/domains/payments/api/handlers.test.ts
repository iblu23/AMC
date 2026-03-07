import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';

const queryMock = vi.fn();
const checkRateLimitMock = vi.fn();
const getClientIpMock = vi.fn();
const createPaymentIntentMock = vi.fn();
const retrievePaymentIntentMock = vi.fn();

vi.mock('@/db/drizzle', () => ({
    query: queryMock,
}));

vi.mock('@/server/utils/rateLimit', () => ({
    checkRateLimit: checkRateLimitMock,
    getClientIp: getClientIpMock,
}));

vi.mock('@/lib/logger', () => ({
    log: {
        warn: vi.fn(),
        error: vi.fn(),
    },
}));

vi.mock('stripe', () => ({
    default: class MockStripe {
        paymentIntents = {
            create: createPaymentIntentMock,
            retrieve: retrievePaymentIntentMock,
        };
    },
}));

describe('createPaymentIntentHandler', () => {
    beforeEach(() => {
        vi.resetModules();
        vi.clearAllMocks();
        process.env.STRIPE_SECRET_KEY = 'sk_test_123';
        getClientIpMock.mockReturnValue('127.0.0.1');
        checkRateLimitMock.mockReturnValue({
            allowed: true,
            retryAfterSeconds: 60,
            remaining: 14,
        });
    });

    it('returns 429 when rate limited', async () => {
        checkRateLimitMock.mockReturnValue({
            allowed: false,
            retryAfterSeconds: 30,
            remaining: 0,
        });

        const { createPaymentIntentHandler } = await import('./handlers');
        const request = new NextRequest('http://localhost/api/payments/create-intent', {
            method: 'POST',
            body: JSON.stringify({ booking_id: 99 }),
            headers: { 'Content-Type': 'application/json', 'x-request-id': 'req-429' },
        });

        const response = await createPaymentIntentHandler(request);
        const json = await response.json();

        expect(response.status).toBe(429);
        expect(json.success).toBe(false);
        expect(createPaymentIntentMock).not.toHaveBeenCalled();
    });

    it('reuses an existing pending payment intent for the same booking', async () => {
        queryMock
            .mockResolvedValueOnce({
                rows: [
                    {
                        id: 10,
                        amount: 100,
                        payment_status: 'pending',
                        status: 'pending',
                        booking_reference: 'AMC-100',
                        customer_email: 'patient@example.com',
                        service_name: 'Consultation',
                        payment_intent_id: 'pi_existing',
                    },
                ],
            })
            .mockResolvedValueOnce({ rows: [] })
            .mockResolvedValueOnce({ rows: [] });

        retrievePaymentIntentMock.mockResolvedValue({
            id: 'pi_existing',
            status: 'requires_payment_method',
            client_secret: 'pi_existing_secret',
            amount: 10_000,
            currency: 'pln',
        });

        const { createPaymentIntentHandler } = await import('./handlers');
        const request = new NextRequest('http://localhost/api/payments/create-intent', {
            method: 'POST',
            body: JSON.stringify({ booking_id: 10 }),
            headers: { 'Content-Type': 'application/json', 'x-request-id': 'req-reuse' },
        });

        const response = await createPaymentIntentHandler(request);
        const json = await response.json();

        expect(response.status).toBe(200);
        expect(json.success).toBe(true);
        expect(json.data.paymentIntentId).toBe('pi_existing');
        expect(createPaymentIntentMock).not.toHaveBeenCalled();
    });
});
