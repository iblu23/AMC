import { afterEach, describe, expect, it, vi } from 'vitest';
import { NextRequest, NextResponse } from 'next/server';

const {
    requireExchangeRatesManageMock,
    getExchangeRatesMock,
    updateExchangeRatesMock,
    applyCacheControlMock,
} = vi.hoisted(() => ({
    requireExchangeRatesManageMock: vi.fn(),
    getExchangeRatesMock: vi.fn(),
    updateExchangeRatesMock: vi.fn(),
    applyCacheControlMock: vi.fn(),
}));

vi.mock('./auth', () => ({
    requireExchangeRatesManage: requireExchangeRatesManageMock,
}));

vi.mock('@/server/controllers/exchangeRates', () => ({
    getExchangeRates: getExchangeRatesMock,
    updateExchangeRates: updateExchangeRatesMock,
}));

vi.mock('@/lib/cache/policies', () => ({
    CACHE_CONTROL: {
        PRIVATE_SHORT_LIVED: 'private, max-age=30, stale-while-revalidate=120',
    },
    applyCacheControl: applyCacheControlMock,
}));

vi.mock('@/lib/withErrorHandling', () => ({
    withErrorHandling: (handler: unknown) => handler,
}));

import { GET, PUT } from './route';

describe('exchange-rates route', () => {
    afterEach(() => {
        vi.resetAllMocks();
    });

    it('GET is public when refresh is not requested', async () => {
        const response = NextResponse.json({ success: true, data: { source: 'NBP' } });
        getExchangeRatesMock.mockResolvedValue(response);

        const request = new NextRequest('http://localhost/api/exchange-rates', {
            method: 'GET',
        });

        const result = await GET(request);
        const payload = await result.json();

        expect(result.status).toBe(200);
        expect(payload.success).toBe(true);
        expect(requireExchangeRatesManageMock).not.toHaveBeenCalled();
        expect(getExchangeRatesMock).toHaveBeenCalledTimes(1);
        expect(applyCacheControlMock).toHaveBeenCalledTimes(1);
    });

    it('GET refresh=true returns unauthorized when auth guard blocks access', async () => {
        const unauthorizedResponse = NextResponse.json(
            { success: false, error: 'Unauthorized' },
            { status: 401 }
        );
        requireExchangeRatesManageMock.mockResolvedValue({
            allowed: false,
            response: unauthorizedResponse,
        });

        const request = new NextRequest('http://localhost/api/exchange-rates?refresh=true', {
            method: 'GET',
        });

        const result = await GET(request);
        const payload = await result.json();

        expect(result.status).toBe(401);
        expect(payload).toEqual({ success: false, error: 'Unauthorized' });
        expect(requireExchangeRatesManageMock).toHaveBeenCalledTimes(1);
        expect(getExchangeRatesMock).not.toHaveBeenCalled();
        expect(applyCacheControlMock).not.toHaveBeenCalled();
    });

    it('GET refresh=true proceeds when auth guard allows access', async () => {
        requireExchangeRatesManageMock.mockResolvedValue({
            allowed: true,
            user: { id: 1, role: 'admin' },
        });
        const response = NextResponse.json({ success: true, data: { stale: false } });
        getExchangeRatesMock.mockResolvedValue(response);

        const request = new NextRequest('http://localhost/api/exchange-rates?refresh=true', {
            method: 'GET',
        });

        const result = await GET(request);

        expect(result.status).toBe(200);
        expect(requireExchangeRatesManageMock).toHaveBeenCalledTimes(1);
        expect(getExchangeRatesMock).toHaveBeenCalledTimes(1);
        expect(applyCacheControlMock).toHaveBeenCalledTimes(1);
    });

    it('PUT returns unauthorized when auth guard blocks access', async () => {
        const unauthorizedResponse = NextResponse.json(
            { success: false, error: 'Unauthorized' },
            { status: 401 }
        );
        requireExchangeRatesManageMock.mockResolvedValue({
            allowed: false,
            response: unauthorizedResponse,
        });

        const request = new NextRequest('http://localhost/api/exchange-rates', {
            method: 'PUT',
            body: JSON.stringify({ eur: 0.231, usd: 0.25 }),
            headers: { 'content-type': 'application/json' },
        });

        const result = await PUT(request);
        const payload = await result.json();

        expect(result.status).toBe(401);
        expect(payload).toEqual({ success: false, error: 'Unauthorized' });
        expect(updateExchangeRatesMock).not.toHaveBeenCalled();
    });

    it('PUT delegates update when auth guard allows access', async () => {
        const user = { id: 7, role: 'admin' };
        requireExchangeRatesManageMock.mockResolvedValue({ allowed: true, user });
        const response = NextResponse.json({ success: true, data: { source: 'admin-manual' } });
        updateExchangeRatesMock.mockResolvedValue(response);

        const request = new NextRequest('http://localhost/api/exchange-rates', {
            method: 'PUT',
            body: JSON.stringify({ eur: 0.231, usd: 0.25 }),
            headers: { 'content-type': 'application/json' },
        });

        const result = await PUT(request);
        const payload = await result.json();

        expect(result.status).toBe(200);
        expect(payload.success).toBe(true);
        expect(updateExchangeRatesMock).toHaveBeenCalledTimes(1);
        expect(updateExchangeRatesMock).toHaveBeenCalledWith(request, user);
    });
});
