import { afterEach, describe, expect, it, vi } from 'vitest';

const { getJwtSecretMock, getCurrentUserInServiceMock } = vi.hoisted(() => ({
    getJwtSecretMock: vi.fn(),
    getCurrentUserInServiceMock: vi.fn(),
}));

vi.mock('@/server/services/authService', async () => {
    const actual = await vi.importActual<typeof import('@/server/services/authService')>(
        '@/server/services/authService'
    );

    return {
        ...actual,
        getJwtSecret: getJwtSecretMock,
        getCurrentUserInService: getCurrentUserInServiceMock,
    };
});

import { me } from '@/server/controllers/auth';

describe('auth controller me()', () => {
    afterEach(() => {
        vi.resetAllMocks();
    });

    it('returns current user for legacy-compatible verified admin payload', async () => {
        getJwtSecretMock.mockReturnValue('unit-test-secret');
        getCurrentUserInServiceMock.mockResolvedValue({
            id: 9,
            email: 'admin@artmedicalcenter.com',
            name: 'Super Admin',
            role: 'superadmin',
            isEmailVerified: true,
            emailVerifiedAt: null,
            lastLogin: '2026-03-15T12:00:00.000Z',
        });

        const request = new Request('http://localhost/api/auth/me', {
            method: 'GET',
            headers: {
                cookie: 'admin_token=legacy-token',
            },
        });

        const response = await me(request);
        const payload = await response.json();

        expect(response.status).toBe(200);
        expect(payload).toMatchObject({
            success: true,
            data: {
                email: 'admin@artmedicalcenter.com',
                role: 'superadmin',
                isEmailVerified: true,
                emailVerifiedAt: null,
            },
        });
        expect(getCurrentUserInServiceMock).toHaveBeenCalledWith(
            'legacy-token',
            'unit-test-secret'
        );
    });
});
