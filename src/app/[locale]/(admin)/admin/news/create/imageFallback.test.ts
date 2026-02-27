import { describe, it, expect } from 'vitest';
import { resolveFeaturedImageFromBlocks } from './imageFallback';

describe('resolveFeaturedImageFromBlocks', () => {
    it('returns first image url and alt when image block exists', () => {
        const result = resolveFeaturedImageFromBlocks([
            { type: 'text', content: { url: '', alt: '' } },
            {
                type: 'image',
                content: { url: 'https://cdn.example.com/hero.webp', alt: 'Hero image' },
            },
            {
                type: 'image',
                content: { url: 'https://cdn.example.com/second.webp', alt: 'Second image' },
            },
        ]);

        expect(result).toEqual({
            imageUrl: 'https://cdn.example.com/hero.webp',
            imageAlt: 'Hero image',
        });
    });

    it('trims whitespace and normalizes empty alt to null', () => {
        const result = resolveFeaturedImageFromBlocks([
            {
                type: 'image',
                content: { url: '  https://cdn.example.com/hero.webp  ', alt: '   ' },
            },
        ]);

        expect(result).toEqual({
            imageUrl: 'https://cdn.example.com/hero.webp',
            imageAlt: null,
        });
    });

    it('returns nulls when no valid image block is present', () => {
        const result = resolveFeaturedImageFromBlocks([
            { type: 'text', content: { url: '', alt: '' } },
            { type: 'image', content: { url: '   ', alt: 'ignored' } },
        ]);

        expect(result).toEqual({ imageUrl: null, imageAlt: null });
    });
});
