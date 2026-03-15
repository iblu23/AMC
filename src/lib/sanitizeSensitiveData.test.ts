import { describe, expect, it } from 'vitest';
import { REDACTED, sanitizeSensitiveString, sanitizeSensitiveValue } from './sanitizeSensitiveData';

describe('sanitizeSensitiveData', () => {
    it('redacts common personal identifiers in strings', () => {
        const sanitized = sanitizeSensitiveString(
            [
                'email=jane.doe@example.com',
                'phone=+48 600-700-800',
                'ip=192.168.0.22',
                'ssn=123-45-6789',
                'pesel=90010112345',
                'passport=AB1234567',
                'iban=PL61109010140000071219812874',
                'card=4111111111111111',
            ].join(' | ')
        );

        expect(sanitized).not.toContain('jane.doe@example.com');
        expect(sanitized).not.toContain('+48 600-700-800');
        expect(sanitized).not.toContain('192.168.0.22');
        expect(sanitized).not.toContain('123-45-6789');
        expect(sanitized).not.toContain('90010112345');
        expect(sanitized).not.toContain('AB1234567');
        expect(sanitized).not.toContain('PL61109010140000071219812874');
        expect(sanitized).not.toContain('4111111111111111');
        expect(sanitized).toContain(REDACTED);
    });

    it('redacts sensitive keys recursively in objects', () => {
        const sanitized = sanitizeSensitiveValue({
            requesterEmail: 'patient@example.com',
            requesterPhone: '+48 555 000 111',
            requesterName: 'John Doe',
            nested: {
                ipAddress: '10.0.0.1',
                token: 'Bearer abc123',
            },
        }) as Record<string, unknown>;

        expect(sanitized.requesterEmail).toBe(REDACTED);
        expect(sanitized.requesterPhone).toBe(REDACTED);
        expect(sanitized.requesterName).toBe(REDACTED);
        expect(sanitized.nested).toEqual({
            ipAddress: REDACTED,
            token: REDACTED,
        });
    });
});
