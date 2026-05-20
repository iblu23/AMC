import type { Metadata } from 'next';
import Link from 'next/link';
import { headers } from 'next/headers';
import { notFound } from 'next/navigation';
import {
    LocalSeoConsultationCta,
    LocalSeoFaqSection,
    LocalSeoGlassSurface,
    LocalSeoHero,
    LocalSeoLocationGrid,
    LocalSeoMedicalDisclaimer,
    LocalSeoParagraphText,
    LocalSeoPageShell,
    LocalSeoTestimonialsSection,
    getLocalSeoLabels,
} from '@/components/local-seo-landing';
import { LOCAL_SEO_PLUM, LOCAL_SEO_PLUM_MUTED } from '@/components/local-seo-landing/glassTokens';
import { generatePageMetadata } from '@/lib/generatePageMetadata';
import { extractLocalSeoOgOverride } from '@/lib/localSeoOg';
import {
    type LocationData,
    buildLocationAwareProcedureSchema,
    buildLocationBreadcrumbSchema,
    buildLocationLocalBusinessSchema,
    buildLocationReviewSchema,
    combineSchemas,
    generateJsonLdScript,
} from '@/lib/medicalSchema';
import { buildStaffJsonLd } from '@/lib/staffSeo';
import { parseJsonLdSchemaMarkup } from '@/lib/schemaMarkup';
import { sanitizeRichHtml } from '@/lib/security/html';
import { buildLocalizedAbsoluteUrl, toLocalePrefixedPath } from '@/lib/localePublicPaths';
import { SEO_CONFIG, getSiteUrlForLocale, type ProcedureCategory } from '@/lib/seoConfig';
import { getDoctorProcedureLandingPage } from '@/server/services/locationIntersectionService';

export const revalidate = 300;

const VALID_PROCEDURE_CATEGORIES = new Set([
    'chirurgia-plastyczna-cialo',
    'chirurgia-plastyczna-piersi',
    'chirurgia-plastyczna-twarz',
    'ginekologia-estetyczna',
    'medycyna-estetyczna-iniekcje',
    'medycyna-estetyczna-zabiegi',
    'laryngologia',
    'ortopedia',
    'chirurgia-ogolna',
] as const);

function getProcedureCategory(category: string | null): ProcedureCategory {
    if (category && VALID_PROCEDURE_CATEGORIES.has(category as ProcedureCategory)) {
        return category as ProcedureCategory;
    }
    return 'chirurgia-plastyczna-twarz';
}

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
    params: Promise<{ locale: string; slug: string; doctorProcedure: string }>;
}): Promise<Metadata> {
    const { locale, slug, doctorProcedure } = await params;
    const data = await getDoctorProcedureLandingPage(slug, doctorProcedure, locale);

    if (!data) {
        return generatePageMetadata({
            title: 'Not Found',
            description: 'Page not found',
            canonical: `/locations/${slug}/${doctorProcedure}`,
            locale,
            noIndex: true,
        });
    }

    const { landing, location, staffProfile, procedure } = data;
    const ogOverride = extractLocalSeoOgOverride(landing.schema_markup);

    const title =
        landing.title_variant ||
        `${staffProfile.name} — ${procedure.name} — ${location.name}`;
    const description =
        landing.description_variant ||
        procedure.description ||
        `${staffProfile.name} przeprowadza zabieg ${procedure.name} dla pacjentów z ${location.name}.`;

    const keywords = [
        staffProfile.name,
        procedure.name,
        location.name,
        location.country,
        ...(landing.focus_keywords || '')
            .split(',')
            .map((k) => k.trim())
            .filter(Boolean),
    ].filter(Boolean);

    return generatePageMetadata({
        title,
        description,
        canonical:
            landing.canonical_url || `/locations/${location.slug}/${landing.page_slug}`,
        keywords,
        image: ogOverride.imageUrl || staffProfile.image_url || procedure.image_url || undefined,
        imageAlt:
            ogOverride.imageAlt ||
            `${staffProfile.name} — ${procedure.name} — ${location.name}`,
        locale,
        medical: {
            contentType: 'MedicalProcedure',
            reviewedBy: 'Art Medical Center Medical Team',
        },
    });
}

export default async function DoctorProcedureLocationPage({
    params,
}: {
    params: Promise<{ locale: string; slug: string; doctorProcedure: string }>;
}) {
    const { locale, slug, doctorProcedure } = await params;
    const cspNonce = (await headers()).get('x-csp-nonce') ?? undefined;
    const data = await getDoctorProcedureLandingPage(slug, doctorProcedure, locale);

    if (!data) {
        notFound();
    }

    const { landing, location, staffProfile, procedure, faqs, testimonials, linkedNews, displayBio } =
        data;

    const siteUrl = getSiteUrlForLocale(locale);
    const locationData = toLocationData(location);

    const canonicalUrl =
        landing.canonical_url?.trim() ||
        buildLocalizedAbsoluteUrl(`/locations/${location.slug}/${landing.page_slug}`, locale);

    const procedureData = {
        id: procedure.id.toString(),
        slug: procedure.slug,
        name: procedure.name,
        nameEn: procedure.name,
        category: getProcedureCategory(procedure.category),
        description: procedure.description || '',
        preparation: procedure.preparations || undefined,
        followUp: procedure.recovery_time || undefined,
        risks: procedure.contraindications ? [procedure.contraindications] : undefined,
        keywords: procedure.seo_keywords
            ? procedure.seo_keywords.split(',').map((k) => k.trim())
            : [],
        image: procedure.image_url || undefined,
    };

    const physicianSchema = {
        ...buildStaffJsonLd(
            {
                name: staffProfile.name,
                title: staffProfile.title,
                slug: staffProfile.slug,
                canonicalUrl: `/zespol/${staffProfile.slug}`,
                specialization: staffProfile.specialization || undefined,
                specialties: staffProfile.specialties || undefined,
                topSkills: staffProfile.top_skills || undefined,
                bestProcedures: staffProfile.best_procedures || undefined,
                achievements: staffProfile.achievements || undefined,
                groupsClubs: staffProfile.groups_clubs || undefined,
                bio: displayBio,
                seoDescription: landing.description_variant || undefined,
                imageUrl: staffProfile.image_url || undefined,
                imageAlt: staffProfile.image_alt || undefined,
                email: staffProfile.email || undefined,
                phone: staffProfile.phone || undefined,
                seoKeywords: staffProfile.seo_keywords || undefined,
                totalSurgeries: staffProfile.total_surgeries || undefined,
                happyPatientsPercent: staffProfile.happy_patients_percent || undefined,
                seoData: staffProfile.seo_data,
            },
            siteUrl,
            SEO_CONFIG.clinic.name
        ),
        worksFor: {
            '@type': 'MedicalClinic',
            '@id': `${siteUrl}/locations/${location.slug}#medical-clinic`,
            name: `Art Medical Center — ${location.name}`,
            areaServed: { '@type': 'Place', name: location.name },
        },
    };

    const procedureSchema = buildLocationAwareProcedureSchema(procedureData, locationData, {
        locale,
    });

    const schemas = [
        physicianSchema,
        procedureSchema,
        buildLocationLocalBusinessSchema(locationData),
        buildLocationBreadcrumbSchema(
            [
                { name: 'Home', url: siteUrl },
                { name: 'Locations', url: `${siteUrl}/locations` },
                {
                    name: location.name,
                    url: `${siteUrl}/locations/${location.slug}`,
                    locationSlug: location.slug,
                },
                { name: `${staffProfile.name} — ${procedure.name}`, url: canonicalUrl },
            ],
            locationData
        ),
        ...testimonials.slice(0, 2).map((t) =>
            buildLocationReviewSchema(
                {
                    id: t.id,
                    patientName: t.patient_name,
                    patientLocation: t.patient_location || location.name,
                    procedureName: t.procedure_name || procedure.name,
                    content: t.content,
                    rating: t.rating || 5,
                    datePublished: t.published_at || new Date().toISOString().slice(0, 10),
                    travelDistanceKm: t.travel_distance_km || undefined,
                },
                locationData
            )
        ),
    ];

    if (faqs.length > 0) {
        schemas.push({
            '@type': 'FAQPage',
            '@id': `${canonicalUrl}#faq`,
            inLanguage: locale,
            mainEntity: faqs.map((faq) => ({
                '@type': 'Question',
                name: faq.speakable_text || faq.question,
                acceptedAnswer: { '@type': 'Answer', text: faq.answer },
            })),
        } as unknown as ReturnType<typeof buildLocationLocalBusinessSchema>);
    }

    const combinedSchema = combineSchemas(schemas);
    const jsonLdScript = generateJsonLdScript(combinedSchema, cspNonce);

    const injectedSchemaMarkup = parseJsonLdSchemaMarkup(landing.schema_markup);

    const displayTitle =
        landing.h1_override ||
        landing.title_variant ||
        `${staffProfile.name} — ${procedure.name} dla pacjentów z ${location.name}`;
    const displayDescription = landing.description_variant || procedure.description;
    const additionalContent = displayBio;
    const sanitizedContent = additionalContent ? sanitizeRichHtml(additionalContent) : null;

    const labels = getLocalSeoLabels(locale);
    const staffProfileHref = toLocalePrefixedPath(`/team/${staffProfile.slug}`, locale);
    const procedureHref = toLocalePrefixedPath(`/procedures/${procedure.slug}`, locale);
    const relatedArticlesTitle =
        locale === 'pl' ? 'Powiązane artykuły' : locale === 'de' ? 'Verwandte Artikel' : 'Related articles';
    const fullProfileLabel =
        locale === 'pl'
            ? 'Pełny profil specjalisty →'
            : locale === 'de'
              ? 'Vollständiges Spezialistenprofil →'
              : 'Full specialist profile →';
    const moreProcedureLabel =
        locale === 'pl' ? 'Więcej o zabiegu →' : locale === 'de' ? 'Mehr zum Eingriff →' : 'More about the procedure →';

    return (
        <LocalSeoPageShell>
            <div dangerouslySetInnerHTML={{ __html: jsonLdScript }} />
            {injectedSchemaMarkup ? (
                <script
                    nonce={cspNonce}
                    suppressHydrationWarning
                    type="application/ld+json"
                    dangerouslySetInnerHTML={{
                        __html: JSON.stringify(injectedSchemaMarkup),
                    }}
                />
            ) : null}

            <LocalSeoHero
                title={displayTitle}
                subtitle={displayDescription ?? undefined}
                highlight={location.name}
                breadcrumbs={[
                    { label: labels.home, href: toLocalePrefixedPath('/', locale) },
                    { label: labels.locations, href: toLocalePrefixedPath('/locations', locale) },
                    {
                        label: location.name,
                        href: toLocalePrefixedPath(`/locations/${location.slug}`, locale),
                    },
                    { label: `${staffProfile.name} — ${procedure.name}` },
                ]}
                distanceBadge={
                    location.distance_from_clinic_km
                        ? `${location.distance_from_clinic_km} ${labels.distanceFromClinic}`
                        : undefined
                }
            />

            <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10 lg:space-y-12">
                <div className="grid md:grid-cols-2 gap-6">
                    <LocalSeoGlassSurface paddingClassName="p-6 sm:p-8">
                        <h2 className="text-xl font-semibold mb-3" style={{ color: LOCAL_SEO_PLUM }}>
                            {staffProfile.name}
                        </h2>
                        <p className="text-sm mb-3" style={{ color: LOCAL_SEO_PLUM_MUTED }}>
                            {staffProfile.specialization || staffProfile.title}
                        </p>
                        {sanitizedContent ? (
                            <div
                                className="text-sm leading-relaxed local-seo-rich-html [&_a]:underline [&_p]:mb-3"
                                style={{ color: LOCAL_SEO_PLUM_MUTED }}
                                dangerouslySetInnerHTML={{ __html: sanitizedContent }}
                            />
                        ) : null}
                        <Link
                            href={staffProfileHref}
                            className="mt-4 inline-block text-sm font-medium underline-offset-4 hover:underline transition-opacity duration-200 ease-in-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[rgba(119,82,98,0.45)] focus-visible:ring-offset-2 rounded-sm"
                            style={{ color: LOCAL_SEO_PLUM }}
                        >
                            {fullProfileLabel}
                        </Link>
                    </LocalSeoGlassSurface>

                    <LocalSeoGlassSurface paddingClassName="p-6 sm:p-8">
                        <h2 className="text-xl font-semibold mb-3" style={{ color: LOCAL_SEO_PLUM }}>
                            {procedure.name}
                        </h2>
                        <LocalSeoParagraphText
                            text={procedure.detailed_description || procedure.description}
                            paragraphClassName="text-sm leading-relaxed"
                            paragraphStyle={{ color: LOCAL_SEO_PLUM_MUTED }}
                        />
                        <Link
                            href={procedureHref}
                            className="mt-4 inline-block text-sm font-medium underline-offset-4 hover:underline transition-opacity duration-200 ease-in-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[rgba(119,82,98,0.45)] focus-visible:ring-offset-2 rounded-sm"
                            style={{ color: LOCAL_SEO_PLUM }}
                        >
                            {moreProcedureLabel}
                        </Link>
                    </LocalSeoGlassSurface>
                </div>

                <LocalSeoLocationGrid
                    locale={locale}
                    parkingInfo={location.parking_info}
                    publicTransportInfo={location.public_transport_info}
                    accommodationInfo={location.accommodation_info}
                />

                <LocalSeoTestimonialsSection
                    title={
                        locale === 'pl'
                            ? `Opinie pacjentów z ${location.name}`
                            : locale === 'de'
                              ? `Patientenstimmen aus ${location.name}`
                              : `Patient reviews from ${location.name}`
                    }
                    testimonials={testimonials.map((t) => ({
                        id: t.id,
                        content: t.content,
                        patientName: t.patient_name,
                        patientLocation: t.patient_location,
                        rating: t.rating,
                    }))}
                />

                <LocalSeoFaqSection
                    title={`${labels.localFaq} — ${procedure.name}`}
                    faqs={faqs.map((faq) => ({
                        question: faq.speakable_text || faq.question,
                        answer: faq.answer,
                    }))}
                />

                {linkedNews.length > 0 ? (
                    <section aria-labelledby="local-seo-related-articles">
                        <h2
                            id="local-seo-related-articles"
                            className="text-2xl sm:text-3xl font-semibold mb-6"
                            style={{ color: LOCAL_SEO_PLUM }}
                        >
                            {relatedArticlesTitle}
                        </h2>
                        <ul className="space-y-3">
                            {linkedNews.map((article) => (
                                <li key={article.id}>
                                    <Link
                                        href={toLocalePrefixedPath(`/news/${article.slug}`, locale)}
                                        className="block rounded-[2rem] transition-opacity duration-200 ease-in-out hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[rgba(119,82,98,0.45)] focus-visible:ring-offset-2"
                                    >
                                        <LocalSeoGlassSurface paddingClassName="p-4 sm:p-5">
                                            <span
                                                className="font-medium block"
                                                style={{ color: LOCAL_SEO_PLUM }}
                                            >
                                                {article.title}
                                            </span>
                                            {article.excerpt ? (
                                                <p
                                                    className="mt-1 text-sm line-clamp-2"
                                                    style={{ color: LOCAL_SEO_PLUM_MUTED }}
                                                >
                                                    {article.excerpt}
                                                </p>
                                            ) : null}
                                        </LocalSeoGlassSurface>
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    </section>
                ) : null}

                <LocalSeoMedicalDisclaimer locale={locale} />

                <LocalSeoConsultationCta
                    locale={locale}
                    description={
                        locale === 'pl'
                            ? `Pacjenci z ${location.name} mogą umówić się telefonicznie lub przez formularz online.`
                            : locale === 'de'
                              ? `Patienten aus ${location.name} können telefonisch oder online einen Termin vereinbaren.`
                              : `Patients from ${location.name} can book by phone or online.`
                    }
                />
            </div>
        </LocalSeoPageShell>
    );
}
