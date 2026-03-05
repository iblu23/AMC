import Link from 'next/link';
import { StructuredData } from '@/components/StructuredData';
import { buildBreadcrumbSchema } from '@/lib/medicalSchema';
import {
    MARKET_CONFIG,
    MEDICAL_SERVICE_TAXONOMY,
    type CountryPageType,
    type MarketSlug,
    buildMarketBreadcrumbItems,
} from '@/lib/internationalMarkets';

interface CountryMarketPageProps {
    marketSlug: MarketSlug;
    pageType: CountryPageType;
}

function getHeading(marketSlug: MarketSlug, pageType: CountryPageType): string {
    const market = MARKET_CONFIG[marketSlug];

    if (pageType === 'landing') {
        return `${market.countryName} Medical Tourism Hub`;
    }

    return `${market.countryName} ${pageType === 'procedures' ? 'Procedures' : 'Services'}`;
}

function getSummary(marketSlug: MarketSlug, pageType: CountryPageType): string {
    const market = MARKET_CONFIG[marketSlug];

    if (pageType === 'landing') {
        return `Country-level entry page for ${market.countryName} with the same AMC medical service taxonomy, region-specific pricing context, provider network details, and legal disclosures.`;
    }

    return `${pageType === 'procedures' ? 'Procedure' : 'Service'} catalog for ${market.countryName} using the consistent AMC taxonomy and localized operational guidance.`;
}

export function CountryMarketPage({ marketSlug, pageType }: CountryMarketPageProps) {
    const market = MARKET_CONFIG[marketSlug];
    const breadcrumbItems = buildMarketBreadcrumbItems(marketSlug, pageType);

    return (
        <main className="mx-auto w-full max-w-5xl px-6 py-16 text-foreground">
            <StructuredData
                data={buildBreadcrumbSchema(breadcrumbItems)}
                testId="market-breadcrumb"
            />
            <StructuredData
                data={{
                    '@context': 'https://schema.org',
                    '@type': 'MedicalWebPage',
                    '@id': `https://artmedicalcenter.com/${market.slug}${pageType === 'landing' ? '' : `/${pageType}`}`,
                    name: getHeading(marketSlug, pageType),
                    inLanguage: market.languageTag,
                    audience: {
                        '@type': 'MedicalAudience',
                        audienceType: `${market.countryName} patients`,
                    },
                    areaServed: {
                        '@type': 'Country',
                        name: market.countryName,
                    },
                    about: MEDICAL_SERVICE_TAXONOMY.map((service) => ({
                        '@type': 'MedicalSpecialty',
                        name: service,
                    })),
                    isPartOf: {
                        '@type': 'WebSite',
                        name: 'Art Medical Center',
                        url: 'https://artmedicalcenter.com',
                    },
                    conditionsOfAccess: market.healthcareRegulation,
                }}
                testId="market-medical-webpage"
            />

            <h1 className="text-4xl font-semibold tracking-tight">
                {getHeading(marketSlug, pageType)}
            </h1>
            <p className="mt-4 text-base leading-7 text-muted-foreground">
                {getSummary(marketSlug, pageType)}
            </p>

            <section className="mt-10 rounded-2xl border border-border/50 bg-background/60 p-6">
                <h2 className="text-2xl font-semibold">Medical Service Taxonomy</h2>
                <ul className="mt-4 grid gap-2 sm:grid-cols-2">
                    {MEDICAL_SERVICE_TAXONOMY.map((service) => (
                        <li
                            key={service}
                            className="rounded-lg border border-border/40 px-3 py-2 text-sm"
                        >
                            {service}
                        </li>
                    ))}
                </ul>
            </section>

            <section className="mt-8 rounded-2xl border border-border/50 bg-background/60 p-6">
                <h2 className="text-2xl font-semibold">Regional Operations</h2>
                <ul className="mt-4 space-y-3 text-sm text-muted-foreground">
                    <li>
                        <strong className="text-foreground">Pricing context:</strong>{' '}
                        {market.pricingLabel}
                    </li>
                    <li>
                        <strong className="text-foreground">Provider network:</strong>{' '}
                        {market.providerNetwork}
                    </li>
                    <li>
                        <strong className="text-foreground">Regulatory alignment:</strong>{' '}
                        {market.healthcareRegulation}
                    </li>
                    <li>
                        <strong className="text-foreground">Legal disclaimer:</strong>{' '}
                        {market.legalDisclaimer}
                    </li>
                </ul>
            </section>

            <nav className="mt-8 flex flex-wrap gap-3 text-sm" aria-label="Country routing">
                <Link
                    href={`/${market.slug}`}
                    className="rounded-full border border-border/40 px-4 py-2"
                >
                    Country hub
                </Link>
                <Link
                    href={`/${market.slug}/procedures`}
                    className="rounded-full border border-border/40 px-4 py-2"
                >
                    Procedures
                </Link>
                <Link
                    href={`/${market.slug}/services`}
                    className="rounded-full border border-border/40 px-4 py-2"
                >
                    Services
                </Link>
                <Link
                    href="/international?select=1"
                    className="rounded-full border border-border/40 px-4 py-2"
                >
                    Change country
                </Link>
            </nav>
        </main>
    );
}
