import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';
import jwt from 'jsonwebtoken';

import { requireSettingsAdmin } from './auth';
import { getJwtSecret } from '@/server/security/jwtSecret';

vi.mock('@/server/security/jwtSecret', () => ({
    getJwtSecret: vi.fn(),
}));

vi.mock('jsonwebtoken', () => ({
    default: {
        verify: vi.fn(),
    },
}));

describe('requireSettingsAdmin', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        vi.mocked(getJwtSecret).mockReturnValue('test-jwt-secret');
    });

    it('authorizes admin user from admin_access_token cookie', async () => {
        vi.mocked(jwt.verify).mockReturnValue({
            id: 14,
            email: 'admin@artmedicalcenter.com',
            role: 'admin',
        } as never);

        const request = new NextRequest('http://localhost/api/ai/location-geo-assist', {
            method: 'POST',
            headers: {
                cookie: 'admin_access_token=test-cookie-token',
            },
        });

        const result = await requireSettingsAdmin(request);

        expect(result.allowed).toBe(true);
        if (result.allowed) {
            expect(result.user.role).toBe('admin');
            expect(jwt.verify).toHaveBeenCalledWith('test-cookie-token', 'test-jwt-secret');
        }
    });

    it('returns 401 when no bearer or cookie token is present', async () => {
        const request = new NextRequest('http://localhost/api/ai/location-geo-assist', {
            method: 'POST',
        });

        const result = await requireSettingsAdmin(request);

        expect(result.allowed).toBe(false);
        if (!result.allowed) {
            expect(result.response.status).toBe(401);
            await expect(result.response.json()).resolves.toMatchObject({
                success: false,
                error: 'Unauthorized',
            });
        }
    });

    it('returns 403 for authenticated user without settings permission', async () => {
        vi.mocked(jwt.verify).mockReturnValue({
            id: 33,
            email: 'staff@artmedicalcenter.com',
            role: 'staff',
        } as never);

        const request = new NextRequest('http://localhost/api/ai/location-geo-assist', {
            method: 'POST',
            headers: {
                cookie: 'admin_token=legacy-token',
            },
        });

        const result = await requireSettingsAdmin(request);

        expect(result.allowed).toBe(false);
        if (!result.allowed) {
            expect(result.response.status).toBe(403);
            await expect(result.response.json()).resolves.toMatchObject({
                success: false,
                error: 'Forbidden',
            });
        }
    });
});
