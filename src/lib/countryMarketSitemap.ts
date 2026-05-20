import type { ComparisonSlug, ProcedureSlug } from '@/lib/geoAuthority';
import { COMPARISON_PAGES, PROCEDURE_AUTHORITY_PAGES } from '@/lib/geoAuthority';
import {
    getInternationalSitemapEntries,
    type InternationalSitemapEntry,
    type MarketSlug,
} from '@/lib/internationalMarkets';

/** ISO 3166-1 alpha-2 → (country-markets) hub slug. */
const COUNTRY_CODE_TO_MARKET_SLUG: Record<string, MarketSlug> = {
    PL: 'poland',
    US: 'usa',
    DE: 'germany',
    GB: 'uk',
    UK: 'uk',
};

/**
 * City routes under `src/app/(country-markets)/{market}/{city}/`.
 * Keep in sync when adding new country-market city pages.
 */
export const COUNTRY_MARKET_CITY_ROUTES: ReadonlyArray<{
    marketSlug: MarketSlug;
    citySlug: string;
}> = [
    { marketSlug: 'poland', citySlug: 'poznan' },
    { marketSlug: 'poland', citySlug: 'warsaw' },
    { marketSlug: 'germany', citySlug: 'berlin' },
    { marketSlug: 'germany', citySlug: 'hamburg' },
    { marketSlug: 'germany', citySlug: 'munich' },
    { marketSlug: 'uk', citySlug: 'london' },
    { marketSlug: 'uk', citySlug: 'manchester' },
    { marketSlug: 'usa', citySlug: 'los-angeles' },
    { marketSlug: 'usa', citySlug: 'new-york' },
] as const;

export function resolveCountryMarketSlug(countryCode: string): MarketSlug | null {
    return COUNTRY_CODE_TO_MARKET_SLUG[countryCode.trim().toUpperCase()] ?? null;
}

export function buildCountryMarketCityPath(marketSlug: MarketSlug, citySlug: string): string {
    return `/${marketSlug}/${citySlug}`;
}

export function getCountryMarketCitySitemapEntries(): InternationalSitemapEntry[] {
    return COUNTRY_MARKET_CITY_ROUTES.map(({ marketSlug, citySlug }) => ({
        path: buildCountryMarketCityPath(marketSlug, citySlug),
        priority: '0.9',
        changefreq: 'weekly' as const,
    }));
}

export function getCountryMarketAuthoritySitemapEntries(): InternationalSitemapEntry[] {
    const procedureEntries = (Object.keys(PROCEDURE_AUTHORITY_PAGES) as ProcedureSlug[]).map(
        (slug) => ({
            path: `/${slug}`,
            priority: '0.95',
            changefreq: 'weekly' as const,
        })
    );

    const comparisonEntries = (Object.keys(COMPARISON_PAGES) as ComparisonSlug[]).map((slug) => ({
        path: `/${slug}`,
        priority: '0.93',
        changefreq: 'weekly' as const,
    }));

    return [...procedureEntries, ...comparisonEntries];
}

/** Hub + city + procedure/comparison authority URLs for `sitemap-international.xml`. */
export function getCompleteInternationalSitemapEntries(): InternationalSitemapEntry[] {
    const all = [
        ...getInternationalSitemapEntries(),
        ...getCountryMarketCitySitemapEntries(),
        ...getCountryMarketAuthoritySitemapEntries(),
    ];

    const seen = new Set<string>();
    return all.filter((entry) => {
        if (seen.has(entry.path)) {
            return false;
        }
        seen.add(entry.path);
        return true;
    });
}
