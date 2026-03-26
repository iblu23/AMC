import { describe, expect, it } from 'vitest';

import { mapTailwindToTokens } from './tokenMapper';

describe('mapTailwindToTokens', () => {
    it('maps the requested Tailwind classes into design tokens', () => {
        expect(mapTailwindToTokens('bg-primary px-8 py-4 rounded-full')).toEqual({
            colors: ['color.primary'],
            spacing: ['spacing.lg', 'spacing.md'],
            radius: ['radius.full'],
            typography: [],
        });
    });

    it('deduplicates repeated tokens while preserving category order', () => {
        expect(mapTailwindToTokens('bg-primary px-8 px-8 py-4 rounded-full rounded-full')).toEqual({
            colors: ['color.primary'],
            spacing: ['spacing.lg', 'spacing.md'],
            radius: ['radius.full'],
            typography: [],
        });
    });

    it('normalizes array-like class input through clsx', () => {
        expect(
            mapTailwindToTokens([
                'bg-secondary',
                undefined,
                'px-6',
                false && 'text-xl',
                'rounded-lg',
            ])
        ).toEqual({
            colors: ['color.secondary'],
            spacing: ['spacing.md'],
            radius: ['radius.lg'],
            typography: [],
        });
    });
});
