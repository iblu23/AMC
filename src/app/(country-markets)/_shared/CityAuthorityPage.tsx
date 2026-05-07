import Link from 'next/link';
import { StructuredData } from '@/components/StructuredData';
import { buildBreadcrumbSchema } from '@/lib/medicalSchema';
import type { DbLocation } from '@/lib/geoAuthority';
import { SEO_CONFIG } from '@/lib/seoConfig';

interface CityAuthorityPageProps {
    location: DbLocation;
    countrySlug: string;
}

export function CityAuthorityPage({ location, countrySlug }: CityAuthorityPageProps) {
    const isClinicCountry = location.countryCode === SEO_CONFIG.clinic.address.addressCountry;
    const canonicalBase = `https://artmedicalcenter.com/${countrySlug}`;

    const breadcrumb = buildBreadcrumbSchema([
        { name: 'International', url: 'https://artmedicalcenter.com/international' },
        { name: location.country, url: canonicalBase },
        { name: location.name, url: `${canonicalBase}/${location.slug}` },
    ]);

    return (
        <main className="mx-auto w-full max-w-5xl px-6 py-16 text-foreground">
            <StructuredData
                data={breadcrumb}
                testId={`${countrySlug}-${location.slug}-breadcrumb`}
            />
            <StructuredData
                testId={`${countrySlug}-${location.slug}-city-schema`}
                data={{
                    '@context': 'https://schema.org',
                    '@type': 'MedicalWebPage',
                    '@id': `${canonicalBase}/${location.slug}#city-page`,
                    name: `${location.name} Plastic Surgery Travel Guide`,
                    url: `${canonicalBase}/${location.slug}`,
                    areaServed: {
                        '@type': 'City',
                        name: location.name,
                    },
                    provider: {
                        '@type': 'MedicalClinic',
                        name: SEO_CONFIG.clinic.name,
                        url: SEO_CONFIG.siteUrl,
                        ...(isClinicCountry
                            ? {
                                  address: {
                                      '@type': 'PostalAddress',
                                      streetAddress: SEO_CONFIG.clinic.address.streetAddress,
                                      addressLocality: SEO_CONFIG.clinic.address.addressLocality,
                                      postalCode: SEO_CONFIG.clinic.address.postalCode,
                                      addressCountry: SEO_CONFIG.clinic.address.addressCountry,
                                  },
                              }
                            : {}),
                    },
                }}
            />

            <h1 className="text-4xl font-semibold tracking-tight">{location.name}</h1>
            <p className="mt-4 text-base leading-7 text-muted-foreground">
                City-specific patient guidance for travel logistics, route planning, and procedure
                preparation from {location.name} to {SEO_CONFIG.clinic.address.addressLocality}.
                {location.distanceFromClinicKm
                    ? ` Distance: approximately ${location.distanceFromClinicKm} km.`
                    : ''}
            </p>

            {location.publicTransportInfo ? (
                <section className="mt-10 rounded-2xl border border-border/50 bg-background/60 p-6">
                    <h2 className="text-2xl font-semibold">Travel logistics</h2>
                    <p className="mt-4 text-sm text-muted-foreground">
                        {location.publicTransportInfo}
                    </p>
                </section>
            ) : null}

            {location.parkingInfo ? (
                <section className="mt-8 rounded-2xl border border-border/50 bg-background/60 p-6">
                    <h2 className="text-2xl font-semibold">Parking & local access</h2>
                    <p className="mt-4 text-sm text-muted-foreground">{location.parkingInfo}</p>
                </section>
            ) : null}

            {location.accommodationInfo ? (
                <section className="mt-8 rounded-2xl border border-border/50 bg-background/60 p-6">
                    <h2 className="text-2xl font-semibold">Accommodation</h2>
                    <p className="mt-4 text-sm text-muted-foreground">
                        {location.accommodationInfo}
                    </p>
                </section>
            ) : null}

            {location.nearbyLandmarks?.length ? (
                <section className="mt-8 rounded-2xl border border-border/50 bg-background/60 p-6">
                    <h2 className="text-2xl font-semibold">Nearby landmarks</h2>
                    <ul className="mt-4 space-y-2 text-sm text-muted-foreground">
                        {location.nearbyLandmarks.map((item) => (
                            <li key={item}>{item}</li>
                        ))}
                    </ul>
                </section>
            ) : null}

            <nav className="mt-8 flex flex-wrap gap-3 text-sm" aria-label="City linking cluster">
                <Link
                    href={`/${countrySlug}`}
                    className="rounded-full border border-border/40 px-4 py-2"
                >
                    {location.country} hub
                </Link>
                <Link href="/rezerwacja" className="rounded-full border border-border/40 px-4 py-2">
                    Booking page
                </Link>
            </nav>
        </main>
    );
}
