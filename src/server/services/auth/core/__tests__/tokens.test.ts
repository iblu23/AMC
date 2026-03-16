import { describe, expect, it } from 'vitest';
import {
    AuthDomainError,
    signAuthToken,
    verifyAuthToken,
} from '@/server/services/auth/core/tokens';

describe('auth core tokens', () => {
    it('signs and verifies an access token', () => {
        const jwtSecret = 'unit-test-secret';
        const token = signAuthToken(
            { id: 42, email: 'admin@example.com', role: 'admin' },
            jwtSecret
        );
        const payload = verifyAuthToken(token, jwtSecret);

        expect(payload.id).toBe(42);
        expect(payload.email).toBe('admin@example.com');
        expect(payload.role).toBe('admin');
        expect(payload.tokenType).toBe('access');
        expect(payload.sessionVersion).toBe('v2');
    });

    it('throws AuthDomainError for invalid token', () => {
        expect(() => verifyAuthToken('invalid-token', 'unit-test-secret')).toThrow(AuthDomainError);

        try {
            verifyAuthToken('invalid-token', 'unit-test-secret');
        } catch (error) {
            expect(error).toBeInstanceOf(AuthDomainError);
            expect((error as AuthDomainError).statusCode).toBe(401);
        }
    });
});
