import { describe, expect, it } from 'vitest';

import {
    isProcedureDetailEligibleForSitemap,
    isProcedureLocationPathEligibleForSitemap,
    resolveMaxLocationUrlsPerProcedure,
} from '@/lib/sitemapProcedurePolicy';

describe('sitemapProcedurePolicy', () => {
    it('includes procedures regardless of body length (no word-count gate)', () => {
        expect(isProcedureDetailEligibleForSitemap('lifting-twarzy', null)).toBe(true);
    });

    it('includes procedures with empty canonical override', () => {
        expect(isProcedureDetailEligibleForSitemap('lifting-twarzy', null)).toBe(true);
        expect(isProcedureDetailEligibleForSitemap('lifting-twarzy', '')).toBe(true);
    });

    it('excludes procedures whose canonical points at another path', () => {
        expect(
            isProcedureDetailEligibleForSitemap('lifting-twarzy', '/procedures/inny-zabieg')
        ).toBe(false);
    });

    it('allows self-canonical procedure location paths', () => {
        expect(
            isProcedureLocationPathEligibleForSitemap(
                'lifting-twarzy',
                'berlin',
                '/procedures/lifting-twarzy/berlin',
                'index, follow'
            )
        ).toBe(true);
    });

    it('blocks explicit noindex on intersection', () => {
        expect(
            isProcedureLocationPathEligibleForSitemap(
                'lifting-twarzy',
                'berlin',
                null,
                'noindex, follow'
            )
        ).toBe(false);
    });

    it('defaults to unlimited location URLs per procedure', () => {
        const prev = process.env.SITEMAP_MAX_LOCATION_URLS_PER_PROCEDURE;
        delete process.env.SITEMAP_MAX_LOCATION_URLS_PER_PROCEDURE;
        expect(resolveMaxLocationUrlsPerProcedure()).toBe(0);
        process.env.SITEMAP_MAX_LOCATION_URLS_PER_PROCEDURE = prev;
    });
});
