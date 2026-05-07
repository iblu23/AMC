import Link from 'next/link';
import { StructuredData } from '@/components/StructuredData';
import { buildBreadcrumbSchema } from '@/lib/medicalSchema';
import type { DbLocation } from '@/lib/geoAuthority';

interface CountryHubAuthorityPageProps {
    countrySlug: string;
    countryName: string;
    cities: DbLocation[];
}

export function CountryHubAuthorityPage({
    countrySlug,
    countryName,
    cities,
}: CountryHubAuthorityPageProps) {
    const breadcrumb = buildBreadcrumbSchema([
        { name: 'International', url: 'https://artmedicalcenter.com/international' },
        { name: countryName, url: `https://artmedicalcenter.com/${countrySlug}` },
    ]);

    return (
        <main className="mx-auto w-full max-w-5xl px-6 py-16 text-foreground">
            <StructuredData data={breadcrumb} testId={`${countrySlug}-breadcrumb`} />
            <StructuredData
                testId={`${countrySlug}-country-schema`}
                data={{
                    '@context': 'https://schema.org',
                    '@type': 'MedicalBusiness',
                    '@id': `https://artmedicalcenter.com/${countrySlug}#medical-business`,
                    name: 'Art Medical Center',
                    url: `https://artmedicalcenter.com/${countrySlug}`,
                    areaServed: {
                        '@type': 'Country',
                        name: countryName,
                    },
                    medicalSpecialty: ['Plastic Surgery', 'Aesthetic Medicine'],
                }}
            />

            <h1 className="text-4xl font-semibold tracking-tight">{countryName}</h1>
            <p className="mt-4 text-base leading-7 text-muted-foreground">
                International patient information for patients travelling from {countryName} for
                plastic surgery at Art Medical Center in Szczecin, Poland.
            </p>

            {cities.length > 0 ? (
                <section className="mt-10 rounded-2xl border border-border/50 bg-background/60 p-6">
                    <h2 className="text-2xl font-semibold">City Coverage</h2>
                    <div className="mt-4 flex flex-wrap gap-3 text-sm">
                        {cities.map((city) => (
                            <Link
                                key={city.slug}
                                href={`/${countrySlug}/${city.slug}`}
                                className="rounded-full border border-border/40 px-4 py-2"
                            >
                                {city.name}
                            </Link>
                        ))}
                    </div>
                </section>
            ) : null}

            <nav className="mt-8 flex flex-wrap gap-3 text-sm" aria-label="Country navigation">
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
