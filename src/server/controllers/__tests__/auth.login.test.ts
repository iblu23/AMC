import { afterEach, describe, expect, it, vi } from 'vitest';

const { getJwtSecretMock, loginInServiceMock } = vi.hoisted(() => ({
    getJwtSecretMock: vi.fn(),
    loginInServiceMock: vi.fn(),
}));

vi.mock('@/server/services/authService', async () => {
    const actual = await vi.importActual<typeof import('@/server/services/authService')>(
        '@/server/services/authService'
    );

    return {
        ...actual,
        getJwtSecret: getJwtSecretMock,
        loginInService: loginInServiceMock,
    };
});

import { login } from '@/server/controllers/auth';

describe('auth controller login()', () => {
    afterEach(() => {
        vi.resetAllMocks();
    });

    it('returns classified 503 for auth storage schema mismatch errors', async () => {
        getJwtSecretMock.mockReturnValue('unit-test-secret');

        const databaseError = Object.assign(new Error('column "is_active" does not exist'), {
            code: '42703',
        });

        loginInServiceMock.mockRejectedValue(databaseError);

        const request = new Request('http://localhost/api/auth/login', {
            method: 'POST',
            headers: {
                'content-type': 'application/json',
                'x-request-id': 'req-login-schema-mismatch',
            },
            body: JSON.stringify({
                email: 'admin@example.com',
                password: 'StrongPassword123!',
            }),
        });

        const response = await login(request);
        const payload = await response.json();

        expect(response.status).toBe(503);
        expect(payload).toMatchObject({
            success: false,
            code: 'AUTH_STORAGE_SCHEMA_MISMATCH',
            requestId: 'req-login-schema-mismatch',
        });
    });

    it('returns classified 503 when schema mismatch code exists on nested cause', async () => {
        getJwtSecretMock.mockReturnValue('unit-test-secret');

        const wrappedError = new Error('query failed');
        (wrappedError as Error & { cause?: unknown }).cause = {
            code: '42703',
            message: 'column "device_fingerprint" does not exist',
        };

        loginInServiceMock.mockRejectedValue(wrappedError);

        const request = new Request('http://localhost/api/auth/login', {
            method: 'POST',
            headers: {
                'content-type': 'application/json',
                'x-request-id': 'req-login-nested-schema-mismatch',
            },
            body: JSON.stringify({
                email: 'admin@example.com',
                password: 'StrongPassword123!',
            }),
        });

        const response = await login(request);
        const payload = await response.json();

        expect(response.status).toBe(503);
        expect(payload).toMatchObject({
            success: false,
            code: 'AUTH_STORAGE_SCHEMA_MISMATCH',
            requestId: 'req-login-nested-schema-mismatch',
        });
    });

    it('returns 400 when login payload is malformed JSON', async () => {
        getJwtSecretMock.mockReturnValue('unit-test-secret');

        const request = new Request('http://localhost/api/auth/login', {
            method: 'POST',
            headers: {
                'content-type': 'application/json',
            },
            body: '{',
        });

        const response = await login(request);
        const payload = await response.json();

        expect(response.status).toBe(400);
        expect(payload).toMatchObject({
            success: false,
            error: 'Invalid JSON payload',
        });
    });
});
