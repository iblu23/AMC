import { describe, expect, it } from 'vitest';
import { safeJsonStringify } from './safeJson';
import { sanitizeSensitiveValue } from './sanitizeSensitiveData';

describe('safeJsonStringify', () => {
    it('serializes circular references without throwing', () => {
        const value: Record<string, unknown> = { name: 'amc' };
        value.self = value;

        const serialized = safeJsonStringify(value);

        expect(serialized).toContain('"self":"[Circular]"');
    });

    it('serializes bigint, function and symbol safely', () => {
        const value = {
            n: BigInt(42),
            fn: function run() {
                return true;
            },
            sym: Symbol('token'),
        };

        const serialized = safeJsonStringify(value);

        expect(serialized).toContain('"n":"42"');
        expect(serialized).toContain('"fn":"[Function run]"');
        expect(serialized).toContain('"sym":"Symbol(token)"');
    });
});

describe('sanitizeSensitiveValue', () => {
    it('sanitizes circular objects without recursion overflow', () => {
        const payload: Record<string, unknown> = {
            email: 'john.doe@example.com',
        };
        payload.loop = payload;

        const sanitized = sanitizeSensitiveValue(payload) as Record<string, unknown>;

        expect(sanitized.email).toBe('[REDACTED]');
        expect(sanitized.loop).toBe('[Circular]');
    });
});
