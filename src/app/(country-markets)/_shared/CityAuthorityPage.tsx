import Link from 'next/link';
import { notFound } from 'next/navigation';
import { StructuredData } from '@/components/StructuredData';
import { buildFAQSchema, buildBreadcrumbSchema } from '@/lib/medicalSchema';
import { COUNTRY_HUBS, getCityConfig } from '@/lib/geoAuthority';
import { SEO_CONFIG } from '@/lib/seoConfig';

interface CityAuthorityPageProps {
    country: string;
    city: string;
}

export function CityAuthorityPage({ country, city }: CityAuthorityPageProps) {
    const cityConfig = getCityConfig(country, city);
    if (!cityConfig) {
        notFound();
    }

    const hub = COUNTRY_HUBS[cityConfig.countrySlug];
    const isPolandCity = cityConfig.countrySlug === 'poland';

    const breadcrumb = buildBreadcrumbSchema([
        { name: 'International', url: 'https://artmedicalcenter.com/international' },
        { name: hub.countryName, url: `https://artmedicalcenter.com/${hub.slug}` },
        {
            name: cityConfig.cityName,
            url: `https://artmedicalcenter.com/${hub.slug}/${cityConfig.slug}`,
        },
    ]);

    return (
        <main className="mx-auto w-full max-w-5xl px-6 py-16 text-foreground">
            <StructuredData
                data={breadcrumb}
                testId={`${hub.slug}-${cityConfig.slug}-breadcrumb`}
            />
            <StructuredData
                testId={`${hub.slug}-${cityConfig.slug}-city-schema`}
                data={{
                    '@context': 'https://schema.org',
                    '@type': 'MedicalWebPage',
                    '@id': `https://artmedicalcenter.com/${hub.slug}/${cityConfig.slug}#city-page`,
                    name: `${cityConfig.cityName} Plastic Surgery Travel Guide`,
                    inLanguage: hub.languageTag,
                    url: `https://artmedicalcenter.com/${hub.slug}/${cityConfig.slug}`,
                    areaServed: {
                        '@type': 'City',
                        name: cityConfig.cityName,
                    },
                    provider: {
                        '@type': 'MedicalClinic',
                        name: SEO_CONFIG.clinic.name,
                        url: SEO_CONFIG.siteUrl,
                        ...(isPolandCity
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
            <StructuredData
                data={buildFAQSchema(cityConfig.faq)}
                testId={`${hub.slug}-${cityConfig.slug}-faq`}
            />

            <h1 className="text-4xl font-semibold tracking-tight">{cityConfig.cityName}</h1>
            <p className="mt-4 text-base leading-7 text-muted-foreground">
                City-specific patient guidance for travel logistics, route planning, and procedure
                preparation from {cityConfig.cityName} to Szczecin.
            </p>

            <section className="mt-10 rounded-2xl border border-border/50 bg-background/60 p-6">
                <h2 className="text-2xl font-semibold">Travel logistics</h2>
                <ul className="mt-4 space-y-2 text-sm text-muted-foreground">
                    {cityConfig.travelLogistics.map((item) => (
                        <li key={item}>{item}</li>
                    ))}
                </ul>
            </section>

            <section className="mt-8 rounded-2xl border border-border/50 bg-background/60 p-6">
                <h2 className="text-2xl font-semibold">Airport routes</h2>
                <ul className="mt-4 space-y-2 text-sm text-muted-foreground">
                    {cityConfig.airportRoutes.map((item) => (
                        <li key={item}>{item}</li>
                    ))}
                </ul>
            </section>

            <section className="mt-8 rounded-2xl border border-border/50 bg-background/60 p-6">
                <h2 className="text-2xl font-semibold">Cost comparison context</h2>
                <ul className="mt-4 space-y-2 text-sm text-muted-foreground">
                    {cityConfig.costComparison.map((item) => (
                        <li key={item}>{item}</li>
                    ))}
                </ul>
            </section>

            <section className="mt-8 rounded-2xl border border-border/50 bg-background/60 p-6">
                <h2 className="text-2xl font-semibold">Geo testimonials</h2>
                <ul className="mt-4 space-y-2 text-sm text-muted-foreground">
                    {cityConfig.geoTestimonials.map((item) => (
                        <li key={item}>{item}</li>
                    ))}
                </ul>
            </section>

            <section className="mt-8 rounded-2xl border border-border/50 bg-background/60 p-6">
                <h2 className="text-2xl font-semibold">FAQ for {cityConfig.cityName}</h2>
                <div className="mt-4 space-y-4 text-sm text-muted-foreground">
                    {cityConfig.faq.map((item) => (
                        <div key={item.question}>
                            <h3 className="font-semibold text-foreground">{item.question}</h3>
                            <p className="mt-1">{item.answer}</p>
                        </div>
                    ))}
                </div>
            </section>

            {cityConfig.bookingPathway?.length ? (
                <section className="mt-8 rounded-2xl border border-border/50 bg-background/60 p-6">
                    <h2 className="text-2xl font-semibold">
                        Booking pathway from {cityConfig.cityName}
                    </h2>
                    <ol className="mt-4 space-y-2 text-sm text-muted-foreground">
                        {cityConfig.bookingPathway.map((step) => (
                            <li key={step}>{step}</li>
                        ))}
                    </ol>
                </section>
            ) : null}

            <nav className="mt-8 flex flex-wrap gap-3 text-sm" aria-label="City linking cluster">
                <Link
                    href={`/${hub.slug}`}
                    className="rounded-full border border-border/40 px-4 py-2"
                >
                    {hub.countryName} hub
                </Link>
                {hub.procedureLinks.map((procedure) => (
                    <Link
                        key={procedure.slug}
                        href={`/${procedure.slug}`}
                        className="rounded-full border border-border/40 px-4 py-2"
                    >
                        {procedure.name}
                    </Link>
                ))}
                <Link href="/rezerwacja" className="rounded-full border border-border/40 px-4 py-2">
                    Booking page
                </Link>
            </nav>
        </main>
    );
}
