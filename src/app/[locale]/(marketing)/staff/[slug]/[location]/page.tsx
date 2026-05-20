import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { notFound } from 'next/navigation';
import {
    LocalSeoConsultationCta,
    LocalSeoFaqSection,
    LocalSeoGlassSurface,
    LocalSeoHero,
    LocalSeoPageShell,
    LocalSeoTestimonialsSection,
    getLocalSeoLabels,
} from '@/components/local-seo-landing';
import { LOCAL_SEO_PLUM, LOCAL_SEO_PLUM_MUTED } from '@/components/local-seo-landing/glassTokens';
import { generatePageMetadata } from '@/lib/generatePageMetadata';
import { toLocalePrefixedPath } from '@/lib/localePublicPaths';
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
    const labels = getLocalSeoLabels(locale);
    const displayTitle =
        data.contentLocation?.title_variant || `${data.staff.name} — ${data.location.name}`;

    const profileTitle =
        locale === 'pl' ? 'Profesjonalny profil' : locale === 'de' ? 'Berufsprofil' : 'Professional profile';
    const availabilityTitle =
        locale === 'pl'
            ? 'Dostępność w regionie'
            : locale === 'de'
              ? 'Verfügbarkeit in der Region'
              : 'Regional availability';
    const testimonialsTitle =
        locale === 'pl'
            ? `Opinie pacjentów z ${data.location.name}`
            : locale === 'de'
              ? `Patientenstimmen aus ${data.location.name}`
              : `Patient reviews from ${data.location.name}`;

    return (
        <LocalSeoPageShell>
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

            <LocalSeoHero
                title={displayTitle}
                subtitle={data.locationAwareBio}
                highlight={data.location.name}
                breadcrumbs={[
                    { label: labels.home, href: toLocalePrefixedPath('/', locale) },
                    { label: labels.staff, href: toLocalePrefixedPath('/team', locale) },
                    {
                        label: data.staff.name,
                        href: toLocalePrefixedPath(`/team/${data.staff.slug}`, locale),
                    },
                    { label: data.location.name },
                ]}
            />

            <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10 lg:space-y-12">
                <div className="grid md:grid-cols-2 gap-6">
                    <LocalSeoGlassSurface paddingClassName="p-5 sm:p-6">
                        <h2 className="text-xl font-semibold mb-3" style={{ color: LOCAL_SEO_PLUM }}>
                            {profileTitle}
                        </h2>
                        <p className="text-sm" style={{ color: LOCAL_SEO_PLUM_MUTED }}>
                            {data.staff.specialization || data.staff.title}
                        </p>
                        {data.staff.bio ? (
                            <p
                                className="mt-3 text-sm leading-relaxed"
                                style={{ color: LOCAL_SEO_PLUM_MUTED }}
                            >
                                {data.staff.bio}
                            </p>
                        ) : null}
                    </LocalSeoGlassSurface>

                    <LocalSeoGlassSurface paddingClassName="p-5 sm:p-6">
                        <h2 className="text-xl font-semibold mb-3" style={{ color: LOCAL_SEO_PLUM }}>
                            {availabilityTitle}
                        </h2>
                        {data.availability.length === 0 ? (
                            <p className="text-sm" style={{ color: LOCAL_SEO_PLUM_MUTED }}>
                                {locale === 'pl'
                                    ? 'Terminy ustalane indywidualnie.'
                                    : locale === 'de'
                                      ? 'Termine werden individuell vereinbart.'
                                      : 'Appointments are arranged individually.'}
                            </p>
                        ) : (
                            <ul className="mt-1 space-y-2 text-sm" style={{ color: LOCAL_SEO_PLUM_MUTED }}>
                                {data.availability.map((slot, index) => (
                                    <li key={`${slot.day_of_week}-${slot.start_time}-${index}`}>
                                        {dayNames[slot.day_of_week] || slot.day_of_week}:{' '}
                                        {slot.start_time} - {slot.end_time}
                                    </li>
                                ))}
                            </ul>
                        )}
                    </LocalSeoGlassSurface>
                </div>

                <LocalSeoTestimonialsSection
                    title={testimonialsTitle}
                    testimonials={data.testimonials.map((t) => ({
                        id: t.id,
                        content: t.content,
                        patientName: t.patient_name,
                        patientLocation: t.patient_location,
                    }))}
                />

                <LocalSeoFaqSection
                    title={`${labels.localFaq} — ${data.location.name}`}
                    faqs={data.faqs.map((faq) => ({
                        question: faq.question,
                        answer: faq.answer,
                    }))}
                />

                <LocalSeoConsultationCta
                    locale={locale}
                    description={
                        locale === 'pl'
                            ? `Pacjenci z ${data.location.name} mogą umówić konsultację telefonicznie lub online.`
                            : locale === 'de'
                              ? `Patienten aus ${data.location.name} können telefonisch oder online einen Beratungstermin vereinbaren.`
                              : `Patients from ${data.location.name} can book a consultation by phone or online.`
                    }
                />
            </div>
        </LocalSeoPageShell>
    );
}
