import { afterEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';

const { requireAdminMock, queryMock } = vi.hoisted(() => ({
    requireAdminMock: vi.fn(),
    queryMock: vi.fn(),
}));

vi.mock('@/app/api/patient-content/auth', () => ({
    requireAdmin: requireAdminMock,
}));

vi.mock('@/db/drizzle', () => ({
    query: queryMock,
}));

vi.mock('../../../../lib/logger', () => ({
    log: {
        info: vi.fn(),
        error: vi.fn(),
        warn: vi.fn(),
        debug: vi.fn(),
    },
}));

import { POST } from './route';

describe('POST /api/locations', () => {
    afterEach(() => {
        vi.clearAllMocks();
    });

    it('returns 400 when population is not an integer', async () => {
        requireAdminMock.mockResolvedValue({
            allowed: true,
            user: { id: 1, email: 'admin@artmedicalcenter.com', role: 'superadmin' },
        });

        const request = new NextRequest('http://localhost/api/locations', {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({
                name: 'Szczecin',
                country: 'Poland',
                countryCode: 'PL',
                population: 395.513,
                isActive: true,
                isPrimary: true,
            }),
        });

        const response = await POST(request, undefined as never);
        const payload = await response.json();

        expect(response.status).toBe(400);
        expect(payload).toEqual({
            success: false,
            error: 'population must be an integer',
        });
        expect(queryMock).not.toHaveBeenCalled();
    });

    it('creates location when integer fields are valid', async () => {
        requireAdminMock.mockResolvedValue({
            allowed: true,
            user: { id: 1, email: 'admin@artmedicalcenter.com', role: 'superadmin' },
        });

        const createdAt = new Date('2026-03-19T00:00:00.000Z');

        queryMock.mockResolvedValueOnce({ rows: [] }).mockResolvedValueOnce({
            rows: [
                {
                    id: 101,
                    name: 'Szczecin',
                    slug: 'szczecin',
                    type: 'city',
                    country: 'Poland',
                    country_code: 'PL',
                    created_at: createdAt,
                },
            ],
        });

        const request = new NextRequest('http://localhost/api/locations', {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({
                name: 'Szczecin',
                country: 'Poland',
                countryCode: 'PL',
                population: 395513,
                distanceFromClinicKm: 0,
                orderIndex: 0,
                isActive: true,
                isPrimary: true,
            }),
        });

        const response = await POST(request, undefined as never);
        const payload = await response.json();

        expect(response.status).toBe(201);
        expect(payload.success).toBe(true);
        expect(payload.data).toMatchObject({
            id: 101,
            name: 'Szczecin',
            slug: 'szczecin',
            countryCode: 'PL',
        });
        expect(queryMock).toHaveBeenCalledTimes(2);
    });
});
