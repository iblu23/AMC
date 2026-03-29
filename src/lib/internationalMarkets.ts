import type { Metadata } from 'next';
import { SEO_CONFIG, getSiteUrlForLocale } from '@/lib/seoConfig';

export type MarketSlug = 'poland' | 'usa' | 'germany' | 'uk';
export type CountryPageType = 'landing' | 'procedures' | 'services';

interface MarketConfig {
    slug: MarketSlug;
    countryName: string;
    languageTag: 'pl-PL' | 'en-US' | 'de-DE' | 'en-GB';
    locale: 'pl' | 'en' | 'de';
    currency: 'PLN' | 'USD' | 'EUR' | 'GBP';
    pricingLabel: string;
    providerNetwork: string;
    legalDisclaimer: string;
    healthcareRegulation: string;
}

export const MARKET_CONFIG: Record<MarketSlug, MarketConfig> = {
    poland: {
        slug: 'poland',
        countryName: 'Poland',
        languageTag: 'pl-PL',
        locale: 'pl',
        currency: 'PLN',
        pricingLabel: 'Transparent PLN pricing with domestic follow-up coverage.',
        providerNetwork: 'Polish referral network with local post-op coordination partners.',
        legalDisclaimer:
            'Medical content for Poland follows Polish patient rights and informed-consent obligations.',
        healthcareRegulation:
            'Aligned with Polish healthcare advertising and informed-consent rules.',
    },
    usa: {
        slug: 'usa',
        countryName: 'United States',
        languageTag: 'en-US',
        locale: 'en',
        currency: 'USD',
        pricingLabel: 'USD-based estimates with travel and stay planning guidance included.',
        providerNetwork:
            'US patient coordinator network for pre-travel screening and aftercare continuity.',
        legalDisclaimer:
            'Content for US visitors is informational and does not replace physician-patient consultation in the US.',
        healthcareRegulation:
            'Includes US-focused consent, travel-risk, and continuity-of-care disclosure language.',
    },
    germany: {
        slug: 'germany',
        countryName: 'Germany',
        languageTag: 'de-DE',
        locale: 'de',
        currency: 'EUR',
        pricingLabel: 'EUR pricing overview with treatment pathway and recovery timeline planning.',
        providerNetwork: 'German-speaking care coordination and partner diagnostics support.',
        legalDisclaimer:
            'Information for Germany reflects cross-border treatment disclosures and informed consent standards.',
        healthcareRegulation:
            'References German-language medical communication and cross-border patient information standards.',
    },
    uk: {
        slug: 'uk',
        countryName: 'United Kingdom',
        languageTag: 'en-GB',
        locale: 'en',
        currency: 'GBP',
        pricingLabel: 'GBP-oriented treatment planning with accommodation and transfer guidance.',
        providerNetwork:
            'UK patient liaison network supporting remote consults and continuity updates.',
        legalDisclaimer:
            'Content for UK visitors is informational and includes private treatment risk and consent disclosures.',
        healthcareRegulation:
            'Reflects UK-focused advertising caution and private care disclosure expectations.',
    },
};

export const MARKET_ORDER: MarketSlug[] = ['poland', 'usa', 'germany', 'uk'];

const COUNTRY_MARKET_ROOT_PAGES = new Set<string>([
    'breast-augmentation',
    'facelift',
    'germany-vs-poland-plastic-surgery-cost',
    'international',
    'is-plastic-surgery-in-poland-safe',
    'liposuction',
    'rhinoplasty',
    'tummy-tuck',
    'uk-vs-poland-breast-augmentation',
    'usa-vs-europe-facelift-cost',
]);

const DEFAULT_SOCIAL_IMAGE = {
    url: SEO_CONFIG.defaultImage,
    width: 1200,
    height: 630,
    alt: `${SEO_CONFIG.siteName} logo`,
} as const;

export const MEDICAL_SERVICE_TAXONOMY: string[] = [
    'Plastic Surgery',
    'Aesthetic Medicine',
    'Aesthetic Gynecology',
    'Laryngology',
    'Orthopedics',
    'General Surgery',
];

interface MetadataInput {
    marketSlug: MarketSlug;
    pageType: CountryPageType;
}

function getPathForPage(marketSlug: MarketSlug, pageType: CountryPageType): string {
    const market = MARKET_CONFIG[marketSlug];

    if (pageType === 'landing') {
        return `/${market.slug}`;
    }

    return `/${market.slug}/${pageType}`;
}

function getPageLabel(pageType: CountryPageType, market: MarketConfig): string {
    if (pageType === 'landing') {
        return `${market.countryName} Medical Tourism`;
    }

    return `${market.countryName} ${pageType === 'procedures' ? 'Procedures' : 'Services'}`;
}

function buildAlternatesForPage(pageType: CountryPageType): Record<string, string> {
    return MARKET_ORDER.reduce<Record<string, string>>((accumulator, marketSlug) => {
        const market = MARKET_CONFIG[marketSlug];
        accumulator[market.languageTag] = absoluteMarketUrl(getPathForPage(marketSlug, pageType));
        return accumulator;
    }, {});
}

function absoluteMarketUrl(path: string): string {
    const siteUrl = getSiteUrlForLocale('en');
    return `${siteUrl}${path}`;
}

export function buildCountryPageMetadata({ marketSlug, pageType }: MetadataInput): Metadata {
    const market = MARKET_CONFIG[marketSlug];
    const path = getPathForPage(marketSlug, pageType);
    const canonical = absoluteMarketUrl(path);
    const pageLabel = getPageLabel(pageType, market);

    const title = `${pageLabel} | ${SEO_CONFIG.siteName}`;
    const description =
        pageType === 'landing'
            ? `${market.countryName} entry page for AMC medical tourism with regional pricing, provider network details, and legal disclosures.`
            : `${pageLabel} page with standardized AMC treatment taxonomy, localized pricing context, provider network, and regional legal information.`;

    return {
        title,
        description,
        keywords: [
            `${market.countryName.toLowerCase()} medical tourism`,
            `${market.countryName.toLowerCase()} cosmetic surgery`,
            `${market.countryName.toLowerCase()} plastic surgery abroad`,
            `${market.countryName.toLowerCase()} medical travel clinic`,
            ...MEDICAL_SERVICE_TAXONOMY.map(
                (item) => `${item.toLowerCase()} ${market.countryName.toLowerCase()}`
            ),
        ].join(', '),
        alternates: {
            canonical,
            languages: {
                ...buildAlternatesForPage(pageType),
                'x-default': absoluteMarketUrl('/international'),
            },
        },
        openGraph: {
            type: 'website',
            url: canonical,
            title,
            description,
            locale: market.languageTag.replace('-', '_'),
            siteName: SEO_CONFIG.siteName,
            images: [DEFAULT_SOCIAL_IMAGE],
        },
        twitter: {
            card: 'summary_large_image',
            title,
            description,
            images: [DEFAULT_SOCIAL_IMAGE.url],
        },
        other: {
            'geo.region': market.languageTag,
            'geo.placename': market.countryName,
            'medical-regulation': market.healthcareRegulation,
            'market-currency': market.currency,
            'market-legal-disclaimer': market.legalDisclaimer,
        },
    };
}

export function buildInternationalMetadata(): Metadata {
    const canonical = absoluteMarketUrl('/international');

    return {
        title: `International Medical Tourism | ${SEO_CONFIG.siteName}`,
        description:
            'Global entry point for AMC medical tourism with geo-targeted redirection and manual country selection for Poland, USA, Germany, and UK.',
        keywords:
            'international medical tourism, plastic surgery abroad, medical travel europe, poland surgery clinic, germany medical travel, uk medical tourism, usa surgery travel',
        alternates: {
            canonical,
            languages: {
                ...buildAlternatesForPage('landing'),
                'x-default': canonical,
            },
        },
        openGraph: {
            type: 'website',
            url: canonical,
            title: `International Medical Tourism | ${SEO_CONFIG.siteName}`,
            description:
                'Choose your market and access localized treatment, pricing, and legal guidance for cross-border care at AMC.',
            locale: 'en_US',
            siteName: SEO_CONFIG.siteName,
            images: [DEFAULT_SOCIAL_IMAGE],
        },
        twitter: {
            card: 'summary_large_image',
            title: `International Medical Tourism | ${SEO_CONFIG.siteName}`,
            description:
                'Global AMC route for country-specific medical tourism pages with geolocation-aware routing.',
            images: [DEFAULT_SOCIAL_IMAGE.url],
        },
    };
}

export function buildMarketBreadcrumbItems(marketSlug: MarketSlug, pageType: CountryPageType) {
    const market = MARKET_CONFIG[marketSlug];
    const siteUrl = getSiteUrlForLocale('en');
    const items: Array<{ name: string; url: string }> = [
        { name: 'International', url: `${siteUrl}/international` },
        { name: market.countryName, url: `${siteUrl}/${market.slug}` },
    ];

    if (pageType === 'procedures') {
        items.push({ name: 'Procedures', url: `${siteUrl}/${market.slug}/procedures` });
    }

    if (pageType === 'services') {
        items.push({ name: 'Services', url: `${siteUrl}/${market.slug}/services` });
    }

    return items;
}

export interface InternationalSitemapEntry {
    path: string;
    priority: string;
    changefreq: 'daily' | 'weekly' | 'monthly';
}

export function getInternationalSitemapEntries(): InternationalSitemapEntry[] {
    const entries: InternationalSitemapEntry[] = [
        { path: '/international', priority: '0.98', changefreq: 'daily' },
        {
            path: '/international-plastic-surgery-poland',
            priority: '0.97',
            changefreq: 'weekly',
        },
        { path: '/plastic-surgery-uk-patients', priority: '0.97', changefreq: 'weekly' },
        {
            path: '/plastic-surgery-germany-patients',
            priority: '0.97',
            changefreq: 'weekly',
        },
        { path: '/plastic-surgery-usa-patients', priority: '0.97', changefreq: 'weekly' },
    ];

    for (const marketSlug of MARKET_ORDER) {
        const market = MARKET_CONFIG[marketSlug];

        entries.push({ path: `/${market.slug}`, priority: '0.96', changefreq: 'daily' });
        entries.push({
            path: `/${market.slug}/procedures`,
            priority: '0.95',
            changefreq: 'weekly',
        });
        entries.push({ path: `/${market.slug}/services`, priority: '0.93', changefreq: 'weekly' });
    }

    return entries;
}

const GEO_COUNTRY_TO_MARKET: Record<string, MarketSlug> = {
    PL: 'poland',
    US: 'usa',
    DE: 'germany',
    GB: 'uk',
    UK: 'uk',
};

export function getMarketFromGeoCountry(countryCode: string | undefined): MarketSlug | null {
    if (!countryCode) {
        return null;
    }

    return GEO_COUNTRY_TO_MARKET[countryCode.toUpperCase()] ?? null;
}

export function isCountryMarketPath(pathname: string): boolean {
    if (pathname === '/international' || pathname.startsWith('/international/')) {
        return true;
    }

    const segments = pathname.split('/').filter(Boolean);
    if (segments.length === 0) {
        return false;
    }

    if (segments.length === 1 && COUNTRY_MARKET_ROOT_PAGES.has(segments[0])) {
        return true;
    }

    return MARKET_ORDER.some((marketSlug) => MARKET_CONFIG[marketSlug].slug === segments[0]);
}
