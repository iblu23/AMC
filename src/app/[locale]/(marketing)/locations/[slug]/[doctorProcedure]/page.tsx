import type { Metadata } from 'next';
import Link from 'next/link';
import { headers } from 'next/headers';
import { notFound } from 'next/navigation';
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
import { buildLocalizedAbsoluteUrl } from '@/lib/localePublicPaths';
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

    return (
        <div className="min-h-screen bg-gradient-to-b from-slate-50 to-white">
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

            <section className="relative py-20 lg:py-28 bg-gradient-to-br from-purple-900 via-purple-800 to-indigo-900">
                <div className="container mx-auto px-4">
                    <div className="max-w-4xl mx-auto text-center">
                        <nav className="mb-6" aria-label="Breadcrumb">
                            <ol className="flex items-center justify-center flex-wrap gap-x-2 gap-y-1 text-sm text-purple-200">
                                <li>
                                    <Link href={`/${locale}`} className="hover:text-white transition-colors">
                                        Home
                                    </Link>
                                </li>
                                <li>/</li>
                                <li>
                                    <Link
                                        href={`/${locale}/locations/${location.slug}`}
                                        className="hover:text-white transition-colors"
                                    >
                                        {location.name}
                                    </Link>
                                </li>
                                <li>/</li>
                                <li className="text-white font-medium" aria-current="page">
                                    {staffProfile.name} — {procedure.name}
                                </li>
                            </ol>
                        </nav>

                        <h1 className="text-4xl md:text-5xl font-bold text-white mb-6">
                            {displayTitle}
                        </h1>
                        {displayDescription ? (
                            <p className="text-xl text-purple-100 max-w-2xl mx-auto">
                                {displayDescription}
                            </p>
                        ) : null}

                        {location.distance_from_clinic_km ? (
                            <div className="mt-8 inline-flex items-center px-4 py-2 bg-white/10 backdrop-blur-sm rounded-full text-white text-sm">
                                <svg
                                    className="w-4 h-4 mr-2 flex-shrink-0"
                                    fill="none"
                                    stroke="currentColor"
                                    viewBox="0 0 24 24"
                                    aria-hidden="true"
                                >
                                    <path
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        strokeWidth={2}
                                        d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"
                                    />
                                    <path
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        strokeWidth={2}
                                        d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"
                                    />
                                </svg>
                                {location.distance_from_clinic_km} km od kliniki
                            </div>
                        ) : null}
                    </div>
                </div>
            </section>

            <section className="py-16 lg:py-24">
                <div className="container mx-auto px-4">
                    <div className="max-w-4xl mx-auto space-y-12">

                        <div className="grid md:grid-cols-2 gap-6">
                            <div className="rounded-2xl border border-transparent p-6 bg-card shadow-sm">
                                <h2 className="text-xl font-semibold text-foreground mb-3">
                                    {staffProfile.name}
                                </h2>
                                <p className="text-sm text-foreground/60 mb-3">
                                    {staffProfile.specialization || staffProfile.title}
                                </p>
                                {sanitizedContent ? (
                                    <div
                                        className="text-foreground/80 text-sm leading-relaxed"
                                        dangerouslySetInnerHTML={{ __html: sanitizedContent }}
                                    />
                                ) : null}
                                <Link
                                    href={`/${locale}/zespol/${staffProfile.slug}`}
                                    className="mt-4 inline-block text-sm font-medium text-primary underline-offset-4 hover:underline"
                                >
                                    Pełny profil specjalisty →
                                </Link>
                            </div>

                            <div className="rounded-2xl border border-transparent p-6 bg-card shadow-sm">
                                <h2 className="text-xl font-semibold text-foreground mb-3">
                                    {procedure.name}
                                </h2>
                                <p className="text-foreground/80 text-sm leading-relaxed">
                                    {procedure.detailed_description || procedure.description}
                                </p>
                                <Link
                                    href={`/${locale}/zabiegi/${procedure.slug}`}
                                    className="mt-4 inline-block text-sm font-medium text-primary underline-offset-4 hover:underline"
                                >
                                    Więcej o zabiegu →
                                </Link>
                            </div>
                        </div>

                        {(location.parking_info ||
                            location.public_transport_info ||
                            location.accommodation_info) ? (
                            <div className="grid md:grid-cols-3 gap-4">
                                {location.parking_info ? (
                                    <div className="rounded-xl bg-white shadow-sm border border-transparent p-5">
                                        <h4 className="font-semibold text-slate-900 mb-2">Parking</h4>
                                        <p className="text-slate-600 text-sm">{location.parking_info}</p>
                                    </div>
                                ) : null}
                                {location.public_transport_info ? (
                                    <div className="rounded-xl bg-white shadow-sm border border-transparent p-5">
                                        <h4 className="font-semibold text-slate-900 mb-2">Dojazd</h4>
                                        <p className="text-slate-600 text-sm">{location.public_transport_info}</p>
                                    </div>
                                ) : null}
                                {location.accommodation_info ? (
                                    <div className="rounded-xl bg-white shadow-sm border border-transparent p-5">
                                        <h4 className="font-semibold text-slate-900 mb-2">Nocleg</h4>
                                        <p className="text-slate-600 text-sm">{location.accommodation_info}</p>
                                    </div>
                                ) : null}
                            </div>
                        ) : null}

                        {testimonials.length > 0 ? (
                            <section>
                                <h2 className="text-2xl font-semibold text-foreground mb-6">
                                    Opinie pacjentów z {location.name}
                                </h2>
                                <div className="grid gap-4">
                                    {testimonials.map((t) => (
                                        <article
                                            key={t.id}
                                            className="rounded-2xl border border-transparent p-5 bg-card shadow-sm"
                                        >
                                            <p className="text-foreground/85 leading-relaxed">{t.content}</p>
                                            <p className="mt-2 text-sm text-foreground/60">
                                                {t.patient_name}
                                                {t.patient_location ? `, ${t.patient_location}` : ''}
                                                {t.rating ? ` · ${t.rating}/5` : ''}
                                            </p>
                                        </article>
                                    ))}
                                </div>
                            </section>
                        ) : null}

                        {faqs.length > 0 ? (
                            <section>
                                <h2 className="text-2xl font-semibold text-foreground mb-6">
                                    FAQ — {procedure.name} dla pacjentów z {location.name}
                                </h2>
                                <div className="space-y-3">
                                    {faqs.map((faq, index) => (
                                        <details
                                            key={index}
                                            className="group rounded-xl border border-transparent overflow-hidden bg-card shadow-sm"
                                        >
                                            <summary className="flex items-center justify-between p-5 cursor-pointer hover:bg-slate-50 transition-colors">
                                                <h4 className="font-medium text-foreground pr-4">{faq.question}</h4>
                                                <svg
                                                    className="w-5 h-5 text-foreground/40 group-open:rotate-180 transition-transform flex-shrink-0"
                                                    fill="none"
                                                    stroke="currentColor"
                                                    viewBox="0 0 24 24"
                                                    aria-hidden="true"
                                                >
                                                    <path
                                                        strokeLinecap="round"
                                                        strokeLinejoin="round"
                                                        strokeWidth={2}
                                                        d="M19 9l-7 7-7-7"
                                                    />
                                                </svg>
                                            </summary>
                                            <div className="px-5 pb-5 text-foreground/75 leading-relaxed text-sm">
                                                {faq.answer}
                                            </div>
                                        </details>
                                    ))}
                                </div>
                            </section>
                        ) : null}

                        {linkedNews.length > 0 ? (
                            <section>
                                <h2 className="text-2xl font-semibold text-foreground mb-6">
                                    Powiązane artykuły
                                </h2>
                                <ul className="space-y-3">
                                    {linkedNews.map((article) => (
                                        <li key={article.id}>
                                            <Link
                                                href={`/${locale}/blog/${article.slug}`}
                                                className="block rounded-xl border border-transparent p-4 bg-card shadow-sm hover:bg-slate-50 transition-colors"
                                            >
                                                <span className="font-medium text-foreground">{article.title}</span>
                                                {article.excerpt ? (
                                                    <p className="mt-1 text-sm text-foreground/65 line-clamp-2">
                                                        {article.excerpt}
                                                    </p>
                                                ) : null}
                                            </Link>
                                        </li>
                                    ))}
                                </ul>
                            </section>
                        ) : null}

                        <div className="rounded-2xl border border-transparent p-6 bg-card shadow-sm">
                            <h2 className="text-xl font-semibold text-foreground mb-2">Umów konsultację</h2>
                            <p className="text-foreground/75 text-sm mb-4">
                                Pacjenci z {location.name} mogą umówić się telefonicznie lub przez formularz
                                online.
                            </p>
                            <a
                                href="tel:+48918202020"
                                className="inline-flex items-center gap-2 px-5 py-2.5 bg-primary text-primary-foreground text-sm font-medium rounded-lg hover:bg-primary/90 transition-colors"
                            >
                                +48 91 820 20 20
                            </a>
                        </div>

                        <div className="rounded-xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-800">
                            <p>
                                Treści na tej stronie mają charakter informacyjny i nie stanowią porady
                                medycznej. Wyniki zabiegów są indywidualne i mogą się różnić. Kwalifikacja
                                do zabiegu wymaga konsultacji lekarskiej.
                            </p>
                        </div>
                    </div>
                </div>
            </section>
        </div>
    );
}
