import Link from 'next/link';
import { StructuredData } from '@/components/StructuredData';
import { buildBreadcrumbSchema } from '@/lib/medicalSchema';
import { COUNTRY_HUBS, type CountrySlug } from '@/lib/geoAuthority';

interface CountryHubAuthorityPageProps {
    country: CountrySlug;
}

export function CountryHubAuthorityPage({ country }: CountryHubAuthorityPageProps) {
    const hub = COUNTRY_HUBS[country];

    const headingByCountry: Record<CountrySlug, string> = {
        germany: 'Plastic Surgery in Poland for Germans',
        uk: 'Plastic Surgery Abroad from UK',
        usa: 'US Plastic Surgery Cost vs Europe',
        poland: 'Luxury Plastic Surgery Poland',
    };

    const breadcrumb = buildBreadcrumbSchema([
        { name: 'International', url: 'https://artmedicalcenter.com/international' },
        { name: hub.countryName, url: `https://artmedicalcenter.com/${hub.slug}` },
    ]);

    return (
        <main className="mx-auto w-full max-w-5xl px-6 py-16 text-foreground">
            <StructuredData data={breadcrumb} testId={`${hub.slug}-breadcrumb`} />
            <StructuredData
                testId={`${hub.slug}-country-schema`}
                data={{
                    '@context': 'https://schema.org',
                    '@type': 'MedicalBusiness',
                    '@id': `https://artmedicalcenter.com/${hub.slug}#medical-business`,
                    name: 'Art Medical Center',
                    url: `https://artmedicalcenter.com/${hub.slug}`,
                    inLanguage: hub.languageTag,
                    areaServed: {
                        '@type': 'Country',
                        name: hub.countryName,
                    },
                    medicalSpecialty: ['Plastic Surgery', 'Aesthetic Medicine'],
                    makesOffer: hub.procedureLinks.map((item) => ({
                        '@type': 'Offer',
                        itemOffered: {
                            '@type': 'MedicalProcedure',
                            name: item.name,
                            url: `https://artmedicalcenter.com/${item.slug}`,
                        },
                    })),
                }}
            />

            <h1 className="text-4xl font-semibold tracking-tight">{headingByCountry[country]}</h1>
            <p className="mt-4 text-base leading-7 text-muted-foreground">{hub.introduction}</p>

            <section className="mt-10 rounded-2xl border border-border/50 bg-background/60 p-6">
                <h2 className="text-2xl font-semibold">Primary Search Targets</h2>
                <ul className="mt-4 space-y-2 text-sm text-muted-foreground">
                    {hub.targetKeywords.map((keyword) => (
                        <li key={keyword}>{keyword}</li>
                    ))}
                </ul>
            </section>

            <section className="mt-8 rounded-2xl border border-border/50 bg-background/60 p-6">
                <h2 className="text-2xl font-semibold">City Coverage</h2>
                <p className="mt-3 text-sm text-muted-foreground">
                    Focus cities: {hub.cityMentions.join(', ')}
                </p>
                <div className="mt-4 flex flex-wrap gap-3 text-sm">
                    {hub.cityLinks.map((city) => (
                        <Link
                            key={city.slug}
                            href={`/${hub.slug}/${city.slug}`}
                            className="rounded-full border border-border/40 px-4 py-2"
                        >
                            {city.name}
                        </Link>
                    ))}
                </div>
            </section>

            <section className="mt-8 rounded-2xl border border-border/50 bg-background/60 p-6">
                <h2 className="text-2xl font-semibold">Procedure Authority Links</h2>
                <div className="mt-4 flex flex-wrap gap-3 text-sm">
                    {hub.procedureLinks.map((procedure) => (
                        <Link
                            key={procedure.slug}
                            href={`/${procedure.slug}`}
                            className="rounded-full border border-border/40 px-4 py-2"
                        >
                            {procedure.name}
                        </Link>
                    ))}
                </div>
            </section>

            <section className="mt-8 rounded-2xl border border-border/50 bg-background/60 p-6">
                <h2 className="text-2xl font-semibold">Comparison Pages</h2>
                <div className="mt-4 flex flex-wrap gap-3 text-sm">
                    {hub.comparisonLinks.map((comparison) => (
                        <Link
                            key={comparison.slug}
                            href={`/${comparison.slug}`}
                            className="rounded-full border border-border/40 px-4 py-2"
                        >
                            {comparison.name}
                        </Link>
                    ))}
                </div>
            </section>

            {hub.trustSignals?.length ? (
                <section className="mt-8 rounded-2xl border border-border/50 bg-background/60 p-6">
                    <h2 className="text-2xl font-semibold">Trust & Safety Signals</h2>
                    <ul className="mt-4 space-y-2 text-sm text-muted-foreground">
                        {hub.trustSignals.map((signal) => (
                            <li key={signal}>{signal}</li>
                        ))}
                    </ul>
                </section>
            ) : null}

            {hub.conversionSteps?.length ? (
                <section className="mt-8 rounded-2xl border border-border/50 bg-background/60 p-6">
                    <h2 className="text-2xl font-semibold">Patient Pathway</h2>
                    <ol className="mt-4 space-y-2 text-sm text-muted-foreground">
                        {hub.conversionSteps.map((step) => (
                            <li key={step}>{step}</li>
                        ))}
                    </ol>
                </section>
            ) : null}

            <nav className="mt-8 flex flex-wrap gap-3 text-sm" aria-label="Country navigation">
                {hub.cityLinks.length ? (
                    <Link
                        href={`/${hub.slug}/${hub.cityLinks[0].slug}`}
                        className="rounded-full border border-border/40 px-4 py-2"
                    >
                        Start with {hub.cityLinks[0].name}
                    </Link>
                ) : null}
                <Link
                    href="/international"
                    className="rounded-full border border-border/40 px-4 py-2"
                >
                    International entry
                </Link>
                <Link href="/rezerwacja" className="rounded-full border border-border/40 px-4 py-2">
                    Booking
                </Link>
            </nav>
        </main>
    );
}
