import { afterEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';

const { meMock } = vi.hoisted(() => ({
    meMock: vi.fn(),
}));

vi.mock('@/server/controllers/auth', () => ({
    me: meMock,
}));

vi.mock('@/server/utils/withLogging', () => ({
    withLogging: <T extends (request: Request) => Promise<Response>>(handler: T) => handler,
}));

import { GET } from './route';

describe('GET /api/auth/me', () => {
    afterEach(() => {
        vi.resetAllMocks();
    });

    it('returns authenticated admin payload', async () => {
        meMock.mockResolvedValue(
            Response.json(
                {
                    success: true,
                    data: {
                        id: 2,
                        email: 'legacy-admin@example.com',
                        name: 'Legacy Admin',
                        role: 'admin',
                        isEmailVerified: true,
                        emailVerifiedAt: null,
                    },
                },
                { status: 200 }
            )
        );

        const request = new NextRequest('http://localhost/api/auth/me', {
            method: 'GET',
            headers: {
                cookie: 'admin_token=test-token',
            },
        });

        const response = await GET(request);
        const payload = await response.json();

        expect(response.status).toBe(200);
        expect(payload).toMatchObject({
            success: true,
            data: {
                email: 'legacy-admin@example.com',
                role: 'admin',
            },
        });
        expect(meMock).toHaveBeenCalledTimes(1);
    });
});
