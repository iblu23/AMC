import { describe, it, expect } from 'vitest';
import { validatePasswordPolicy } from '../passwordPolicy';

describe('validatePasswordPolicy', () => {
    it('rejects passwords shorter than minimum length', () => {
        const result = validatePasswordPolicy('Abc1!short');
        expect(result.valid).toBe(false);
        expect(result.errors.some((e) => e.code === 'TOO_SHORT')).toBe(true);
    });

    it('rejects passwords without uppercase letter', () => {
        const result = validatePasswordPolicy('abcdefgh1234!@');
        expect(result.valid).toBe(false);
        expect(result.errors.some((e) => e.code === 'MISSING_UPPERCASE')).toBe(true);
    });

    it('rejects passwords without lowercase letter', () => {
        const result = validatePasswordPolicy('ABCDEFGH1234!@');
        expect(result.valid).toBe(false);
        expect(result.errors.some((e) => e.code === 'MISSING_LOWERCASE')).toBe(true);
    });

    it('rejects passwords without digit', () => {
        const result = validatePasswordPolicy('Abcdefghijklm!@');
        expect(result.valid).toBe(false);
        expect(result.errors.some((e) => e.code === 'MISSING_DIGIT')).toBe(true);
    });

    it('rejects passwords without special character', () => {
        const result = validatePasswordPolicy('Abcdefghijk1234');
        expect(result.valid).toBe(false);
        expect(result.errors.some((e) => e.code === 'MISSING_SPECIAL')).toBe(true);
    });

    it('rejects common passwords', () => {
        const result = validatePasswordPolicy('password');
        expect(result.valid).toBe(false);
        expect(result.errors.some((e) => e.code === 'COMMON_PASSWORD')).toBe(true);
    });

    it('rejects passwords with repeating characters', () => {
        const result = validatePasswordPolicy('Aaaa1234567890!');
        expect(result.valid).toBe(false);
        expect(result.errors.some((e) => e.code === 'REPEATING_PATTERN')).toBe(true);
    });

    it('rejects passwords with sequential keyboard patterns', () => {
        const result = validatePasswordPolicy('Aqwer1234567890!');
        expect(result.valid).toBe(false);
        expect(result.errors.some((e) => e.code === 'REPEATING_PATTERN')).toBe(true);
    });

    it('rejects passwords exceeding max length', () => {
        const long = 'A'.repeat(100) + 'a1!' + 'x'.repeat(30);
        const result = validatePasswordPolicy(long);
        expect(result.valid).toBe(false);
        expect(result.errors.some((e) => e.code === 'TOO_LONG')).toBe(true);
    });

    it('accepts a strong password', () => {
        const result = validatePasswordPolicy('MyStr0ng@Pass!42');
        expect(result.valid).toBe(true);
        expect(result.errors).toHaveLength(0);
    });

    it('accepts a complex passphrase style password', () => {
        const result = validatePasswordPolicy('Correct-H0rse-Battery!');
        expect(result.valid).toBe(true);
        expect(result.errors).toHaveLength(0);
    });

    it('returns multiple errors for very weak passwords', () => {
        const result = validatePasswordPolicy('bad');
        expect(result.valid).toBe(false);
        expect(result.errors.length).toBeGreaterThan(1);
    });

    it('rejects empty string', () => {
        const result = validatePasswordPolicy('');
        expect(result.valid).toBe(false);
        expect(result.errors.some((e) => e.code === 'TOO_SHORT')).toBe(true);
    });

    it('detects sequential alphabet patterns', () => {
        const result = validatePasswordPolicy('Xabcdefgh12345!');
        expect(result.valid).toBe(false);
        expect(result.errors.some((e) => e.code === 'REPEATING_PATTERN')).toBe(true);
    });
});
