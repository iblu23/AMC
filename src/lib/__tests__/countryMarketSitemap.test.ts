import { describe, expect, it } from 'vitest';

import {
    COUNTRY_MARKET_CITY_ROUTES,
    buildCountryMarketCityPath,
    getCompleteInternationalSitemapEntries,
    getCountryMarketAuthoritySitemapEntries,
    resolveCountryMarketSlug,
} from '@/lib/countryMarketSitemap';

describe('countryMarketSitemap', () => {
    it('maps ISO country codes to market hub slugs', () => {
        expect(resolveCountryMarketSlug('DE')).toBe('germany');
        expect(resolveCountryMarketSlug('gb')).toBe('uk');
        expect(resolveCountryMarketSlug('XX')).toBeNull();
    });

    it('builds city paths with market slug not ISO code', () => {
        expect(buildCountryMarketCityPath('germany', 'berlin')).toBe('/germany/berlin');
    });

    it('includes procedure and comparison authority pages', () => {
        const paths = getCountryMarketAuthoritySitemapEntries().map((e) => e.path);
        expect(paths).toContain('/breast-augmentation');
        expect(paths).toContain('/germany-vs-poland-plastic-surgery-cost');
        expect(paths).not.toContain('/de/berlin');
    });

    it('dedupes and never emits ISO-prefixed city URLs', () => {
        const paths = getCompleteInternationalSitemapEntries().map((e) => e.path);
        const unique = new Set(paths);
        expect(unique.size).toBe(paths.length);
        expect(paths).toContain('/international');
        expect(paths).toContain('/germany/berlin');
        expect(paths).toContain('/usa/new-york');
        expect(paths).not.toContain('/de/berlin');
        expect(paths).not.toContain('/us/new-york');
    });

    it('covers every registered country-market city route', () => {
        const paths = getCompleteInternationalSitemapEntries().map((e) => e.path);
        for (const { marketSlug, citySlug } of COUNTRY_MARKET_CITY_ROUTES) {
            expect(paths).toContain(buildCountryMarketCityPath(marketSlug, citySlug));
        }
    });
});
