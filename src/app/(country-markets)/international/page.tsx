/* eslint-disable react-refresh/only-export-components */
import Link from 'next/link';
import type { Metadata } from 'next';
import { StructuredData } from '@/components/StructuredData';
import {
    buildInternationalMetadata,
    MARKET_ORDER,
    MARKET_CONFIG,
} from '@/lib/internationalMarkets';

export const revalidate = 1800;

export async function generateMetadata(): Promise<Metadata> {
    return buildInternationalMetadata();
}

export default function InternationalEntryPage() {
    return (
        <main className="mx-auto w-full max-w-5xl px-6 py-16 text-foreground">
            <StructuredData
                data={{
                    '@context': 'https://schema.org',
                    '@type': 'CollectionPage',
                    '@id': 'https://artmedicalcenter.com/international',
                    name: 'International Medical Tourism Entry',
                    description:
                        'Global country selector for AMC international patient journeys with geolocation-aware routing.',
                    hasPart: MARKET_ORDER.map((marketSlug) => ({
                        '@type': 'WebPage',
                        url: `https://artmedicalcenter.com/${MARKET_CONFIG[marketSlug].slug}`,
                        inLanguage: MARKET_CONFIG[marketSlug].languageTag,
                    })),
                }}
                testId="international-entry"
            />

            <h1 className="text-4xl font-semibold tracking-tight">International Medical Tourism</h1>
            <p className="mt-4 text-base leading-7 text-muted-foreground">
                Select your country route to access localized procedure, services, pricing context,
                provider network, and legal disclosure pages.
            </p>

            <div className="mt-10 grid gap-4 sm:grid-cols-2">
                {MARKET_ORDER.map((marketSlug) => {
                    const market = MARKET_CONFIG[marketSlug];

                    return (
                        <Link
                            key={market.slug}
                            href={`/${market.slug}`}
                            className="rounded-2xl border border-border/50 bg-background/60 p-5 transition-colors hover:bg-background"
                        >
                            <h2 className="text-xl font-semibold">{market.countryName}</h2>
                            <p className="mt-2 text-sm text-muted-foreground">
                                {market.languageTag} • {market.currency}
                            </p>
                            <p className="mt-2 text-sm text-muted-foreground">
                                {market.pricingLabel}
                            </p>
                        </Link>
                    );
                })}
            </div>
        </main>
    );
}
