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
import { notFound } from 'next/navigation';
import StructuredData from '@/components/StructuredData';
import {
    LocalSeoConsultationCta,
    LocalSeoContentSection,
    LocalSeoFaqSection,
    LocalSeoHero,
    LocalSeoLocationGrid,
    LocalSeoMedicalDisclaimer,
    LocalSeoParagraphText,
    LocalSeoPageShell,
    getLocalSeoLabels,
} from '@/components/local-seo-landing';
import { generatePageMetadata } from '@/lib/generatePageMetadata';
import { extractLocalSeoOgOverride } from '@/lib/localSeoOg';
import { type LocationData, buildLocationAwareProcedureSchema } from '@/lib/medicalSchema';
import { log } from '@/lib/logger';
import { parseJsonLdSchemaMarkup } from '@/lib/schemaMarkup';
import { sanitizeRichHtml } from '@/lib/security/html';
import { buildLocalizedAbsoluteUrl, toLocalePrefixedPath } from '@/lib/localePublicPaths';
import { SEO_CONFIG, getSiteUrlForLocale, type ProcedureCategory } from '@/lib/seoConfig';
import { buildStaffJsonLd } from '@/lib/staffSeo';
import { getCachedVirtualLocalSeoProcedurePage } from '@/server/services/localSeoVirtualCatalog';

export const revalidate = 300; // 5 minutes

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
    const normalizedLocale = locale === 'en' || locale === 'de' ? locale : 'pl';
    const page = await getCachedVirtualLocalSeoProcedurePage(slug, locationSlug, normalizedLocale);

    if (page.indexability === 'not_found' || !page.procedure || !page.location) {
        return generatePageMetadata({
            title: 'Not Found',
            description: 'Page not found',
            canonical: `/zabiegi/${slug}/${locationSlug}`,
            locale,
            noIndex: true,
        });
    }

    const { procedure, location, contentLocation } = page;
    const canonicalOverride = contentLocation?.canonical_url?.trim() || undefined;
    const ogOverride = extractLocalSeoOgOverride(contentLocation?.schema_markup);

    return generatePageMetadata({
        title: page.title,
        description: page.description,
        canonical: canonicalOverride || `/zabiegi/${procedure.slug}/${location.slug}`,
        keywords: page.keywords,
        image: ogOverride.imageUrl || procedure.image_url || undefined,
        imageAlt: ogOverride.imageAlt || procedure.name,
        locale,
        noIndex: page.indexability !== 'index',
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
    const normalizedLocale = locale === 'en' || locale === 'de' ? locale : 'pl';
    const cspNonce = (await headers()).get('x-csp-nonce') ?? undefined;
    const page = await getCachedVirtualLocalSeoProcedurePage(slug, locationSlug, normalizedLocale);

    if (page.indexability === 'not_found' || !page.procedure || !page.location) {
        notFound();
    }

    const { procedure, location, contentLocation, faqs, physicians } = page;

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

    const labels = getLocalSeoLabels(locale);
    const procedureHubHref = toLocalePrefixedPath('/procedures', locale);
    const procedureHref = toLocalePrefixedPath(`/procedures/${procedure.slug}`, locale);

    return (
        <LocalSeoPageShell>
            <StructuredData
                combine
                data={mergedJsonLdNodes}
                nonce={cspNonce}
                scriptId={`procedure-location-jsonld-${locale}-${procedure.slug}-${location.slug}`}
                testId={`procedure-location-${procedure.slug}-${location.slug}`}
            />

            <LocalSeoHero
                title={displayTitle}
                subtitle={displayDescription ?? undefined}
                highlight={location.name}
                breadcrumbs={[
                    { label: labels.home, href: toLocalePrefixedPath('/', locale) },
                    { label: labels.procedures, href: procedureHubHref },
                    { label: procedure.name, href: procedureHref },
                    { label: location.name },
                ]}
                distanceBadge={
                    location.distance_from_clinic_km
                        ? `${location.distance_from_clinic_km} ${labels.distanceFromClinic}`
                        : undefined
                }
            />

            <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10 lg:space-y-12">
                <LocalSeoContentSection
                    title={`${procedure.name} — ${location.name}`}
                >
                    <LocalSeoParagraphText
                        text={procedure.detailed_description || procedure.description}
                        className="speakable"
                    />
                </LocalSeoContentSection>

                {sanitizedAdditionalContent ? (
                    <LocalSeoContentSection
                        title={`${labels.forPatientsFrom} ${location.name}`}
                    >
                        <div
                            className="speakable local-seo-rich-html [&_a]:underline [&_a]:underline-offset-2 [&_p]:mb-4 [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5"
                            dangerouslySetInnerHTML={{ __html: sanitizedAdditionalContent }}
                        />
                    </LocalSeoContentSection>
                ) : null}

                <LocalSeoLocationGrid
                    locale={locale}
                    parkingInfo={location.parking_info}
                    publicTransportInfo={location.public_transport_info}
                    accommodationInfo={location.accommodation_info}
                />

                <LocalSeoFaqSection
                    title={`${labels.localFaq} — ${location.name}`}
                    faqs={faqs.map((faq) => ({
                        question: faq.speakable_question || faq.question,
                        answer: faq.speakable_answer || faq.answer,
                    }))}
                />

                <LocalSeoMedicalDisclaimer locale={locale} />

                <LocalSeoConsultationCta
                    locale={locale}
                    description={
                        locale === 'pl'
                            ? `Skontaktuj się z nami, aby umówić konsultację dotyczącą zabiegu ${procedure.name}.`
                            : locale === 'de'
                              ? `Vereinbaren Sie eine Beratung zum Eingriff ${procedure.name}.`
                              : `Contact us to arrange a consultation regarding ${procedure.name}.`
                    }
                />
            </div>
        </LocalSeoPageShell>
    );
}
