import { afterEach, describe, expect, it, vi } from 'vitest';
import { NextRequest, NextResponse } from 'next/server';

const { requirePermissionMock, createPaymentIntentHandlerMock } = vi.hoisted(() => ({
    requirePermissionMock: vi.fn(),
    createPaymentIntentHandlerMock: vi.fn(),
}));

vi.mock('../auth', () => ({
    PERMISSIONS: {
        PAYMENTS_CREATE_INTENT: 'payments:create-intent',
        PAYMENTS_REFUND: 'payments:refund',
    },
    requirePermission: requirePermissionMock,
}));

vi.mock('@/domains/payments/api/handlers', () => ({
    createPaymentIntentHandler: createPaymentIntentHandlerMock,
}));

import { POST } from './route';

describe('POST /api/payments/create-intent', () => {
    afterEach(() => {
        vi.clearAllMocks();
    });

    it('returns guard response when authentication is missing', async () => {
        const unauthorizedResponse = NextResponse.json(
            { success: false, error: 'Unauthorized' },
            { status: 401 }
        );

        requirePermissionMock.mockResolvedValue({
            allowed: false,
            response: unauthorizedResponse,
        });

        const request = new NextRequest('http://localhost/api/payments/create-intent', {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ booking_id: 123 }),
        });

        const response = await POST(request);
        const payload = await response.json();

        expect(response.status).toBe(401);
        expect(payload).toEqual({ success: false, error: 'Unauthorized' });
        expect(createPaymentIntentHandlerMock).not.toHaveBeenCalled();
    });

    it('calls the payment intent handler when guard allows access', async () => {
        requirePermissionMock.mockResolvedValue({
            allowed: true,
            user: { id: 1, email: 'admin@artmedicalcenter.com', role: 'admin' },
        });

        const successResponse = NextResponse.json({
            success: true,
            data: { paymentIntentId: 'pi_test' },
        });
        createPaymentIntentHandlerMock.mockResolvedValue(successResponse);

        const request = new NextRequest('http://localhost/api/payments/create-intent', {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ booking_id: 123 }),
        });

        const response = await POST(request);
        const payload = await response.json();

        expect(response.status).toBe(200);
        expect(payload.success).toBe(true);
        expect(createPaymentIntentHandlerMock).toHaveBeenCalledTimes(1);
    });
});
