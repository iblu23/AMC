import { afterEach, describe, expect, it, vi } from 'vitest';
import { NextRequest, NextResponse } from 'next/server';

const { requireAdminRoleMock, getBookingsHandlerMock, checkRateLimitMock, getClientIpMock } =
    vi.hoisted(() => ({
        requireAdminRoleMock: vi.fn(),
        getBookingsHandlerMock: vi.fn(),
        checkRateLimitMock: vi.fn(),
        getClientIpMock: vi.fn(),
    }));

vi.mock('../_lib/adminAuth', () => ({
    requireAdminRole: requireAdminRoleMock,
}));

vi.mock('@/domains/booking/api/handlers', () => ({
    getBookingsHandler: getBookingsHandlerMock,
}));

vi.mock('@/server/controllers/booking', () => ({
    createBooking: vi.fn(),
}));

vi.mock('@/server/utils/rateLimit', () => ({
    checkRateLimit: checkRateLimitMock,
    getClientIp: getClientIpMock,
}));

import { GET } from './route';

describe('GET /api/bookings', () => {
    afterEach(() => {
        vi.clearAllMocks();
    });

    it('returns unauthorized when auth guard blocks access', async () => {
        const unauthorizedResponse = NextResponse.json(
            { success: false, error: 'Unauthorized' },
            { status: 401 }
        );
        requireAdminRoleMock.mockResolvedValue({
            allowed: false,
            response: unauthorizedResponse,
        });

        const request = new NextRequest('http://localhost/api/bookings', {
            method: 'GET',
        });

        const response = await GET(request);
        const payload = await response.json();

        expect(response.status).toBe(401);
        expect(payload).toEqual({ success: false, error: 'Unauthorized' });
        expect(getBookingsHandlerMock).not.toHaveBeenCalled();
    });

    it('returns bookings handler response when auth guard allows access', async () => {
        requireAdminRoleMock.mockResolvedValue({
            allowed: true,
            user: { id: 1, email: 'admin@artmedicalcenter.com', role: 'admin' },
        });
        getClientIpMock.mockReturnValue('127.0.0.1');
        checkRateLimitMock.mockReturnValue({
            allowed: true,
            retryAfterSeconds: 0,
        });

        const successResponse = NextResponse.json({
            success: true,
            data: [],
        });
        getBookingsHandlerMock.mockResolvedValue(successResponse);

        const request = new NextRequest('http://localhost/api/bookings', {
            method: 'GET',
            headers: { 'x-request-id': 'req-bookings-auth' },
        });

        const response = await GET(request);
        const payload = await response.json();

        expect(response.status).toBe(200);
        expect(payload.success).toBe(true);
        expect(getBookingsHandlerMock).toHaveBeenCalledTimes(1);
    });
});
