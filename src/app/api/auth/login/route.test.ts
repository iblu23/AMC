import { describe, it, expect, vi, afterEach } from 'vitest';
import { NextRequest } from 'next/server';

const { loginMock, isIpLockedOutMock, checkProgressiveRateLimitMock, recordFailedAttemptByIpMock } =
    vi.hoisted(() => ({
        loginMock: vi.fn(),
        isIpLockedOutMock: vi.fn(),
        checkProgressiveRateLimitMock: vi.fn(),
        recordFailedAttemptByIpMock: vi.fn(),
    }));

vi.mock('@/server/controllers/auth', () => ({
    login: loginMock,
}));

vi.mock('@/server/utils/rateLimit', () => ({
    getClientIp: () => '127.0.0.1',
    isIpLockedOut: isIpLockedOutMock,
    checkProgressiveRateLimit: checkProgressiveRateLimitMock,
    recordFailedAttemptByIp: recordFailedAttemptByIpMock,
}));

vi.mock('@/server/utils/withLogging', () => ({
    withLogging: <T extends (request: Request) => Promise<Response>>(handler: T) => handler,
}));

import { POST } from './route';

describe('POST /api/auth/login', () => {
    afterEach(() => {
        vi.resetAllMocks();
    });

    it('propagates invalid credentials as 401 instead of generic 500', async () => {
        isIpLockedOutMock.mockReturnValue({ locked: false, retryAfterSeconds: 0 });
        checkProgressiveRateLimitMock.mockReturnValue({
            allowed: true,
            retryAfterSeconds: 0,
        });

        loginMock.mockResolvedValue(
            Response.json(
                {
                    success: false,
                    error: 'Invalid credentials',
                },
                {
                    status: 401,
                }
            )
        );

        const request = new NextRequest('http://localhost/api/auth/login', {
            method: 'POST',
            headers: {
                'content-type': 'application/json',
            },
            body: JSON.stringify({
                email: 'unknown@example.com',
                password: 'WrongPassword123!',
            }),
        });

        const response = await POST(request);
        const payload = await response.json();

        expect(response.status).toBe(401);
        expect(payload).toMatchObject({
            success: false,
            error: 'Invalid credentials',
        });
        expect(loginMock).toHaveBeenCalledTimes(1);
        expect(recordFailedAttemptByIpMock).toHaveBeenCalledTimes(1);
    });
});
