import { describe, expect, it } from 'vitest';
import { areJsonValuesEqual, clonePlainData } from './objectSerialization';

describe('areJsonValuesEqual', () => {
    it('compares values safely with circular references', () => {
        const left: Record<string, unknown> = { id: 1 };
        const right: Record<string, unknown> = { id: 1 };
        left.self = left;
        right.self = right;

        expect(areJsonValuesEqual(left, right)).toBe(true);
    });

    it('returns false for different payloads', () => {
        expect(areJsonValuesEqual({ value: 1 }, { value: 2 })).toBe(false);
    });
});

describe('clonePlainData', () => {
    it('creates an independent clone for plain data', () => {
        const source = {
            profile: { name: 'AMC' },
            values: [1, 2, 3],
        };

        const cloned = clonePlainData(source);
        cloned.profile.name = 'Updated';
        cloned.values.push(4);

        expect(source.profile.name).toBe('AMC');
        expect(source.values).toEqual([1, 2, 3]);
    });
});
