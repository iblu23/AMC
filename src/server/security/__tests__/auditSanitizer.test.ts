import { describe, it, expect } from 'vitest';
import { sanitizeAuditDetail } from '../auditSanitizer';

describe('sanitizeAuditDetail', () => {
    it('passes through safe primitive values unchanged', () => {
        const input = {
            failedAttempts: 3,
            lockUntil: '2026-03-16T00:00:00Z',
            suspiciousLogin: true,
            sessionId: 42,
        };
        const result = sanitizeAuditDetail(input);
        expect(result).toEqual(input);
    });

    it('redacts keys matching sensitive patterns', () => {
        const result = sanitizeAuditDetail({
            password: 'supersecret',
            token: 'abc123',
            authorization: 'Bearer xyz',
            cookie: 'session=abc',
            access_token: 'tok_123',
            refresh_token: 'ref_456',
            safeKey: 'visible',
        });

        expect(result.password).toBe('[REDACTED]');
        expect(result.token).toBe('[REDACTED]');
        expect(result.authorization).toBe('[REDACTED]');
        expect(result.cookie).toBe('[REDACTED]');
        expect(result.access_token).toBe('[REDACTED]');
        expect(result.refresh_token).toBe('[REDACTED]');
        expect(result.safeKey).toBe('visible');
    });

    it('scrubs inline Bearer tokens from string values', () => {
        const result = sanitizeAuditDetail({
            message: 'Request failed with Bearer eyJhbGciOiJIUzI1NiJ9.test.sig',
        });

        expect(result.message).not.toContain('eyJ');
        expect(result.message).toContain('Bearer [REDACTED]');
    });

    it('scrubs inline JWT patterns from string values', () => {
        const jwt =
            'eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxMjM0NTY3ODkwIn0.dozjgNryP4J3jVmNHl0w5N_XgL0n3I9PlFUP0THsR8U';
        const result = sanitizeAuditDetail({
            description: `Token was ${jwt}`,
        });

        expect(result.description).not.toContain('eyJ');
    });

    it('handles nested objects recursively', () => {
        const result = sanitizeAuditDetail({
            outer: {
                password: 'secret',
                info: 'safe',
                inner: {
                    secret: 'value',
                    data: 42,
                },
            },
        });

        const outer = result.outer as Record<string, unknown>;
        expect(outer.password).toBe('[REDACTED]');
        expect(outer.info).toBe('safe');

        const inner = outer.inner as Record<string, unknown>;
        expect(inner.secret).toBe('[REDACTED]');
        expect(inner.data).toBe(42);
    });

    it('handles arrays correctly', () => {
        const result = sanitizeAuditDetail({
            items: [{ token: 'abc', name: 'test' }, 'Bearer eyJhbGciOiJIUzI1NiJ9.payload.sig'],
        });

        const items = result.items as unknown[];
        const obj = items[0] as Record<string, unknown>;
        expect(obj.token).toBe('[REDACTED]');
        expect(obj.name).toBe('test');
        expect(items[1]).toContain('[REDACTED]');
    });

    it('handles null and undefined values gracefully', () => {
        const result = sanitizeAuditDetail({
            nullVal: null,
            numVal: 0,
            boolVal: false,
        });

        expect(result.nullVal).toBeNull();
        expect(result.numVal).toBe(0);
        expect(result.boolVal).toBe(false);
    });

    it('limits recursion depth', () => {
        // Build a deeply nested object
        type Nested = { child?: Nested; value?: string };
        let obj: Nested = { value: 'deep' };
        for (let i = 0; i < 20; i++) {
            obj = { child: obj };
        }

        // Should not throw and should eventually redact
        const result = sanitizeAuditDetail({ deep: obj }, 5);
        expect(result).toBeDefined();
    });

    it('handles circular references', () => {
        const obj: Record<string, unknown> = { name: 'test' };
        obj.self = obj;

        const result = sanitizeAuditDetail(obj);
        expect(result.self).toBe('[Circular]');
        expect(result.name).toBe('test');
    });

    it('redacts MFA-related keys', () => {
        const result = sanitizeAuditDetail({
            totp_code: '123456',
            backup_code: 'abc-def',
            mfa_token: 'step-up-token',
            'x-admin-mfa-token': 'webauthn-tok',
            credential: 'cred-data',
        });

        expect(result['totp_code']).toBe('[REDACTED]');
        expect(result['backup_code']).toBe('[REDACTED]');
        expect(result['mfa_token']).toBe('[REDACTED]');
        expect(result['x-admin-mfa-token']).toBe('[REDACTED]');
        expect(result.credential).toBe('[REDACTED]');
    });
});
