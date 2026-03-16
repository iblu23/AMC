import { describe, expect, it } from 'vitest';
import { validatePasswordStrength } from '@/server/services/auth/core/passwords';

describe('auth core passwords', () => {
    it('rejects weak passwords', () => {
        const result = validatePasswordStrength('weak');
        expect(typeof result).toBe('string');
        expect(result).not.toBeNull();
    });

    it('accepts strong passwords', () => {
        const result = validatePasswordStrength('Str0ng!Password#2026');
        expect(result).toBeNull();
    });
});
