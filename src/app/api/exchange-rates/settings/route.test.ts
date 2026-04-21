import { afterEach, describe, expect, it, vi } from 'vitest';
import { NextRequest, NextResponse } from 'next/server';

const {
    requireExchangeRatesManageMock,
    getExchangeRateSettingsControllerMock,
    updateExchangeRateSettingsControllerMock,
    applyCacheControlMock,
} = vi.hoisted(() => ({
    requireExchangeRatesManageMock: vi.fn(),
    getExchangeRateSettingsControllerMock: vi.fn(),
    updateExchangeRateSettingsControllerMock: vi.fn(),
    applyCacheControlMock: vi.fn(),
}));

vi.mock('../auth', () => ({
    requireExchangeRatesManage: requireExchangeRatesManageMock,
}));

vi.mock('@/server/controllers/exchangeRateSettings', () => ({
    getExchangeRateSettingsController: getExchangeRateSettingsControllerMock,
    updateExchangeRateSettingsController: updateExchangeRateSettingsControllerMock,
}));

vi.mock('@/lib/cache/policies', () => ({
    CACHE_CONTROL: {
        SEMI_DYNAMIC_SWR: 'public, max-age=60, s-maxage=300, stale-while-revalidate=600',
    },
    applyCacheControl: applyCacheControlMock,
}));

vi.mock('@/lib/withErrorHandling', () => ({
    withErrorHandling: (handler: unknown) => handler,
}));

import { GET, PUT } from './route';

describe('exchange-rates settings route', () => {
    afterEach(() => {
        vi.resetAllMocks();
    });

    it('GET is public and returns settings snapshot', async () => {
        const response = NextResponse.json({
            success: true,
            data: {
                baseCurrency: 'PLN',
                settings: {
                    EUR: { marginBps: 0, roundingMode: 'HALF_UP', roundingIncrement: 0.01 },
                    USD: { marginBps: 0, roundingMode: 'HALF_UP', roundingIncrement: 0.01 },
                },
            },
        });
        getExchangeRateSettingsControllerMock.mockResolvedValue(response);

        const request = new NextRequest('http://localhost/api/exchange-rates/settings', {
            method: 'GET',
        });

        const result = await GET(request);
        const payload = await result.json();

        expect(result.status).toBe(200);
        expect(payload.success).toBe(true);
        expect(requireExchangeRatesManageMock).not.toHaveBeenCalled();
        expect(getExchangeRateSettingsControllerMock).toHaveBeenCalledTimes(1);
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

        const request = new NextRequest('http://localhost/api/exchange-rates/settings', {
            method: 'PUT',
            body: JSON.stringify({
                eur: { marginBps: 100, roundingMode: 'HALF_UP', roundingIncrement: 0.01 },
                usd: { marginBps: 100, roundingMode: 'HALF_UP', roundingIncrement: 0.01 },
            }),
            headers: { 'content-type': 'application/json' },
        });

        const result = await PUT(request);
        const payload = await result.json();

        expect(result.status).toBe(401);
        expect(payload).toEqual({ success: false, error: 'Unauthorized' });
        expect(updateExchangeRateSettingsControllerMock).not.toHaveBeenCalled();
    });

    it('PUT delegates update when auth guard allows access', async () => {
        const user = { id: 9, role: 'admin' };
        requireExchangeRatesManageMock.mockResolvedValue({ allowed: true, user });
        const response = NextResponse.json({ success: true, data: { updatedAt: null } });
        updateExchangeRateSettingsControllerMock.mockResolvedValue(response);

        const request = new NextRequest('http://localhost/api/exchange-rates/settings', {
            method: 'PUT',
            body: JSON.stringify({
                eur: { marginBps: 100, roundingMode: 'UP', roundingIncrement: 0.05 },
                usd: { marginBps: 50, roundingMode: 'DOWN', roundingIncrement: 0.01 },
            }),
            headers: { 'content-type': 'application/json' },
        });

        const result = await PUT(request);
        const payload = await result.json();

        expect(result.status).toBe(200);
        expect(payload.success).toBe(true);
        expect(updateExchangeRateSettingsControllerMock).toHaveBeenCalledTimes(1);
        expect(updateExchangeRateSettingsControllerMock).toHaveBeenCalledWith(request, user);
    });
});
