import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { notFound } from 'next/navigation';
import { generatePageMetadata } from '@/lib/generatePageMetadata';
import { extractLocalSeoOgOverride } from '@/lib/localSeoOg';
import {
    type LocationData,
    buildLocationBreadcrumbSchema,
    buildLocationLocalBusinessSchema,
    buildLocationReviewSchema,
    combineSchemas,
    generateJsonLdScript,
} from '@/lib/medicalSchema';
import { buildStaffJsonLd, extractStaffSchemaMarkup } from '@/lib/staffSeo';
import { monitorLocationCannibalization, validateSchemaCompleteness } from '@/lib/seoQuality';
import { getSiteUrlForLocale } from '@/lib/seoConfig';
import { serializeJsonLd } from '@/lib/jsonLd';
import { parseJsonLdSchemaMarkup } from '@/lib/schemaMarkup';
import { getStaffLocationIntersection } from '@/server/services/locationIntersectionService';

export const revalidate = 300;

const DAY_NAMES: Record<string, string[]> = {
    pl: ['Niedziela', 'Poniedziałek', 'Wtorek', 'Środa', 'Czwartek', 'Piątek', 'Sobota'],
    en: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
    de: ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'],
};

function toLocationData(location: {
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
    const data = await getStaffLocationIntersection(slug, location, locale);

    if (!data) {
        return generatePageMetadata({
            title: 'Specjalista',
            description: 'Profil specjalisty',
            canonical: `/staff/${slug}/${location}`,
            noIndex: true,
            locale,
        });
    }

    const title =
        data.contentLocation?.title_variant || `${data.staff.name} — ${data.location.name}`;
    const description =
        data.contentLocation?.description_variant ||
        data.staff.seo_description ||
        `${data.staff.name}${data.staff.specialization ? `, ${data.staff.specialization}` : ''} przyjmuje pacjentów z ${data.location.name}.`;

    const keywords = [
        data.staff.name,
        data.staff.specialization || '',
        data.location.name,
        data.location.country,
        ...(data.staff.seo_keywords || '')
            .split(',')
            .map((item) => item.trim())
            .filter(Boolean),
    ].filter(Boolean);

    const ogOverride = extractLocalSeoOgOverride(data.contentLocation?.schema_markup);

    const canonicalOverride = data.contentLocation?.canonical_url?.trim() || undefined;

    return generatePageMetadata({
        title,
        description,
        canonical: canonicalOverride || `/staff/${data.staff.slug}/${data.location.slug}`,
        keywords,
        image: ogOverride.imageUrl || data.staff.image_url || undefined,
        imageAlt: ogOverride.imageAlt || data.staff.image_alt || data.staff.name,
        locale,
        medical: {
            contentType: 'PhysicianProfile',
            reviewedBy: 'Art Medical Center Medical Team',
        },
    });
}

export default async function StaffLocationPage({
    params,
}: {
    params: Promise<{ locale: string; slug: string; location: string }>;
}) {
    const { locale, slug, location } = await params;
    const cspNonce = (await headers()).get('x-csp-nonce') ?? undefined;
    const data = await getStaffLocationIntersection(slug, location, locale);

    if (!data) {
        notFound();
    }

    void monitorLocationCannibalization('staff', data.staff.id);

    const siteUrl = getSiteUrlForLocale(locale);
    const locationData = toLocationData(data.location);

    const physicianSchema = {
        ...buildStaffJsonLd(
            {
                name: data.staff.name,
                title: data.staff.title,
                slug: data.staff.slug,
                canonicalUrl: `/staff/${data.staff.slug}/${data.location.slug}`,
                specialization: data.staff.specialization || undefined,
                specialties: data.staff.specialties || undefined,
                topSkills: data.staff.top_skills || undefined,
                bestProcedures: data.staff.best_procedures || undefined,
                achievements: data.staff.achievements || undefined,
                groupsClubs: data.staff.groups_clubs || undefined,
                bio: data.locationAwareBio,
                seoDescription: data.contentLocation?.description_variant || undefined,
                imageUrl: data.staff.image_url || undefined,
                imageAlt: data.staff.image_alt || undefined,
                email: data.staff.email || undefined,
                phone: data.staff.phone || undefined,
                seoKeywords: data.staff.seo_keywords || undefined,
                totalSurgeries: data.staff.total_surgeries || undefined,
                happyPatientsPercent: data.staff.happy_patients_percent || undefined,
                seoData: data.staff.seo_data,
            },
            siteUrl,
            'Art Medical Center'
        ),
        worksFor: {
            '@type': 'MedicalClinic',
            '@id': `${siteUrl}/locations/${data.location.slug}#medical-clinic`,
            name: `Art Medical Center — ${data.location.name}`,
            areaServed: {
                '@type': 'Place',
                name: data.location.name,
            },
        },
    };

    const schemas = [
        physicianSchema,
        buildLocationLocalBusinessSchema(locationData),
        buildLocationBreadcrumbSchema(
            [
                { name: 'Home', url: siteUrl },
                { name: 'Staff', url: `${siteUrl}/staff` },
                { name: data.staff.name, url: `${siteUrl}/staff/${data.staff.slug}` },
                {
                    name: data.location.name,
                    url: `${siteUrl}/staff/${data.staff.slug}/${data.location.slug}`,
                    locationSlug: data.location.slug,
                },
            ],
            locationData
        ),
        ...data.testimonials.slice(0, 2).map((testimonial) =>
            buildLocationReviewSchema(
                {
                    id: testimonial.id,
                    patientName: testimonial.patient_name,
                    patientLocation: testimonial.patient_location || data.location.name,
                    procedureName: testimonial.procedure_name || 'Consultation',
                    content: testimonial.content,
                    rating: testimonial.rating || 5,
                    datePublished:
                        testimonial.published_at || new Date().toISOString().slice(0, 10),
                    travelDistanceKm: testimonial.travel_distance_km || undefined,
                },
                locationData
            )
        ),
    ];

    validateSchemaCompleteness(schemas as Array<Record<string, unknown>>);

    const jsonLdScript = generateJsonLdScript(combineSchemas(schemas), cspNonce);
    const injectedSchemaMarkup = parseJsonLdSchemaMarkup(data.contentLocation?.schema_markup);
    const injectedStaffSchemaMarkup = parseJsonLdSchemaMarkup(
        extractStaffSchemaMarkup(data.staff.seo_data)
    );
    const dayNames = DAY_NAMES[(locale as 'pl' | 'en' | 'de') || 'pl'] || DAY_NAMES.pl;

    return (
        <div className="min-h-screen pt-28 pb-20">
            <div dangerouslySetInnerHTML={{ __html: jsonLdScript }} />
            {injectedSchemaMarkup ? (
                <script
                    nonce={cspNonce}
                    suppressHydrationWarning
                    type="application/ld+json"
                    dangerouslySetInnerHTML={{ __html: serializeJsonLd(injectedSchemaMarkup) }}
                />
            ) : null}
            {injectedStaffSchemaMarkup ? (
                <script
                    nonce={cspNonce}
                    suppressHydrationWarning
                    type="application/ld+json"
                    dangerouslySetInnerHTML={{ __html: serializeJsonLd(injectedStaffSchemaMarkup) }}
                />
            ) : null}
            <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
                <h1 className="text-3xl md:text-4xl font-semibold tracking-tight text-foreground">
                    {data.contentLocation?.title_variant ||
                        `${data.staff.name} — ${data.location.name}`}
                </h1>
                <p className="mt-4 text-foreground/80 leading-relaxed">{data.locationAwareBio}</p>

                <div className="mt-8 grid md:grid-cols-2 gap-6">
                    <div className="rounded-2xl border border-transparent p-5 bg-card">
                        <h2 className="text-xl font-semibold text-foreground">
                            Profesjonalny profil
                        </h2>
                        <p className="mt-3 text-foreground/75">
                            {data.staff.specialization || data.staff.title}
                        </p>
                        {data.staff.bio ? (
                            <p className="mt-3 text-foreground/80 leading-relaxed">
                                {data.staff.bio}
                            </p>
                        ) : null}
                    </div>

                    <div className="rounded-2xl border border-transparent p-5 bg-card">
                        <h2 className="text-xl font-semibold text-foreground">
                            Dostępność w regionie
                        </h2>
                        {data.availability.length === 0 ? (
                            <p className="mt-3 text-foreground/70">
                                Terminy ustalane indywidualnie.
                            </p>
                        ) : (
                            <ul className="mt-3 space-y-2 text-sm text-foreground/80">
                                {data.availability.map((slot, index) => (
                                    <li key={`${slot.day_of_week}-${slot.start_time}-${index}`}>
                                        {dayNames[slot.day_of_week] || slot.day_of_week}:{' '}
                                        {slot.start_time} - {slot.end_time}
                                    </li>
                                ))}
                            </ul>
                        )}
                    </div>
                </div>

                {data.testimonials.length > 0 ? (
                    <section className="mt-10">
                        <h2 className="text-2xl font-semibold text-foreground">
                            Opinie pacjentów z regionu
                        </h2>
                        <div className="mt-4 grid gap-4">
                            {data.testimonials.map((testimonial) => (
                                <article
                                    key={testimonial.id}
                                    className="rounded-2xl border border-transparent p-4 bg-card"
                                >
                                    <p className="text-foreground/85 leading-relaxed">
                                        {testimonial.content}
                                    </p>
                                    <p className="mt-2 text-sm text-foreground/65">
                                        {testimonial.patient_name}
                                        {testimonial.patient_location
                                            ? `, ${testimonial.patient_location}`
                                            : ''}
                                    </p>
                                </article>
                            ))}
                        </div>
                    </section>
                ) : null}

                {data.faqs.length > 0 ? (
                    <section className="mt-10">
                        <h2 className="text-2xl font-semibold text-foreground">
                            FAQ — {data.location.name}
                        </h2>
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

                <section className="mt-10 rounded-2xl border border-transparent p-6 bg-card">
                    <h2 className="text-xl font-semibold text-foreground">Lokalny kontakt</h2>
                    <p className="mt-2 text-foreground/75">
                        Pacjenci z {data.location.name} mogą umówić konsultację telefonicznie:{' '}
                        <a href="tel:+48918202020" className="underline">
                            +48 91 820 20 20
                        </a>
                    </p>
                </section>
            </section>
        </div>
    );
}
