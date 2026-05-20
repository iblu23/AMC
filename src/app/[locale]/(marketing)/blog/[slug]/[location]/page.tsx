import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { notFound } from 'next/navigation';
import { generatePageMetadata } from '@/lib/generatePageMetadata';
import { extractLocalSeoOgOverride } from '@/lib/localSeoOg';
import {
    type LocationData,
    buildLocationArticleSchema,
    buildLocationBreadcrumbSchema,
    buildLocationLocalBusinessSchema,
    combineSchemas,
    generateJsonLdScript,
} from '@/lib/medicalSchema';
import { monitorLocationCannibalization, validateSchemaCompleteness } from '@/lib/seoQuality';
import { getSiteUrlForLocale } from '@/lib/seoConfig';
import { parseJsonLdSchemaMarkup } from '@/lib/schemaMarkup';
import { getBlogLocationIntersection } from '@/server/services/locationIntersectionService';

export const revalidate = 300;

function mapLocationData(location: {
    id: number;
    name: string;
    slug: string;
    type: 'city' | 'region' | 'country' | 'metro_area' | 'district';
    country: string;
    country_code: string;
    region: string | null;
    region_code: string | null;
    distance_from_clinic_km: number | null;
    parking_info: string | null;
    public_transport_info: string | null;
    accommodation_info: string | null;
    nearby_landmarks: string[] | null;
}): LocationData {
    return {
        id: location.id,
        name: location.name,
        slug: location.slug,
        type: location.type,
        country: location.country,
        countryCode: location.country_code,
        region: location.region || undefined,
        regionCode: location.region_code || undefined,
        distanceFromClinicKm: location.distance_from_clinic_km || undefined,
        parkingInfo: location.parking_info || undefined,
        publicTransportInfo: location.public_transport_info || undefined,
        accommodationInfo: location.accommodation_info || undefined,
        nearbyLandmarks: location.nearby_landmarks || undefined,
    };
}

export async function generateMetadata({
    params,
}: {
    params: Promise<{ locale: string; slug: string; location: string }>;
}): Promise<Metadata> {
    const { locale, slug, location } = await params;
    const data = await getBlogLocationIntersection(slug, location, locale);

    if (!data) {
        return generatePageMetadata({
            title: 'Blog',
            description: 'Artykuł medyczny',
            canonical: `/blog/${slug}/${location}`,
            noIndex: true,
            locale,
        });
    }

    const title =
        data.contentLocation.title_variant || `${data.article.title} — ${data.location.name}`;
    const description =
        data.contentLocation.description_variant ||
        data.article.excerpt ||
        `Artykuł medyczny dla pacjentów z ${data.location.name}.`;

    const ogOverride = extractLocalSeoOgOverride(data.contentLocation?.schema_markup);

    const canonicalOverride = data.contentLocation?.canonical_url?.trim() || undefined;

    return generatePageMetadata({
        title,
        description,
        canonical: canonicalOverride || `/blog/${data.article.slug}/${data.location.slug}`,
        keywords: [data.location.name, data.location.country, 'medical blog', 'Art Medical Center'],
        image: ogOverride.imageUrl || data.article.image_url || undefined,
        imageAlt: ogOverride.imageAlt || data.article.image_alt || data.article.title,
        type: 'article',
        locale,
        medical: {
            contentType: 'MedicalArticle',
            reviewedBy: 'Art Medical Center Medical Team',
        },
    });
}

export default async function BlogLocationPage({
    params,
}: {
    params: Promise<{ locale: string; slug: string; location: string }>;
}) {
    const { locale, slug, location } = await params;
    const cspNonce = (await headers()).get('x-csp-nonce') ?? undefined;
    const data = await getBlogLocationIntersection(slug, location, locale);

    if (!data) {
        notFound();
    }

    void monitorLocationCannibalization('news', data.article.id);

    const siteUrl = getSiteUrlForLocale(locale);
    const locationData = mapLocationData(data.location);

    const schemas = [
        buildLocationArticleSchema({
            title: data.article.title,
            description: data.article.excerpt || data.localizedIntro,
            slug: data.article.slug,
            publishedDate: data.article.published_at || new Date().toISOString(),
            modifiedDate: data.article.published_at || new Date().toISOString(),
            image: data.article.image_url || undefined,
            authorName: 'Art Medical Center Medical Team',
            reviewerName: 'Art Medical Center Medical Team',
            keywords: [data.location.name, data.location.country, 'medical article'],
            location: locationData,
            speakableSections: ['.article-intro', '.location-cta'],
        }),
        buildLocationLocalBusinessSchema(locationData),
        buildLocationBreadcrumbSchema(
            [
                { name: 'Home', url: siteUrl },
                { name: 'Blog', url: `${siteUrl}/blog` },
                { name: data.article.title, url: `${siteUrl}/blog/${data.article.slug}` },
                {
                    name: data.location.name,
                    url: `${siteUrl}/blog/${data.article.slug}/${data.location.slug}`,
                    locationSlug: data.location.slug,
                },
            ],
            locationData
        ),
    ];

    validateSchemaCompleteness(schemas as Array<Record<string, unknown>>);

    const jsonLdScript = generateJsonLdScript(combineSchemas(schemas), cspNonce);
    const injectedSchemaMarkup = parseJsonLdSchemaMarkup(data.contentLocation?.schema_markup);

    return (
        <div className="min-h-screen pt-28 pb-20">
            <div dangerouslySetInnerHTML={{ __html: jsonLdScript }} />
            {injectedSchemaMarkup ? (
                <script
                    nonce={cspNonce}
                    suppressHydrationWarning
                    type="application/ld+json"
                    dangerouslySetInnerHTML={{ __html: JSON.stringify(injectedSchemaMarkup) }}
                />
            ) : null}
            <article className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
                <h1 className="text-3xl md:text-4xl font-semibold tracking-tight text-foreground">
                    {data.contentLocation.title_variant ||
                        `${data.article.title} — ${data.location.name}`}
                </h1>
                <p className="article-intro mt-5 text-foreground/80 leading-relaxed">
                    {data.localizedIntro}
                </p>

                <div className="mt-8 whitespace-pre-line leading-relaxed text-foreground/85">
                    {data.article.content}
                </div>

                <section className="location-cta mt-10 rounded-2xl border border-transparent bg-card p-6">
                    <h2 className="text-xl font-semibold text-foreground">
                        Konsultacje dla pacjentów z {data.location.name}
                    </h2>
                    <p className="mt-3 text-foreground/75">
                        Skontaktuj się z zespołem Art Medical Center, aby omówić temat artykułu w
                        kontekście indywidualnego planu leczenia.
                    </p>
                    <p className="mt-2 text-foreground/75">
                        Telefon:{' '}
                        <a className="underline" href="tel:+48918202020">
                            +48 91 820 20 20
                        </a>
                    </p>
                    {data.location.distance_from_clinic_km ? (
                        <p className="mt-2 text-sm text-foreground/65">
                            Średnia odległość od kliniki: {data.location.distance_from_clinic_km}{' '}
                            km.
                        </p>
                    ) : null}
                </section>

                {data.faqs.length > 0 ? (
                    <section className="mt-10">
                        <h2 className="text-2xl font-semibold text-foreground">Lokalne FAQ</h2>
                        <div className="mt-4 space-y-3">
                            {data.faqs.map((faq, index) => (
                                <details
                                    key={`${faq.question}-${index}`}
                                    className="rounded-xl border border-transparent p-4 bg-card"
                                >
                                    <summary className="cursor-pointer font-medium text-foreground">
                                        {faq.question}
                                    </summary>
                                    <p className="mt-2 text-foreground/80">{faq.answer}</p>
                                </details>
                            ))}
                        </div>
                    </section>
                ) : null}
            </article>
        </div>
    );
}
