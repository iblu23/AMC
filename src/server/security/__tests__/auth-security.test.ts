import { describe, expect, it } from 'vitest';
import { validateAdminEmailAddress, isRfc5322Email } from '@/server/security/emailValidation';
import { hashAdminPassword, verifyAdminPassword } from '@/server/security/passwordHasher';
import {
    buildOtpAuthUrl,
    generateBackupRecoveryCodes,
    generateTotpSecret,
    verifyTotpCode,
} from '@/server/security/totp';

describe('email validation', () => {
    it('accepts valid RFC 5322 email syntax', () => {
        expect(isRfc5322Email('admin+ops@example.com')).toBe(true);
    });

    it('rejects malformed email syntax', () => {
        expect(isRfc5322Email('admin@@example..com')).toBe(false);
    });

    it('blocks disposable domains', async () => {
        const result = await validateAdminEmailAddress('test@mailinator.com');
        expect(result.valid).toBe(false);
        if (!result.valid) {
            expect(result.reason).toBe('disposable_domain');
        }
    });
});

describe('password hashing', () => {
    it('hashes and verifies using argon2id', async () => {
        const hash = await hashAdminPassword('StrongPassword123!');
        expect(hash.startsWith('$argon2id$')).toBe(true);

        const verification = await verifyAdminPassword('StrongPassword123!', hash);
        expect(verification.valid).toBe(true);
        expect(verification.requiresRehash).toBe(false);
    });
});

describe('totp security', () => {
    it('generates an otpauth URI with issuer and account', () => {
        const secret = generateTotpSecret();
        const uri = buildOtpAuthUrl('admin@example.com', secret);
        expect(uri.startsWith('otpauth://totp/')).toBe(true);
        expect(uri).toContain('secret=');
    });

    it('creates normalized backup recovery codes', () => {
        const codes = generateBackupRecoveryCodes(5);
        expect(codes).toHaveLength(5);
        expect(codes.every((code) => /^([A-F0-9]{5}-[A-F0-9]{5})$/.test(code))).toBe(true);
    });

    it('rejects invalid totp input', () => {
        const secret = generateTotpSecret();
        expect(verifyTotpCode(secret, 'abc123')).toBe(false);
    });
});
