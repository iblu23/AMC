import { describe, expect, it } from 'vitest';

import { looksLikeFlattenedSitemapText } from '@/lib/sitemapFormat';

describe('sitemapFormat', () => {
    it('detects flattened plain-text sitemap paste', () => {
        const flat =
            'https://artmedicalcenter.com/pl/zabiegi 2026-05-20 weekly 0.95 https://artmedicalcenter.com/pl/zabiegi/foo 2026-05-07 monthly 0.7';
        expect(looksLikeFlattenedSitemapText(flat)).toBe(true);
    });

    it('does not flag well-formed urlset XML', () => {
        const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>https://artmedicalcenter.com/pl/zabiegi</loc>
    <lastmod>2026-05-20</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.95</priority>
  </url>
</urlset>`;
        expect(looksLikeFlattenedSitemapText(xml)).toBe(false);
    });
});
