/**
 * Procedure-Location Intersection Page
 *
 * Dynamic landing page for procedure + location combinations.
 * e.g., /zabiegi/rhinoplastyka/berlin
 *
 * Features:
 * - Location-aware content with AI-generated variants
 * - Full Schema.org markup (MedicalProcedure, LocalBusiness, FAQPage)
 * - Speakable markup for voice search
 * - E-E-A-T compliant medical content
 */

import type { Metadata } from 'next';
import { headers } from 'next/headers';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import StructuredData from '@/components/StructuredData';
import { query } from '@/db/drizzle';
import { generatePageMetadata } from '@/lib/generatePageMetadata';
import { extractLocalSeoOgOverride } from '@/lib/localSeoOg';
import { type LocationData, buildLocationAwareProcedureSchema } from '@/lib/medicalSchema';
import { log } from '@/lib/logger';
import { parseJsonLdSchemaMarkup } from '@/lib/schemaMarkup';
import { sanitizeRichHtml } from '@/lib/security/html';
import { buildLocalizedAbsoluteUrl } from '@/lib/localePublicPaths';
import { SEO_CONFIG, getSiteUrlForLocale, type ProcedureCategory } from '@/lib/seoConfig';
import { buildStaffJsonLd } from '@/lib/staffSeo';

export const revalidate = 300; // 5 minutes

// Types
interface ProcedureRow {
    id: number;
    name: string;
    slug: string;
    description: string | null;
    detailed_description: string | null;
    category: string | null;
    preparations: string | null;
    recovery_time: string | null;
    contraindications: string | null;
    image_url: string | null;
    seo_title: string | null;
    seo_description: string | null;
    seo_keywords: string | null;
    created_at: string | Date;
    updated_at: string | Date;
}

interface LocationRow {
    id: number;
    name: string;
    slug: string;
    country: string;
    region: string | null;
    distance_from_clinic_km: number | null;
    parking_info: string | null;
    public_transport_info: string | null;
    accommodation_info: string | null;
    nearby_landmarks: string[] | null;
    meta_title: string | null;
    meta_description: string | null;
    seo_keywords: string | null;
}

interface ContentLocationRow {
    id: number;
    title_variant: string | null;
    description_variant: string | null;
    content_variant: string | null;
    schema_markup: unknown;
    ai_generated_content: string | null;
    ai_content_status: string;
    canonical_url: string | null;
    is_canonical: number;
    created_at: string | Date;
    updated_at: string | Date;
}

interface FAQRow {
    question: string;
    answer: string;
    speakable_question: string | null;
    speakable_answer: string | null;
    category: string | null;
}

interface ProcedurePhysicianRow {
    id: number;
    name: string;
    title: string;
    slug: string;
    specialization: string | null;
    specialties: string | null;
    top_skills: string | null;
    achievements: string | null;
    groups_clubs: string | null;
    best_procedures: string | null;
    bio: string | null;
    image_url: string | null;
    image_alt: string | null;
    email: string | null;
    phone: string | null;
    seo_description: string | null;
    seo_keywords: string | null;
    total_surgeries: number | null;
    happy_patients_percent: number | null;
    seo_data: unknown;
}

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

// Fetch procedure data
async function getProcedureBySlug(slug: string): Promise<ProcedureRow | null> {
    const { rows } = await query<ProcedureRow>(
        `SELECT id, name, slug, description, detailed_description, category,
                preparations, recovery_time, contraindications, image_url,
                seo_title, seo_description, seo_keywords,
                created_at, updated_at
         FROM procedures
         WHERE slug = $1 AND is_active = 1`,
        [slug]
    );
    return rows[0] ?? null;
}

// Fetch location data
async function getLocationBySlug(slug: string): Promise<LocationRow | null> {
    const { rows } = await query<LocationRow>(
        `SELECT id, name, slug, country, region, distance_from_clinic_km,
                parking_info, public_transport_info, accommodation_info, nearby_landmarks,
                meta_title, meta_description, seo_keywords
         FROM locations
         WHERE slug = $1 AND is_active = 1`,
        [slug]
    );
    return rows[0] ?? null;
}

// Fetch content location mapping
async function getContentLocation(
    entityType: string,
    entityId: number,
    locationId: number,
    locale: string
): Promise<ContentLocationRow | null> {
    const normalizedLocale = locale === 'en' || locale === 'de' ? locale : 'pl';

    const { rows } = await query<ContentLocationRow>(
        `SELECT
                cl.id,
                COALESCE(tt.value, cl.title_variant) AS title_variant,
                COALESCE(td.value, cl.description_variant) AS description_variant,
                COALESCE(tc.value, cl.content_variant) AS content_variant,
                cl.schema_markup,
                cl.ai_generated_content,
                cl.ai_content_status,
                cl.canonical_url,
                  cl.is_canonical,
                  cl.created_at,
                  cl.updated_at
         FROM content_locations cl
         LEFT JOIN content_translations tt
           ON tt.entity_type = 'content_locations'
          AND tt.entity_id = cl.id
          AND tt.field_name = 'title_variant'
          AND tt.lang = $4
         LEFT JOIN content_translations td
           ON td.entity_type = 'content_locations'
          AND td.entity_id = cl.id
          AND td.field_name = 'description_variant'
          AND td.lang = $4
         LEFT JOIN content_translations tc
           ON tc.entity_type = 'content_locations'
          AND tc.entity_id = cl.id
          AND tc.field_name = 'content_variant'
          AND tc.lang = $4
         WHERE cl.entity_type = $1 AND cl.entity_id = $2 AND cl.location_id = $3`,
        [entityType, entityId, locationId, normalizedLocale]
    );
    return rows[0] ?? null;
}

function toIsoDate(value?: string | Date | null): string | undefined {
    if (!value) {
        return undefined;
    }

    if (value instanceof Date) {
        return Number.isNaN(value.getTime()) ? undefined : value.toISOString();
    }

    const parsed = new Date(value);
    return Number.isNaN(parsed.getTime()) ? undefined : parsed.toISOString();
}

// Fetch location-specific FAQs
async function getLocationFAQs(
    entityType: string,
    entityId: number,
    locationId: number
): Promise<FAQRow[]> {
    const { rows } = await query<FAQRow>(
        `SELECT question, answer, speakable_question, speakable_answer, category
         FROM location_faqs
         WHERE entity_type = $1 AND entity_id = $2 AND location_id = $3 AND is_published = 1
         ORDER BY order_index ASC, created_at ASC`,
        [entityType, entityId, locationId]
    );
    return rows;
}

async function getStaffForProcedure(procedureId: number): Promise<ProcedurePhysicianRow[]> {
    const { rows } = await query<ProcedurePhysicianRow>(
        `SELECT s.id, s.name, s.title, s.slug, s.specialization, s.specialties,
                s.top_skills, s.achievements, s.groups_clubs, s.best_procedures,
                s.bio, s.image_url, s.image_alt, s.email, s.phone,
                s.seo_description, s.seo_keywords, s.total_surgeries,
                s.happy_patients_percent, s.seo_data
         FROM staff s
         INNER JOIN staff_procedures sp ON sp.staff_id = s.id
         WHERE sp.procedure_id = $1
           AND s.is_active = 1
         ORDER BY s.order_index ASC, s.id ASC
         LIMIT 5`,
        [procedureId]
    );

    return rows;
}

function resolveCanonicalUrl(
    siteUrl: string,
    fallbackUrl: string,
    override?: string | null
): string {
    const raw = override?.trim();
    if (!raw) {
        return fallbackUrl;
    }

    if (raw.startsWith('http://') || raw.startsWith('https://')) {
        return raw;
    }

    return `${siteUrl}${raw.startsWith('/') ? raw : `/${raw}`}`;
}

// Generate metadata
export async function generateMetadata({
    params,
}: {
    params: Promise<{ locale: string; slug: string; location: string }>;
}): Promise<Metadata> {
    const { locale, slug, location: locationSlug } = await params;

    const [procedure, location] = await Promise.all([
        getProcedureBySlug(slug),
        getLocationBySlug(locationSlug),
    ]);

    if (!procedure || !location) {
        return generatePageMetadata({
            title: 'Not Found',
            description: 'Page not found',
            locale,
            noIndex: true,
        });
    }

    const contentLocation = await getContentLocation(
        'procedure',
        procedure.id,
        location.id,
        locale
    );
    const canonicalOverride = contentLocation?.canonical_url?.trim() || undefined;

    // Use location-variant metadata or generate dynamically
    const title =
        contentLocation?.title_variant ??
        `${procedure.name} ${location.name} | Art Medical Center Szczecin`;

    const description =
        contentLocation?.description_variant ??
        `Profesjonalny zabieg ${procedure.name} dla pacjentów z ${location.name}. ` +
            `Art Medical Center Szczecin - ${location.distance_from_clinic_km ?? '?'} km. ` +
            'Bezpłatna konsultacja. Tel: +48 91 820 20 20';

    const keywords = procedure.seo_keywords
        ? `${procedure.seo_keywords}, ${location.name}, ${location.country}`
        : [procedure.name.toLowerCase(), location.name.toLowerCase(), 'zabieg', 'szczecin'];

    const ogOverride = extractLocalSeoOgOverride(contentLocation?.schema_markup);

    return generatePageMetadata({
        title,
        description,
        canonical: canonicalOverride || `/zabiegi/${procedure.slug}/${location.slug}`,
        keywords:
            typeof keywords === 'string' ? keywords.split(',').map((k) => k.trim()) : keywords,
        image: ogOverride.imageUrl || procedure.image_url || undefined,
        imageAlt: ogOverride.imageAlt || procedure.name,
        locale,
        medical: {
            contentType: 'MedicalProcedure',
            reviewedBy: 'Art Medical Center Medical Team',
        },
    });
}

// Page component
export default async function ProcedureLocationPage({
    params,
}: {
    params: Promise<{ locale: string; slug: string; location: string }>;
}) {
    const { locale, slug, location: locationSlug } = await params;
    const cspNonce = (await headers()).get('x-csp-nonce') ?? undefined;

    // Fetch all data in parallel
    const [procedure, location] = await Promise.all([
        getProcedureBySlug(slug),
        getLocationBySlug(locationSlug),
    ]);

    if (!procedure || !location) {
        notFound();
    }

    const [contentLocation, faqs, physicians] = await Promise.all([
        getContentLocation('procedure', procedure.id, location.id, locale),
        getLocationFAQs('procedure', procedure.id, location.id),
        getStaffForProcedure(procedure.id),
    ]);

    // Build location data object
    const locationData: LocationData = {
        id: location.id,
        name: location.name,
        slug: location.slug,
        type: 'city',
        country: location.country,
        countryCode: '', // Would need to fetch from DB
        region: location.region || undefined,
        distanceFromClinicKm: location.distance_from_clinic_km || undefined,
        parkingInfo: location.parking_info || undefined,
        publicTransportInfo: location.public_transport_info || undefined,
        accommodationInfo: location.accommodation_info || undefined,
        nearbyLandmarks: location.nearby_landmarks || undefined,
    };

    // Build procedure data with location context
    const procedureData = {
        id: procedure.id.toString(),
        slug: procedure.slug,
        name: procedure.name,
        nameEn: procedure.name,
        category: getProcedureCategory(procedure.category),
        description: procedure.description || '',
        bodyLocation: undefined,
        preparation: procedure.preparations || undefined,
        followUp: procedure.recovery_time || undefined,
        risks: procedure.contraindications ? [procedure.contraindications] : undefined,
        expectedResults: undefined,
        keywords: procedure.seo_keywords
            ? procedure.seo_keywords.split(',').map((k) => k.trim())
            : [],
        image: procedure.image_url || undefined,
        locationContext: contentLocation?.content_variant
            ? {
                  preparation: contentLocation.content_variant,
                  localConsiderations: contentLocation.content_variant,
                  parkingInfo: location.parking_info || undefined,
                  transportInfo: location.public_transport_info || undefined,
              }
            : undefined,
    };

    const siteUrl = getSiteUrlForLocale(locale);
    const procedureLocationInternal = `/procedures/${procedure.slug}/${location.slug}`;
    const procedureOnlyInternal = `/procedures/${procedure.slug}`;
    const fallbackCanonicalUrl = buildLocalizedAbsoluteUrl(procedureLocationInternal, locale);
    const canonicalUrl = resolveCanonicalUrl(
        siteUrl,
        fallbackCanonicalUrl,
        contentLocation?.canonical_url
    );
    const procedureBaseUrl = buildLocalizedAbsoluteUrl(procedureOnlyInternal, locale);
    const procedurePrimaryUrl = buildLocalizedAbsoluteUrl(procedureOnlyInternal, locale);
    const homepageUrl = buildLocalizedAbsoluteUrl('/', locale);
    const proceduresHubUrl = buildLocalizedAbsoluteUrl('/procedures', locale);
    const logoUrl = SEO_CONFIG.clinic.logo;

    const procedureSchema = buildLocationAwareProcedureSchema(procedureData, locationData, {
        locale,
    });
    if (physicians.length === 0) {
        log.warn('No active physicians assigned to procedure location page', {
            route: '/[locale]/zabiegi/[slug]/[location]',
            procedureId: procedure.id,
            procedureSlug: procedure.slug,
            locationSlug: location.slug,
        });
    }

    const physicianSchemas =
        physicians.length > 0
            ? physicians.map((physician) =>
                  buildStaffJsonLd(
                      {
                          name: physician.name,
                          title: physician.title || undefined,
                          slug: physician.slug,
                          canonicalUrl: `/zespol/${physician.slug}`,
                          specialization: physician.specialization || undefined,
                          specialties: physician.specialties || undefined,
                          topSkills: physician.top_skills || undefined,
                          bestProcedures: physician.best_procedures || undefined,
                          achievements: physician.achievements || undefined,
                          groupsClubs: physician.groups_clubs || undefined,
                          bio: physician.bio || undefined,
                          seoDescription: physician.seo_description || undefined,
                          imageUrl: physician.image_url || undefined,
                          imageAlt: physician.image_alt || undefined,
                          email: physician.email || undefined,
                          phone: physician.phone || undefined,
                          seoKeywords: physician.seo_keywords || undefined,
                          totalSurgeries: physician.total_surgeries || undefined,
                          happyPatientsPercent: physician.happy_patients_percent || undefined,
                          seoData: physician.seo_data,
                      },
                      siteUrl,
                      SEO_CONFIG.clinic.name
                  )
              )
            : [
                  buildStaffJsonLd(
                      {
                          name: 'Dr n. med. Artur Śliwiński',
                          slug: 'dr-artur-sliwinski',
                          canonicalUrl: '/zespol/dr-artur-sliwinski',
                      },
                      siteUrl,
                      SEO_CONFIG.clinic.name
                  ),
              ];

    const physicianIds = physicianSchemas
        .map((schema) => schema['@id'])
        .filter((id): id is string => typeof id === 'string' && id.length > 0);

    const physicianItemListNode: Record<string, unknown> = {
        '@type': 'ItemList',
        '@id': `${canonicalUrl}#physicians`,
        name: `Specjaliści wykonujący zabieg ${procedure.name}`,
        numberOfItems: physicianIds.length,
        itemListElement: physicianIds.map((id, index) => ({
            '@type': 'ListItem',
            position: index + 1,
            item: { '@id': id },
        })),
    };

    const datePublished =
        toIsoDate(contentLocation?.created_at) || toIsoDate(procedure.created_at) || undefined;
    const dateModified =
        toIsoDate(contentLocation?.updated_at) || toIsoDate(procedure.updated_at) || undefined;

    const webPageNode: Record<string, unknown> = {
        '@type': ['WebPage', 'MedicalWebPage'],
        '@id': `${canonicalUrl}#webpage`,
        url: canonicalUrl,
        name:
            contentLocation?.title_variant ??
            `${procedure.name} | ${SEO_CONFIG.clinic.legalName} — ${location.name}`,
        description:
            contentLocation?.description_variant ??
            procedure.description ??
            SEO_CONFIG.defaultDescription,
        inLanguage: locale,
        isPartOf: { '@id': `${siteUrl}/#website` },
        publisher: { '@id': `${siteUrl}/#organization` },
        breadcrumb: { '@id': `${canonicalUrl}#breadcrumb` },
        mainEntity: {
            '@id': `${procedurePrimaryUrl}#procedure`,
        },
        about: [
            { '@id': `${siteUrl}/#localbusiness-${location.slug}` },
            { '@id': `${procedurePrimaryUrl}#procedure` },
            ...physicianIds.map((id) => ({ '@id': id })),
        ],
        ...(physicianIds.length > 0 ? { hasPart: [{ '@id': `${canonicalUrl}#physicians` }] } : {}),
        ...(datePublished ? { datePublished } : {}),
        ...(dateModified ? { dateModified } : {}),
        ...(physicianIds[0] ? { reviewedBy: { '@id': physicianIds[0] } } : {}),
        speakable: {
            '@type': 'SpeakableSpecification',
            cssSelector: ['h1.speakable', '.prose.speakable', '.faq-question'],
        },
    };

    const jsonLdGraph: Record<string, unknown>[] = [
        {
            '@type': 'WebSite',
            '@id': `${siteUrl}/#website`,
            url: `${siteUrl}/`,
            name: SEO_CONFIG.siteName,
            inLanguage: locale,
            publisher: { '@id': `${siteUrl}/#organization` },
        },
        {
            '@type': 'Organization',
            '@id': `${siteUrl}/#organization`,
            name: SEO_CONFIG.clinic.legalName,
            url: `${siteUrl}/`,
            logo: { '@id': `${siteUrl}/#logo` },
            sameAs: SEO_CONFIG.clinic.socialLinks.map((link) => link.url),
        },
        {
            '@type': 'ImageObject',
            '@id': `${siteUrl}/#logo`,
            url: logoUrl,
            contentUrl: logoUrl,
            caption: `${SEO_CONFIG.clinic.legalName} logo`,
        },
        physicianItemListNode,
        webPageNode,
        {
            '@type': 'BreadcrumbList',
            '@id': `${canonicalUrl}#breadcrumb`,
            itemListElement: [
                {
                    '@type': 'ListItem',
                    position: 1,
                    name: 'Strona główna',
                    item: homepageUrl,
                },
                {
                    '@type': 'ListItem',
                    position: 2,
                    name: 'Zabiegi',
                    item: proceduresHubUrl,
                },
                {
                    '@type': 'ListItem',
                    position: 3,
                    name: procedure.name,
                    item: procedureBaseUrl,
                },
                {
                    '@type': 'ListItem',
                    position: 4,
                    name: location.name,
                    item: canonicalUrl,
                },
            ],
        },
        {
            '@type': ['LocalBusiness', 'MedicalClinic'],
            '@id': `${siteUrl}/#localbusiness-${location.slug}`,
            name: SEO_CONFIG.clinic.name,
            description: `Klinika chirurgii plastycznej i estetycznej obsługująca pacjentów z ${location.name} i całej Polski.`,
            url: `${siteUrl}/`,
            telephone: SEO_CONFIG.clinic.phone,
            email: SEO_CONFIG.clinic.email,
            priceRange: SEO_CONFIG.clinic.priceRange,
            foundingDate: SEO_CONFIG.clinic.foundingDate,
            address: {
                '@type': 'PostalAddress',
                streetAddress: SEO_CONFIG.clinic.address.streetAddress,
                addressLocality: SEO_CONFIG.clinic.address.addressLocality,
                addressRegion: SEO_CONFIG.clinic.address.addressRegion,
                postalCode: SEO_CONFIG.clinic.address.postalCode,
                addressCountry: SEO_CONFIG.clinic.address.addressCountry,
            },
            geo: {
                '@type': 'GeoCoordinates',
                latitude: SEO_CONFIG.clinic.geo.latitude,
                longitude: SEO_CONFIG.clinic.geo.longitude,
            },
            openingHoursSpecification: SEO_CONFIG.clinic.openingHours.map((hours) => ({
                '@type': 'OpeningHoursSpecification',
                dayOfWeek: hours.dayOfWeek,
                opens: hours.opens,
                closes: hours.closes,
            })),
            hasMap: SEO_CONFIG.clinic.mapUrl,
            sameAs: SEO_CONFIG.clinic.socialLinks.map((link) => link.url),
            paymentAccepted: SEO_CONFIG.clinic.paymentAccepted.join(', '),
            paymentMethod: ['https://schema.org/Cash', 'https://schema.org/CreditCard'],
            currenciesAccepted: SEO_CONFIG.clinic.currenciesAccepted.join(', '),
            logo: { '@id': `${siteUrl}/#logo` },
            image: [SEO_CONFIG.clinic.image, procedure.image_url].filter(Boolean),
            serviceArea: [
                {
                    '@type': 'City',
                    name: location.name,
                },
                ...(location.region
                    ? [
                          {
                              '@type': 'AdministrativeArea',
                              name: location.region,
                          },
                      ]
                    : []),
                {
                    '@type': 'Country',
                    name: location.country,
                },
            ],
            hasOfferCatalog: {
                '@type': 'OfferCatalog',
                name: 'Katalog zabiegów AMC',
                itemListElement: [
                    {
                        '@type': 'Offer',
                        name: procedure.name,
                        url: canonicalUrl,
                        itemOffered: {
                            '@type': 'Service',
                            name: procedure.name,
                            description: procedure.description,
                            areaServed: [
                                {
                                    '@type': 'City',
                                    name: location.name,
                                },
                            ],
                        },
                    },
                ],
            },
        },
        ...physicianSchemas.map((schema) => ({
            ...schema,
            worksFor: { '@id': `${siteUrl}/#localbusiness-${location.slug}` },
        })),
        {
            ...procedureSchema,
            '@id': `${procedurePrimaryUrl}#procedure`,
            url: canonicalUrl,
            performer: physicianIds.map((id) => ({ '@id': id })),
            areaServed: [
                {
                    '@type': 'City',
                    name: location.name,
                },
                ...(location.region
                    ? [
                          {
                              '@type': 'AdministrativeArea',
                              name: location.region,
                          },
                      ]
                    : []),
                {
                    '@type': 'Country',
                    name: location.country,
                },
            ],
        },
    ];

    if (faqs.length > 0) {
        webPageNode.hasPart = [
            ...(Array.isArray(webPageNode.hasPart) ? webPageNode.hasPart : []),
            { '@id': `${canonicalUrl}#faq` },
        ];

        jsonLdGraph.push({
            '@type': 'FAQPage',
            '@id': `${canonicalUrl}#faq`,
            inLanguage: locale,
            mainEntity: faqs.map((faq) => ({
                '@type': 'Question',
                name: faq.speakable_question || faq.question,
                acceptedAnswer: {
                    '@type': 'Answer',
                    text: faq.speakable_answer || faq.answer,
                },
            })),
        });
    }

    const injectedSchemaMarkup = parseJsonLdSchemaMarkup(contentLocation?.schema_markup);
    const mergedJsonLdNodes = [
        ...jsonLdGraph,
        ...(Array.isArray(injectedSchemaMarkup)
            ? injectedSchemaMarkup
            : injectedSchemaMarkup
              ? [injectedSchemaMarkup]
              : []),
    ];

    // Determine display content
    const displayTitle =
        contentLocation?.title_variant ?? `${procedure.name} - Pacjenci z ${location.name}`;
    const displayDescription = contentLocation?.description_variant ?? procedure.description;
    const additionalContent =
        contentLocation?.ai_generated_content ?? contentLocation?.content_variant;
    const sanitizedAdditionalContent = additionalContent
        ? sanitizeRichHtml(additionalContent)
        : null;

    return (
        <div className="min-h-screen bg-gradient-to-b from-slate-50 to-white">
            {/* JSON-LD Structured Data */}
            <StructuredData
                combine
                data={mergedJsonLdNodes}
                nonce={cspNonce}
                scriptId={`procedure-location-jsonld-${locale}-${procedure.slug}-${location.slug}`}
                testId={`procedure-location-${procedure.slug}-${location.slug}`}
            />

            {/* Hero Section */}
            <section className="relative py-20 lg:py-28 bg-gradient-to-br from-purple-900 via-purple-800 to-indigo-900">
                <div className="container mx-auto px-4">
                    <div className="max-w-4xl mx-auto text-center">
                        {/* Breadcrumbs */}
                        <nav className="mb-6" aria-label="Breadcrumb">
                            <ol className="flex items-center justify-center space-x-2 text-sm text-purple-200">
                                <li>
                                    <Link
                                        href={`/${locale}`}
                                        className="hover:text-white transition-colors"
                                    >
                                        Home
                                    </Link>
                                </li>
                                <li>/</li>
                                <li>
                                    <Link
                                        href={`/${locale}/zabiegi`}
                                        className="hover:text-white transition-colors"
                                    >
                                        Zabiegi
                                    </Link>
                                </li>
                                <li>/</li>
                                <li>
                                    <Link
                                        href={`/${locale}/zabiegi/${procedure.slug}`}
                                        className="hover:text-white transition-colors"
                                    >
                                        {procedure.name}
                                    </Link>
                                </li>
                                <li>/</li>
                                <li className="text-white font-medium" aria-current="page">
                                    {location.name}
                                </li>
                            </ol>
                        </nav>

                        <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold text-white mb-6 speakable">
                            {displayTitle}
                        </h1>
                        <p className="text-xl text-purple-100 max-w-2xl mx-auto speakable">
                            {displayDescription}
                        </p>

                        {/* Distance badge */}
                        {location.distance_from_clinic_km && (
                            <div className="mt-8 inline-flex items-center px-4 py-2 bg-white/10 backdrop-blur-sm rounded-full text-white">
                                <svg
                                    className="w-5 h-5 mr-2"
                                    fill="none"
                                    stroke="currentColor"
                                    viewBox="0 0 24 24"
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
                                {location.distance_from_clinic_km} km od {location.name}
                            </div>
                        )}
                    </div>
                </div>
            </section>

            {/* Main Content */}
            <section className="py-16 lg:py-24">
                <div className="container mx-auto px-4">
                    <div className="max-w-4xl mx-auto">
                        {/* Procedure Summary */}
                        <div className="prose prose-lg max-w-none mb-12 speakable">
                            <h2 className="text-3xl font-bold text-slate-900 mb-6">
                                Zabieg {procedure.name} dla pacjentów z {location.name}
                            </h2>
                            <p className="text-slate-600 leading-relaxed">
                                {procedure.detailed_description || procedure.description}
                            </p>
                        </div>

                        {/* AI-Generated Location Content */}
                        {sanitizedAdditionalContent && (
                            <div className="bg-blue-50 border border-transparent rounded-2xl p-8 mb-12">
                                <h3 className="text-xl font-semibold text-blue-900 mb-4">
                                    Informacje dla pacjentów z {location.name}
                                </h3>
                                <div
                                    className="prose prose-blue max-w-none speakable"
                                    dangerouslySetInnerHTML={{ __html: sanitizedAdditionalContent }}
                                />
                            </div>
                        )}

                        {/* Location-Specific Info Grid */}
                        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 mb-12">
                            {location.parking_info && (
                                <div className="bg-white rounded-xl shadow-sm border border-transparent p-6">
                                    <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center mb-4">
                                        <svg
                                            className="w-6 h-6 text-green-600"
                                            fill="none"
                                            stroke="currentColor"
                                            viewBox="0 0 24 24"
                                        >
                                            <path
                                                strokeLinecap="round"
                                                strokeLinejoin="round"
                                                strokeWidth={2}
                                                d="M5 10l7-7m0 0l7 7m-7-7v18"
                                            />
                                        </svg>
                                    </div>
                                    <h4 className="font-semibold text-slate-900 mb-2">Parking</h4>
                                    <p className="text-slate-600 text-sm">
                                        {location.parking_info}
                                    </p>
                                </div>
                            )}

                            {location.public_transport_info && (
                                <div className="bg-white rounded-xl shadow-sm border border-transparent p-6">
                                    <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center mb-4">
                                        <svg
                                            className="w-6 h-6 text-blue-600"
                                            fill="none"
                                            stroke="currentColor"
                                            viewBox="0 0 24 24"
                                        >
                                            <path
                                                strokeLinecap="round"
                                                strokeLinejoin="round"
                                                strokeWidth={2}
                                                d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4"
                                            />
                                        </svg>
                                    </div>
                                    <h4 className="font-semibold text-slate-900 mb-2">Dojazd</h4>
                                    <p className="text-slate-600 text-sm">
                                        {location.public_transport_info}
                                    </p>
                                </div>
                            )}

                            {location.accommodation_info && (
                                <div className="bg-white rounded-xl shadow-sm border border-transparent p-6">
                                    <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center mb-4">
                                        <svg
                                            className="w-6 h-6 text-purple-600"
                                            fill="none"
                                            stroke="currentColor"
                                            viewBox="0 0 24 24"
                                        >
                                            <path
                                                strokeLinecap="round"
                                                strokeLinejoin="round"
                                                strokeWidth={2}
                                                d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"
                                            />
                                        </svg>
                                    </div>
                                    <h4 className="font-semibold text-slate-900 mb-2">Nocleg</h4>
                                    <p className="text-slate-600 text-sm">
                                        {location.accommodation_info}
                                    </p>
                                </div>
                            )}
                        </div>

                        {/* FAQs */}
                        {faqs.length > 0 && (
                            <div className="mb-12">
                                <h3 className="text-2xl font-bold text-slate-900 mb-6">
                                    Często zadawane pytania - {location.name}
                                </h3>
                                <div className="space-y-4">
                                    {faqs.map((faq, index) => (
                                        <details
                                            key={index}
                                            className="group bg-white rounded-xl border border-transparent overflow-hidden faq-section"
                                        >
                                            <summary className="flex items-center justify-between p-6 cursor-pointer hover:bg-slate-50 transition-colors faq-question">
                                                <h4 className="font-semibold text-slate-900 pr-4">
                                                    {faq.speakable_question || faq.question}
                                                </h4>
                                                <svg
                                                    className="w-5 h-5 text-slate-400 group-open:rotate-180 transition-transform flex-shrink-0"
                                                    fill="none"
                                                    stroke="currentColor"
                                                    viewBox="0 0 24 24"
                                                >
                                                    <path
                                                        strokeLinecap="round"
                                                        strokeLinejoin="round"
                                                        strokeWidth={2}
                                                        d="M19 9l-7 7-7-7"
                                                    />
                                                </svg>
                                            </summary>
                                            <div className="px-6 pb-6 text-slate-600 leading-relaxed faq-answer">
                                                {faq.speakable_answer || faq.answer}
                                            </div>
                                        </details>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* Medical Disclaimer */}
                        <div className="bg-amber-50 border border-amber-200 rounded-xl p-6 text-sm text-amber-800">
                            <h4 className="font-semibold mb-2 flex items-center">
                                <svg
                                    className="w-5 h-5 mr-2"
                                    fill="none"
                                    stroke="currentColor"
                                    viewBox="0 0 24 24"
                                >
                                    <path
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        strokeWidth={2}
                                        d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
                                    />
                                </svg>
                                Zastrzeżenie medyczne
                            </h4>
                            <p>
                                Informacje zawarte na tej stronie mają charakter wyłącznie
                                edukacyjny i nie stanowią porady medycznej. Wyniki leczenia mogą się
                                różnić w zależności od indywidualnych predyspozycji pacjenta.
                                Wszystkie zabiegi chirurgiczne wiążą się z ryzykiem i potencjalnymi
                                powikłaniami, które zostaną szczegółowo omówione podczas
                                konsultacji.
                            </p>
                        </div>

                        {/* CTA Section */}
                        <div className="mt-12 text-center">
                            <h3 className="text-2xl font-bold text-slate-900 mb-4">
                                Umów konsultację
                            </h3>
                            <p className="text-slate-600 mb-6">
                                Skontaktuj się z nami, aby umówić bezpłatną konsultację dotyczącą
                                zabiegu {procedure.name}.
                            </p>
                            <div className="flex flex-col sm:flex-row gap-4 justify-center">
                                <a
                                    href={'tel:+48918202020'}
                                    className="inline-flex items-center justify-center px-8 py-4 bg-purple-600 hover:bg-purple-700 text-white font-semibold rounded-xl transition-colors"
                                >
                                    <svg
                                        className="w-5 h-5 mr-2"
                                        fill="none"
                                        stroke="currentColor"
                                        viewBox="0 0 24 24"
                                    >
                                        <path
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                            strokeWidth={2}
                                            d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z"
                                        />
                                    </svg>
                                    +48 91 820 20 20
                                </a>
                                <Link
                                    href={`/${locale}/rezerwacja`}
                                    className="inline-flex items-center justify-center px-8 py-4 bg-white border-2 border-purple-600 text-purple-600 hover:bg-purple-50 font-semibold rounded-xl transition-colors"
                                >
                                    Rezerwuj online
                                </Link>
                            </div>
                        </div>
                    </div>
                </div>
            </section>
        </div>
    );
}
