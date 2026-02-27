import { describe, expect, it } from 'vitest';
import { normalizeContentImageSources, normalizeImageUrl } from '../useNews';

describe('useNews image normalization helpers', () => {
    it('normalizes relative image urls to root-based paths', () => {
        expect(normalizeImageUrl('uploads/news/photo.jpg')).toBe('/uploads/news/photo.jpg');
        expect(normalizeImageUrl('./uploads/news/photo.jpg')).toBe('/uploads/news/photo.jpg');
        expect(normalizeImageUrl('../uploads/news/photo.jpg')).toBe('/uploads/news/photo.jpg');
    });

    it('preserves absolute and protocol urls', () => {
        expect(normalizeImageUrl('https://cdn.example.com/photo.jpg')).toBe(
            'https://cdn.example.com/photo.jpg'
        );
        expect(normalizeImageUrl('//cdn.example.com/photo.jpg')).toBe(
            '//cdn.example.com/photo.jpg'
        );
        expect(normalizeImageUrl('/uploads/news/photo.jpg')).toBe('/uploads/news/photo.jpg');
    });

    it('normalizes embedded img src values inside html content', () => {
        const html =
            '<figure><img src="uploads/news/gallery-1.jpg" alt="Gallery" /></figure><p>Body</p>';

        expect(normalizeContentImageSources(html)).toContain('src="/uploads/news/gallery-1.jpg"');
    });
});
