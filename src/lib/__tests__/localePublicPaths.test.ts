import { describe, expect, it } from 'vitest';
import {
    buildLocalizedAbsoluteUrl,
    normalizeInternalCanonicalPath,
    toLocalePrefixedPath,
} from '@/lib/localePublicPaths';

describe('localePublicPaths', () => {
    it('normalizes Polish segment paths to internal /procedures', () => {
        expect(normalizeInternalCanonicalPath('/zabiegi/rhinoplasty')).toBe('/procedures/rhinoplasty');
        expect(normalizeInternalCanonicalPath('/pl/zabiegi/rhinoplasty')).toBe('/procedures/rhinoplasty');
    });

    it('keeps procedure-location paths under /procedures for internal form', () => {
        expect(normalizeInternalCanonicalPath('/pl/zabiegi/rhinoplasty/berlin')).toBe(
            '/procedures/rhinoplasty/berlin'
        );
    });

    it('emits Polish localized segments for pl and English for en', () => {
        expect(toLocalePrefixedPath('/procedures/rhinoplasty', 'pl')).toBe('/pl/zabiegi/rhinoplasty');
        expect(toLocalePrefixedPath('/procedures/rhinoplasty', 'en')).toBe('/en/procedures/rhinoplasty');
    });

    it('uses /zabiegi for procedure-location URLs for every locale', () => {
        expect(toLocalePrefixedPath('/procedures/a/b', 'pl')).toBe('/pl/zabiegi/a/b');
        expect(toLocalePrefixedPath('/procedures/a/b', 'en')).toBe('/en/zabiegi/a/b');
        expect(toLocalePrefixedPath('/procedures/a/b', 'de')).toBe('/de/zabiegi/a/b');
    });

    it('buildLocalizedAbsoluteUrl prefixes host from LOCALE_SITE_URLS', () => {
        const pl = buildLocalizedAbsoluteUrl('/procedures/x', 'pl');
        expect(pl).toMatch(/^https?:\/\//);
        expect(pl).toContain('/pl/zabiegi/x');
    });

    it('normalizes legacy staff and news intersection paths to /staff and /blog', () => {
        expect(normalizeInternalCanonicalPath('/zespol/dr-a/berlin')).toBe('/staff/dr-a/berlin');
        expect(normalizeInternalCanonicalPath('/team/dr-a/berlin')).toBe('/staff/dr-a/berlin');
        expect(normalizeInternalCanonicalPath('/aktualnosci/post/berlin')).toBe('/blog/post/berlin');
        expect(normalizeInternalCanonicalPath('/news/post/berlin')).toBe('/blog/post/berlin');
    });

    it('keeps two-segment staff and news paths on team/news hubs', () => {
        expect(normalizeInternalCanonicalPath('/zespol/dr-a')).toBe('/team/dr-a');
        expect(normalizeInternalCanonicalPath('/aktualnosci/post')).toBe('/news/post');
    });
});
