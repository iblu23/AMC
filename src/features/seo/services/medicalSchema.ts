/**
 * Medical Schema.org Structured Data Builders
 *
 * Type-safe JSON-LD builders for all Schema.org types required by the
 * Art Medical Center SEO system. Validates against Google Rich Results.
 *
 * @see https://schema.org/MedicalClinic
 * @see https://schema.org/Physician
 * @see https://schema.org/MedicalProcedure
 * @see https://schema.org/FAQPage
 * @see https://schema.org/BreadcrumbList
 */

import {
    SEO_CONFIG,
    buildCanonicalUrl,
    buildImageUrl,
    getSiteUrlForLocale,
    type DoctorProfile,
    type ProcedureDefinition,
} from './seoConfig';
import { buildJsonLdScriptTag } from '@/lib/jsonLd';
import { buildLocalizedAbsoluteUrl, toLocalePrefixedPath } from '@/lib/localePublicPaths';
import type { ClinicNap } from '@/server/services/clinicNapService';

/** Merge DB-sourced NAP fields into the static SEO_CONFIG.clinic shape. */
function resolveClinic(nap?: ClinicNap): typeof SEO_CONFIG.clinic {
    if (!nap) return SEO_CONFIG.clinic;
    return {
        ...SEO_CONFIG.clinic,
        name: nap.name,
        legalName: nap.legalName,
        email: nap.email,
        phone: nap.phone,
        phoneFormatted: nap.phoneFormatted,
        address: nap.address,
        geo: nap.geo,
        openingHours: nap.openingHours as typeof SEO_CONFIG.clinic.openingHours,
        priceRange: nap.priceRange,
        mapUrl: nap.mapUrl,
        logo: nap.logo,
        foundingDate: nap.foundingDate,
        socialLinks: nap.socialLinks as typeof SEO_CONFIG.clinic.socialLinks,
    };
}

// ─── Types ──────────────────────────────────────────────────────────────────────

export type JsonLd = Record<string, unknown>;

export interface BreadcrumbItem {
    name: string;
    url: string;
}

export interface ArticleMeta {
    title: string;
    description: string;
    slug: string;
    publishedDate: string;
    modifiedDate?: string;
    authorName: string;
    authorSlug?: string;
    reviewerName?: string;
    image?: string;
    keywords?: string[];
}

export interface FAQItem {
    question: string;
    answer: string;
}

function isJsonLdObject(value: unknown): value is JsonLd {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function stripJsonLdContext(schema: JsonLd): JsonLd {
    const { ['@context']: _context, ...rest } = schema;
    return rest;
}

function extractGraphNodes(schema: JsonLd): JsonLd[] {
    const graph = schema['@graph'];
    if (Array.isArray(graph)) {
        return graph.filter(isJsonLdObject).map((node) => stripJsonLdContext(node));
    }

    return [stripJsonLdContext(schema)];
}

function slugifyIdentifier(value: string): string {
    return value
        .trim()
        .toLowerCase()
        .replace(/\s+/g, '-')
        .replace(/[^a-z0-9-]/g, '');
}

// ─── MedicalClinic Schema ───────────────────────────────────────────────────────

export function buildMedicalClinicSchema(nap?: ClinicNap): JsonLd {
    const clinic = resolveClinic(nap);

    return {
        '@context': 'https://schema.org',
        '@type': 'MedicalClinic',
        '@id': `${SEO_CONFIG.siteUrl}/#medical-clinic`,
        identifier: 'medical-clinic-primary',
        name: clinic.name,
        alternateName: clinic.legalName,
        description: SEO_CONFIG.defaultDescription,
        url: SEO_CONFIG.siteUrl,
        telephone: clinic.phone,
        email: clinic.email,
        address: {
            '@type': 'PostalAddress',
            streetAddress: clinic.address.streetAddress,
            addressLocality: clinic.address.addressLocality,
            addressRegion: clinic.address.addressRegion,
            postalCode: clinic.address.postalCode,
            addressCountry: clinic.address.addressCountry,
        },
        geo: {
            '@type': 'GeoCoordinates',
            latitude: clinic.geo.latitude,
            longitude: clinic.geo.longitude,
        },
        openingHoursSpecification: clinic.openingHours.map((hours) => ({
            '@type': 'OpeningHoursSpecification',
            dayOfWeek: hours.dayOfWeek,
            opens: hours.opens,
            closes: hours.closes,
        })),
        priceRange: clinic.priceRange,
        currenciesAccepted: clinic.currenciesAccepted.join(', '),
        paymentAccepted: clinic.paymentAccepted.join(', '),
        medicalSpecialty: clinic.medicalSpecialties,
        image: buildImageUrl(clinic.image),
        logo: clinic.logo,
        hasMap: clinic.mapUrl,
        sameAs: clinic.socialLinks.map((link) => link.url),
        founder: {
            '@type': 'Person',
            name: 'dr n. med. Artur Śliwiński',
            jobTitle: 'Specialist in Plastic, Reconstructive and Aesthetic Surgery',
        },
        foundingDate: clinic.foundingDate,
        areaServed: [
            {
                '@type': 'Country',
                name: 'Poland',
            },
            {
                '@type': 'Country',
                name: 'Germany',
            },
            {
                '@type': 'GeoCircle',
                geoMidpoint: {
                    '@type': 'GeoCoordinates',
                    latitude: clinic.geo.latitude,
                    longitude: clinic.geo.longitude,
                },
                geoRadius: '500 km',
            },
        ],
        isAcceptingNewPatients: true,
        availableService: clinic.medicalSpecialties.map((specialty) => ({
            '@type': 'MedicalTherapy',
            name: specialty,
        })),
        // availableLanguage is critical for medical-travel SEO
        availableLanguage: ['Polish', 'English', 'German'],
    };
}

// ─── LocalBusiness Schema (extended) ────────────────────────────────────────────

export function buildLocalBusinessSchema(nap?: ClinicNap): JsonLd {
    const clinic = resolveClinic(nap);

    return {
        '@context': 'https://schema.org',
        '@type': 'LocalBusiness',
        '@id': `${SEO_CONFIG.siteUrl}/#local-business`,
        identifier: 'local-business-primary',
        name: clinic.name,
        description: SEO_CONFIG.defaultDescription,
        url: SEO_CONFIG.siteUrl,
        telephone: clinic.phone,
        email: clinic.email,
        address: {
            '@type': 'PostalAddress',
            streetAddress: clinic.address.streetAddress,
            addressLocality: clinic.address.addressLocality,
            addressRegion: clinic.address.addressRegion,
            postalCode: clinic.address.postalCode,
            addressCountry: clinic.address.addressCountry,
        },
        geo: {
            '@type': 'GeoCoordinates',
            latitude: clinic.geo.latitude,
            longitude: clinic.geo.longitude,
        },
        openingHoursSpecification: clinic.openingHours.map((hours) => ({
            '@type': 'OpeningHoursSpecification',
            dayOfWeek: hours.dayOfWeek,
            opens: hours.opens,
            closes: hours.closes,
        })),
        priceRange: clinic.priceRange,
        image: buildImageUrl(clinic.image),
        logo: clinic.logo,
        hasMap: clinic.mapUrl,
        sameAs: clinic.socialLinks.map((link) => link.url),
    };
}

// ─── Physician Schema ───────────────────────────────────────────────────────────

export function buildPhysicianSchema(doctor: DoctorProfile, nap?: ClinicNap): JsonLd {
    const schema: JsonLd = {
        '@context': 'https://schema.org',
        '@type': 'Physician',
        '@id': `${SEO_CONFIG.siteUrl}/zespol/${doctor.slug}#physician`,
        identifier: `physician-${doctor.slug}`,
        name: doctor.name,
        jobTitle: doctor.title,
        description: doctor.description,
        url: buildCanonicalUrl(`/zespol/${doctor.slug}`),
        medicalSpecialty: doctor.medicalSpecialty.map((specialty) => ({
            '@type': 'MedicalSpecialty',
            name: specialty,
        })),
        worksFor: {
            '@type': 'MedicalClinic',
            '@id': `${SEO_CONFIG.siteUrl}/#medical-clinic`,
            name: resolveClinic(nap).name,
        },
    };

    if (doctor.image) {
        schema.image = buildImageUrl(doctor.image);
    }

    if (doctor.education) {
        schema.hasCredential = {
            '@type': 'EducationalOccupationalCredential',
            credentialCategory: 'Medical Degree',
            name: doctor.education,
        };
    }

    if (doctor.affiliations?.length) {
        schema.affiliation = doctor.affiliations.map((org) => ({
            '@type': 'Organization',
            name: org,
        }));
    }

    if (doctor.yearsOfExperience) {
        schema.knowsAbout = doctor.medicalSpecialty;
        (schema as Record<string, unknown>)['experienceYears'] = doctor.yearsOfExperience;
    }

    if (doctor.medicalLicense) {
        schema.hasCredential = {
            '@type': 'EducationalOccupationalCredential',
            credentialCategory: 'Medical License',
            name: doctor.medicalLicense,
        };
    }

    // availableLanguage is critical for medical-travel SEO
    if (doctor.languages?.length) {
        schema.availableLanguage = doctor.languages;
    }

    return schema;
}

// ─── MedicalProcedure Schema ────────────────────────────────────────────────────

export function buildMedicalProcedureSchema(
    procedure: ProcedureDefinition,
    options?: { locale?: string; nap?: ClinicNap }
): JsonLd {
    const locale = options?.locale ?? 'pl';
    const origin = getSiteUrlForLocale(locale);
    const pageUrl = buildLocalizedAbsoluteUrl(`/procedures/${procedure.slug}`, locale);
    const physicianPage = `${origin}${toLocalePrefixedPath('/team/dr-artur-sliwinski', locale)}`;
    const clinic = resolveClinic(options?.nap);

    const schema: JsonLd = {
        '@context': 'https://schema.org',
        '@type': 'MedicalProcedure',
        '@id': `${pageUrl}#medical-procedure`,
        identifier: `medical-procedure-${procedure.slug}`,
        name: procedure.nameEn,
        alternateName: procedure.name,
        description: procedure.description,
        url: pageUrl,
        procedureType: 'https://schema.org/SurgicalProcedure',
        status: 'https://schema.org/ActiveActionStatus',
        performedBy: {
            '@type': 'Physician',
            name: 'dr n. med. Artur Śliwiński',
            '@id': `${physicianPage}#physician`,
        },
        howPerformed: {
            '@type': 'MedicalClinic',
            '@id': `${origin}/#medical-clinic`,
            name: clinic.name,
        },
    };

    if (procedure.bodyLocation) {
        schema.bodyLocation = {
            '@type': 'AnatomicalStructure',
            name: procedure.bodyLocation,
        };
    }

    if (procedure.preparation) {
        schema.preparation = procedure.preparation;
    }

    if (procedure.followUp) {
        schema.followup = procedure.followUp;
    }

    if (procedure.risks?.length) {
        schema.risks = procedure.risks.join('; ');
    }

    if (procedure.expectedResults) {
        schema.expectedPrognosis = procedure.expectedResults;
    }

    if (procedure.image) {
        schema.image = buildImageUrl(procedure.image);
    }

    return schema;
}

// ─── HowTo Schema (for Pre-Op Preparation Instructions) ───────────────────────

export interface HowToStep {
    name: string;
    text: string;
    url?: string;
    image?: string;
}

export interface HowToSupply {
    name: string;
    description?: string;
}

export interface HowToTool {
    name: string;
    description?: string;
}

export interface ProcedurePreparationData {
    procedureName: string;
    procedureSlug: string;
    description?: string;
    totalTime?: string; // ISO 8601 duration, e.g., "P2W" for 2 weeks
    estimatedCost?: {
        currency: string;
        value: string;
    };
    steps: HowToStep[];
    supplies?: HowToSupply[];
    tools?: HowToTool[];
    image?: string;
    video?: string;
}

/**
 * Build HowTo schema for procedure preparation instructions.
 * Critical for medical-travel SEO - helps international patients
 * understand what they need to do before traveling for surgery.
 *
 * @see https://schema.org/HowTo
 */
export function buildProcedurePreparationHowTo(
    data: ProcedurePreparationData,
    options?: { locale?: string; nap?: ClinicNap }
): JsonLd {
    const locale = options?.locale ?? 'pl';
    const origin = getSiteUrlForLocale(locale);
    const pageUrl = buildLocalizedAbsoluteUrl(
        `/procedures/${data.procedureSlug}/preparation`,
        locale
    );

    const schema: JsonLd = {
        '@context': 'https://schema.org',
        '@type': 'HowTo',
        '@id': `${pageUrl}#howto-preparation`,
        identifier: `howto-preparation-${data.procedureSlug}`,
        name: `How to Prepare for ${data.procedureName}`,
        headline: `Pre-Operative Preparation Guide: ${data.procedureName}`,
        description:
            data.description ||
            `Step-by-step preparation instructions for ${data.procedureName} at Art Medical Center. Essential guide for medical travel patients.`,
        url: pageUrl,
        image: data.image ? buildImageUrl(data.image) : undefined,
        video: data.video
            ? {
                  '@type': 'VideoObject',
                  contentUrl: data.video,
              }
            : undefined,
        totalTime: data.totalTime,
        estimatedCost: data.estimatedCost
            ? {
                  '@type': 'MonetaryAmount',
                  currency: data.estimatedCost.currency,
                  value: data.estimatedCost.value,
              }
            : undefined,
        step: data.steps.map((step, index) => ({
            '@type': 'HowToStep',
            position: index + 1,
            name: step.name,
            text: step.text,
            url: step.url || `${pageUrl}#step-${index + 1}`,
            ...(step.image
                ? {
                      image: {
                          '@type': 'ImageObject',
                          url: buildImageUrl(step.image),
                      },
                  }
                : {}),
        })),
        // Medical context
        about: {
            '@type': 'MedicalProcedure',
            name: data.procedureName,
            '@id': `${origin}/procedures/${data.procedureSlug}#medical-procedure`,
        },
        // Reference the performing clinic
        provider: {
            '@type': 'MedicalClinic',
            '@id': `${origin}/#medical-clinic`,
            name: resolveClinic(options?.nap).name,
        },
        // Audience - medical travelers
        audience: {
            '@type': 'MedicalAudience',
            audienceType: 'Patient',
            geographicArea: {
                '@type': 'Country',
                name: 'International',
            },
        },
        // Medical travel specific
        educationalLevel: 'Patient',
        inLanguage: ['pl-PL', 'en-US', 'de-DE'],
    };

    // Add supplies if provided
    if (data.supplies?.length) {
        schema.supply = data.supplies.map((supply) => ({
            '@type': 'HowToSupply',
            name: supply.name,
            ...(supply.description ? { description: supply.description } : {}),
        }));
    }

    // Add tools if provided
    if (data.tools?.length) {
        schema.tool = data.tools.map((tool) => ({
            '@type': 'HowToTool',
            name: tool.name,
            ...(tool.description ? { description: tool.description } : {}),
        }));
    }

    return schema;
}

// ─── FAQPage Schema ─────────────────────────────────────────────────────────────

export function buildFAQSchema(faqs: FAQItem[]): JsonLd {
    return {
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        '@id': `${SEO_CONFIG.siteUrl}/#faq`,
        identifier: 'faq-primary',
        mainEntity: faqs.map((faq) => ({
            '@type': 'Question',
            name: faq.question,
            acceptedAnswer: {
                '@type': 'Answer',
                text: faq.answer,
            },
        })),
    };
}

// ─── BreadcrumbList Schema ──────────────────────────────────────────────────────

export function buildBreadcrumbSchema(items: BreadcrumbItem[]): JsonLd {
    return {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        '@id': `${SEO_CONFIG.siteUrl}/#breadcrumb`,
        identifier: 'breadcrumb-primary',
        itemListElement: items.map((item, index) => ({
            '@type': 'ListItem',
            position: index + 1,
            name: item.name,
            item: item.url,
        })),
    };
}

// ─── MedicalWebPage / Article Schema ────────────────────────────────────────────

export function buildArticleSchema(article: ArticleMeta, nap?: ClinicNap): JsonLd {
    return {
        '@context': 'https://schema.org',
        '@type': 'MedicalWebPage',
        '@id': `${SEO_CONFIG.siteUrl}/aktualnosci/${article.slug}#medical-webpage`,
        identifier: `medical-webpage-${article.slug}`,
        headline: article.title,
        description: article.description,
        url: buildCanonicalUrl(`/aktualnosci/${article.slug}`),
        datePublished: article.publishedDate,
        dateModified: article.modifiedDate || article.publishedDate,
        author: {
            '@type': 'Person',
            name: article.authorName,
            ...(article.authorSlug
                ? { url: buildCanonicalUrl(`/zespol/${article.authorSlug}`) }
                : {}),
        },
        ...(article.reviewerName
            ? {
                  reviewedBy: {
                      '@type': 'Physician',
                      name: article.reviewerName,
                  },
              }
            : {}),
        publisher: {
            '@type': 'Organization',
            name: resolveClinic(nap).name,
            logo: {
                '@type': 'ImageObject',
                url: resolveClinic(nap).logo,
            },
        },
        image: article.image ? buildImageUrl(article.image) : SEO_CONFIG.defaultImage,
        inLanguage: 'pl-PL',
        isPartOf: {
            '@type': 'WebSite',
            name: SEO_CONFIG.siteName,
            url: SEO_CONFIG.siteUrl,
        },
        ...(article.keywords?.length ? { keywords: article.keywords.join(', ') } : {}),
        about: {
            '@type': 'MedicalSpecialty',
            name: 'Plastic Surgery',
        },
        lastReviewed: article.modifiedDate || article.publishedDate,
        medicalAudience: {
            '@type': 'MedicalAudience',
            audienceType: 'Patient',
        },
    };
}

// ─── WebSite Schema (for sitelinks search) ──────────────────────────────────────

export function buildWebSiteSchema(): JsonLd {
    return {
        '@context': 'https://schema.org',
        '@type': 'WebSite',
        '@id': `${SEO_CONFIG.siteUrl}/#website`,
        identifier: 'website-primary',
        name: SEO_CONFIG.siteName,
        alternateName: SEO_CONFIG.siteNameShort,
        url: SEO_CONFIG.siteUrl,
        publisher: {
            '@type': 'Organization',
            '@id': `${SEO_CONFIG.siteUrl}/#medical-clinic`,
        },
        inLanguage: ['pl-PL', 'en-US', 'de-DE'],
    };
}

// ─── ImageGallery Schema ────────────────────────────────────────────────────────

export function buildImageGallerySchema(images: { url: string; caption: string }[]): JsonLd {
    return {
        '@context': 'https://schema.org',
        '@type': 'ImageGallery',
        '@id': `${SEO_CONFIG.siteUrl}/galeria#image-gallery`,
        identifier: 'image-gallery-primary',
        name: 'Before & After Gallery – Art Medical Center',
        description:
            'Before and after photos of plastic surgery and aesthetic medicine procedures at Art Medical Center AMC.',
        url: buildCanonicalUrl('/galeria'),
        image: images.map((img) => ({
            '@type': 'ImageObject',
            contentUrl: buildImageUrl(img.url),
            caption: img.caption,
        })),
        isPartOf: {
            '@type': 'WebSite',
            '@id': `${SEO_CONFIG.siteUrl}/#website`,
        },
    };
}

// ─── Organization Schema (for E-E-A-T) ─────────────────────────────────────────

export function buildOrganizationSchema(): JsonLd {
    const { clinic } = SEO_CONFIG;

    return {
        '@context': 'https://schema.org',
        '@type': 'Organization',
        '@id': `${SEO_CONFIG.siteUrl}/#organization`,
        identifier: 'organization-primary',
        name: clinic.name,
        legalName: clinic.legalName,
        url: SEO_CONFIG.siteUrl,
        logo: clinic.logo,
        contactPoint: {
            '@type': 'ContactPoint',
            telephone: clinic.phone,
            email: clinic.email,
            contactType: 'customer service',
            areaServed: ['PL', 'DE', 'GB'],
            availableLanguage: ['Polish', 'English', 'German'],
        },
        sameAs: clinic.socialLinks.map((link) => link.url),
        address: {
            '@type': 'PostalAddress',
            streetAddress: clinic.address.streetAddress,
            addressLocality: clinic.address.addressLocality,
            addressRegion: clinic.address.addressRegion,
            postalCode: clinic.address.postalCode,
            addressCountry: clinic.address.addressCountry,
        },
    };
}

// ─── Location Interface ─────────────────────────────────────────────────────────

export interface LocationData {
    id: number;
    name: string;
    slug: string;
    type: 'city' | 'region' | 'country' | 'metro_area' | 'district';
    country: string;
    countryCode: string;
    region?: string;
    regionCode?: string;
    postalCode?: string;
    latitude?: string | number;
    longitude?: string | number;
    population?: number;
    distanceFromClinicKm?: number;
    parkingInfo?: string;
    publicTransportInfo?: string;
    accommodationInfo?: string;
    nearbyLandmarks?: string[];
}

function buildLocationPlace(location: LocationData): JsonLd {
    return {
        '@type': 'Place',
        '@id': `${SEO_CONFIG.siteUrl}/locations/${location.slug}#place`,
        name: location.name,
        address: {
            '@type': 'PostalAddress',
            addressLocality: location.name,
            ...(location.region ? { addressRegion: location.region } : {}),
            addressCountry: location.country,
        },
        ...(location.latitude && location.longitude
            ? {
                  geo: {
                      '@type': 'GeoCoordinates',
                      latitude: Number(location.latitude),
                      longitude: Number(location.longitude),
                  },
              }
            : {}),
        ...(location.nearbyLandmarks && location.nearbyLandmarks.length > 0
            ? {
                  landmark: location.nearbyLandmarks.map((name) => ({
                      '@type': 'LandmarkOrHistoricalBuilding',
                      name,
                  })),
              }
            : {}),
    };
}

// ─── Location-Aware MedicalProcedure Schema ─────────────────────────────────────

export interface LocationProcedureData extends ProcedureDefinition {
    locationContext?: {
        preparation?: string;
        followUp?: string;
        localConsiderations?: string;
        parkingInfo?: string;
        transportInfo?: string;
    };
}

export function buildLocationAwareProcedureSchema(
    procedure: LocationProcedureData,
    location?: LocationData,
    options?: { locale?: string; nap?: ClinicNap }
): JsonLd {
    const locale = options?.locale ?? 'pl';
    const baseSchema = buildMedicalProcedureSchema(procedure, { locale, nap: options?.nap });

    if (!location) {
        return baseSchema;
    }

    // Enhance with location context
    const locationPlace = buildLocationPlace(location);
    const pageUrl = buildLocalizedAbsoluteUrl(
        `/procedures/${procedure.slug}/${location.slug}`,
        locale
    );

    const schema: JsonLd = {
        ...baseSchema,
        '@id': `${pageUrl}#medical-procedure`,
        identifier: `medical-procedure-${procedure.slug}-${location.slug}`,
        url: pageUrl,
        mainEntityOfPage: pageUrl,
        // Add availableAt for location
        availableAt: ((): JsonLd => {
            const _clinic = resolveClinic(options?.nap);
            return {
                '@type': 'MedicalClinic',
                '@id': `${buildLocalizedAbsoluteUrl(`/locations/${location.slug}`, locale)}#medical-clinic`,
                name: _clinic.name,
                address: {
                    '@type': 'PostalAddress',
                    streetAddress: _clinic.address.streetAddress,
                    addressLocality: _clinic.address.addressLocality,
                    addressRegion: _clinic.address.addressRegion,
                    postalCode: _clinic.address.postalCode,
                    addressCountry: _clinic.address.addressCountry,
                },
                geo: {
                    '@type': 'GeoCoordinates',
                    latitude: _clinic.geo.latitude,
                    longitude: _clinic.geo.longitude,
                },
                areaServed: locationPlace,
            };
        })(),
        // Add areaServed for the target location
        areaServed: locationPlace,
        contentLocation: locationPlace,
    };

    // Add location-specific preparation if available
    if (procedure.locationContext?.preparation) {
        schema.preparation =
            `${baseSchema.preparation || ''}\n\n${procedure.locationContext.preparation}`.trim();
    }

    // Add location-specific followup if available
    if (procedure.locationContext?.followUp) {
        schema.followup =
            `${baseSchema.followup || ''}\n\n${procedure.locationContext.followUp}`.trim();
    }

    // Add speakable markup for voice search
    schema.speakable = {
        '@type': 'SpeakableSpecification',
        cssSelector: ['.procedure-summary', '.procedure-preparation', '.procedure-recovery'],
        xpath: ['/html/head/title', "//div[@class='procedure-summary']"],
    };

    return schema;
}

// ─── Service Area Schema ────────────────────────────────────────────────────────

export function buildServiceAreaSchema(locations: LocationData[], nap?: ClinicNap): JsonLd {
    const clinic = resolveClinic(nap);

    return {
        '@context': 'https://schema.org',
        '@type': 'MedicalClinic',
        '@id': `${SEO_CONFIG.siteUrl}/#medical-clinic-service-area`,
        identifier: 'medical-clinic-service-area',
        name: `${clinic.name} - Service Area`,
        url: SEO_CONFIG.siteUrl,
        address: {
            '@type': 'PostalAddress',
            streetAddress: clinic.address.streetAddress,
            addressLocality: clinic.address.addressLocality,
            addressRegion: clinic.address.addressRegion,
            postalCode: clinic.address.postalCode,
            addressCountry: clinic.address.addressCountry,
        },
        geo: {
            '@type': 'GeoCoordinates',
            latitude: clinic.geo.latitude,
            longitude: clinic.geo.longitude,
        },
        areaServed: [
            // Primary 500km service area
            {
                '@type': 'GeoCircle',
                name: 'Primary Service Area',
                geoMidpoint: {
                    '@type': 'GeoCoordinates',
                    latitude: clinic.geo.latitude,
                    longitude: clinic.geo.longitude,
                },
                geoRadius: '500 km',
            },
            // Individual cities
            ...locations
                .filter((loc) => loc.type === 'city')
                .map((loc) => ({
                    '@type': 'City' as const,
                    name: loc.name,
                    ...(loc.latitude && loc.longitude
                        ? {
                              geo: {
                                  '@type': 'GeoCoordinates' as const,
                                  latitude: Number(loc.latitude),
                                  longitude: Number(loc.longitude),
                              },
                          }
                        : {}),
                })),
        ],
    };
}

// ─── Location-Aware FAQ Schema with Speakable Markup ────────────────────────────

export interface LocationFAQItem extends FAQItem {
    speakableQuestion?: string; // Optimized for voice search
    speakableAnswer?: string;
    keywords?: string[];
    category?: string;
}

export function buildLocationFAQSchema(faqs: LocationFAQItem[], _location?: LocationData): JsonLd {
    const mainEntity = faqs.map((faq) => {
        const item: JsonLd = {
            '@type': 'Question',
            name: faq.question,
            ...(faq.speakableQuestion
                ? {
                      speakable: {
                          '@type': 'SpeakableSpecification',
                          cssSelector: ['.faq-question'],
                      },
                  }
                : {}),
            acceptedAnswer: {
                '@type': 'Answer',
                text: faq.answer,
                ...(faq.speakableAnswer
                    ? {
                          speakable: {
                              '@type': 'SpeakableSpecification',
                              cssSelector: ['.faq-answer'],
                          },
                      }
                    : {}),
            },
        };

        // Add about field for category
        if (faq.category) {
            item.about = {
                '@type': 'Thing',
                name: faq.category,
            };
        }

        // Add keywords as mentions
        if (faq.keywords?.length) {
            item.keywords = faq.keywords.join(', ');
        }

        return item;
    });

    const schema: JsonLd = {
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        '@id': `${SEO_CONFIG.siteUrl}/#location-faq`,
        identifier: 'location-faq-primary',
        mainEntity,
    };

    // Add speakable sections for the whole FAQ
    if (faqs.some((f) => f.speakableQuestion || f.speakableAnswer)) {
        schema.speakable = {
            '@type': 'SpeakableSpecification',
            cssSelector: ['.faq-section', '.faq-question', '.faq-answer'],
        };
    }

    return schema;
}

// ─── Local Business Schema with Service Area ────────────────────────────────────

export interface AggregateRatingData {
    ratingValue: number;
    reviewCount: number;
    bestRating?: number;
    worstRating?: number;
}

export function buildLocationLocalBusinessSchema(
    location?: LocationData,
    procedureCount?: number,
    aggregateRating?: AggregateRatingData,
    nap?: ClinicNap
): JsonLd {
    const clinic = resolveClinic(nap);
    const locationPlace = location ? buildLocationPlace(location) : undefined;

    const schema: JsonLd = {
        '@context': 'https://schema.org',
        '@type': 'LocalBusiness',
        '@id': location
            ? `${SEO_CONFIG.siteUrl}/lokalizacja/${location.slug}#local-business-${location.slug}`
            : `${SEO_CONFIG.siteUrl}/#local-business`,
        ...(location ? { identifier: `local-business-${location.slug}` } : {}),
        name: location ? `${clinic.name} - ${location.name}` : clinic.name,
        description: location
            ? `Art Medical Center serves patients from ${location.name} and surrounding areas with world-class plastic surgery and aesthetic medicine.`
            : SEO_CONFIG.defaultDescription,
        url: location ? buildCanonicalUrl(`/lokalizacja/${location.slug}`) : SEO_CONFIG.siteUrl,
        telephone: clinic.phone,
        email: clinic.email,
        address: {
            '@type': 'PostalAddress',
            streetAddress: clinic.address.streetAddress,
            addressLocality: clinic.address.addressLocality,
            addressRegion: clinic.address.addressRegion,
            postalCode: clinic.address.postalCode,
            addressCountry: clinic.address.addressCountry,
        },
        geo: {
            '@type': 'GeoCoordinates',
            latitude: clinic.geo.latitude,
            longitude: clinic.geo.longitude,
        },
        openingHoursSpecification: clinic.openingHours.map((hours) => ({
            '@type': 'OpeningHoursSpecification',
            dayOfWeek: hours.dayOfWeek,
            opens: hours.opens,
            closes: hours.closes,
        })),
        priceRange: clinic.priceRange,
        image: buildImageUrl(clinic.image),
        logo: clinic.logo,
        hasMap: clinic.mapUrl,
        sameAs: clinic.socialLinks.map((link) => link.url),
        // Add speakable for voice search
        speakable: {
            '@type': 'SpeakableSpecification',
            cssSelector: ['.clinic-name', '.clinic-description', '.clinic-contact'],
        },
        ...(aggregateRating
            ? {
                  aggregateRating: {
                      '@type': 'AggregateRating',
                      ratingValue: aggregateRating.ratingValue,
                      reviewCount: aggregateRating.reviewCount,
                      bestRating: aggregateRating.bestRating ?? 5,
                      worstRating: aggregateRating.worstRating ?? 1,
                  },
              }
            : {}),
    };

    // Add service area for location pages
    if (location) {
        const locationAreas: JsonLd[] = [locationPlace as JsonLd];

        // Location-specific GeoCircle derived from distanceFromClinicKm
        if (location.latitude && location.longitude) {
            const radiusKm = location.distanceFromClinicKm
                ? Math.min(location.distanceFromClinicKm * 0.3, 80)
                : 50;
            locationAreas.push({
                '@type': 'GeoCircle',
                name: `${location.name} service radius`,
                geoMidpoint: {
                    '@type': 'GeoCoordinates',
                    latitude: Number(location.latitude),
                    longitude: Number(location.longitude),
                },
                geoRadius: `${Math.round(radiusKm)} km`,
            });
        }

        schema.areaServed = locationAreas.length === 1 ? locationAreas[0] : locationAreas;
        schema.contentLocation = locationPlace;

        // Add estimated distance
        if (location.distanceFromClinicKm) {
            (schema as Record<string, unknown>)['additionalProperty'] = {
                '@type': 'PropertyValue',
                name: 'Distance from Clinic',
                value: `${location.distanceFromClinicKm} km`,
                unitCode: 'KMT',
            };
        }
    }

    // Add aggregate service info
    if (procedureCount) {
        schema.numberOfEmployees = {
            '@type': 'QuantitativeValue',
            value: procedureCount,
            unitText: 'procedures available',
        };
    }

    return schema;
}

// ─── Review Schema for Location Testimonials ────────────────────────────────────

export interface LocationTestimonialData {
    id: string | number;
    patientName: string;
    patientLocation: string;
    procedureName: string;
    content: string;
    rating: number;
    datePublished: string;
    imageUrl?: string;
    travelDistanceKm?: number;
}

export function buildLocationReviewSchema(
    testimonial: LocationTestimonialData,
    location?: LocationData,
    nap?: ClinicNap
): JsonLd {
    const locationSuffix = location ? `-${location.slug}` : '';
    const locationPlace = location ? buildLocationPlace(location) : undefined;
    const procedureSlug = testimonial.procedureName
        .trim()
        .toLowerCase()
        .replace(/\s+/g, '-')
        .replace(/[^a-z0-9-]/g, '');

    const schema: JsonLd = {
        '@context': 'https://schema.org',
        '@type': 'Review',
        '@id': `${SEO_CONFIG.siteUrl}/testimonials/${testimonial.id}${locationSuffix}#review`,
        identifier: `review-${testimonial.id}${locationSuffix}`,
        author: {
            '@type': 'Person',
            name: testimonial.patientName,
            address: {
                '@type': 'PostalAddress',
                addressLocality: testimonial.patientLocation,
            },
        },
        reviewRating: {
            '@type': 'Rating',
            ratingValue: testimonial.rating,
            bestRating: 5,
        },
        reviewBody: testimonial.content,
        datePublished: testimonial.datePublished,
        itemReviewed: {
            '@type': 'MedicalProcedure',
            name: testimonial.procedureName,
            ...(location
                ? {
                      '@id': `${SEO_CONFIG.siteUrl}/zabiegi/${procedureSlug}${locationSuffix}#medical-procedure`,
                  }
                : {}),
            provider: {
                '@type': 'MedicalClinic',
                '@id': location
                    ? `${SEO_CONFIG.siteUrl}/locations/${location.slug}#medical-clinic`
                    : `${SEO_CONFIG.siteUrl}/#medical-clinic`,
                name: resolveClinic(nap).name,
            },
        },
        publisher: {
            '@type': 'Organization',
            name: resolveClinic(nap).name,
        },
    };

    if (testimonial.imageUrl) {
        schema.image = buildImageUrl(testimonial.imageUrl);
    }

    // Add location context
    if (location) {
        schema.about = locationPlace;
        schema.spatialCoverage = locationPlace;
    }

    if (testimonial.travelDistanceKm) {
        (schema as Record<string, unknown>)['additionalProperty'] = {
            '@type': 'PropertyValue',
            name: 'Travel Distance',
            value: `${testimonial.travelDistanceKm} km`,
            unitCode: 'KMT',
        };
    }

    // Add speakable for voice search
    schema.speakable = {
        '@type': 'SpeakableSpecification',
        cssSelector: ['.review-body', '.review-rating'],
    };

    return schema;
}

// ─── Aggregate Rating Schema for Location ───────────────────────────────────────

export function buildLocationAggregateRatingSchema(
    ratingValue: number,
    reviewCount: number,
    location?: LocationData,
    nap?: ClinicNap
): JsonLd {
    return {
        '@context': 'https://schema.org',
        '@type': 'AggregateRating',
        '@id': location
            ? `${SEO_CONFIG.siteUrl}/lokalizacja/${location.slug}#aggregate-rating`
            : `${SEO_CONFIG.siteUrl}/#aggregate-rating`,
        ...(location ? { identifier: `aggregate-rating-${location.slug}` } : {}),
        ratingValue: Number(ratingValue.toFixed(1)),
        reviewCount: reviewCount,
        bestRating: 5,
        worstRating: 1,
        itemReviewed: location
            ? {
                  '@type': 'MedicalClinic',
                  '@id': `${SEO_CONFIG.siteUrl}/lokalizacja/${location.slug}#local-business-${location.slug}`,
                  name: `${resolveClinic(nap).name} - ${location.name}`,
              }
            : {
                  '@type': 'MedicalClinic',
                  '@id': `${SEO_CONFIG.siteUrl}/#medical-clinic`,
                  name: resolveClinic(nap).name,
              },
    };
}

// ─── Breadcrumb Schema with Location Support ────────────────────────────────────

export interface LocationBreadcrumbItem extends BreadcrumbItem {
    locationSlug?: string;
}

export function buildLocationBreadcrumbSchema(
    items: LocationBreadcrumbItem[],
    currentLocation?: LocationData
): JsonLd {
    return {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        '@id': currentLocation
            ? `${SEO_CONFIG.siteUrl}/locations/${currentLocation.slug}#breadcrumb`
            : `${SEO_CONFIG.siteUrl}/#breadcrumb`,
        itemListElement: items.map((item, index) => {
            const listItem: JsonLd = {
                '@type': 'ListItem',
                position: index + 1,
                name: item.name,
                item: item.url,
            };

            // Add location context to breadcrumb
            if (item.locationSlug && currentLocation) {
                listItem.item = {
                    '@type': 'WebPage',
                    '@id': item.url,
                    name: item.name,
                    about: {
                        '@type': 'City',
                        name: currentLocation.name,
                    },
                };
            }

            return listItem;
        }),
    };
}

// ─── Medical Web Page Schema with Location Context ──────────────────────────────

export interface LocationArticleMeta extends ArticleMeta {
    location?: LocationData;
    speakableSections?: string[];
}

export function buildLocationArticleSchema(article: LocationArticleMeta): JsonLd {
    const baseSchema = buildArticleSchema(article);

    const schema: JsonLd = {
        ...baseSchema,
    };

    // Add location context
    if (article.location) {
        const locationPlace = buildLocationPlace(article.location);

        schema['@id'] =
            `${SEO_CONFIG.siteUrl}/blog/${article.slug}/${article.location.slug}#news-article`;
        schema.identifier = `news-article-${article.slug}-${article.location.slug}`;
        schema.url = `${SEO_CONFIG.siteUrl}/blog/${article.slug}/${article.location.slug}`;
        schema.mainEntityOfPage = schema.url;
        schema.about = locationPlace;
        schema.contentLocation = locationPlace;

        // Add spatial coverage
        (schema as Record<string, unknown>)['spatialCoverage'] = {
            ...locationPlace,
        };
    }

    // Add speakable sections
    if (article.speakableSections?.length) {
        schema.speakable = {
            '@type': 'SpeakableSpecification',
            cssSelector: article.speakableSections,
        };
    }

    return schema;
}

// ─── Combined Location Page Schema ──────────────────────────────────────────────

export interface LocationPageData {
    location: LocationData;
    procedures?: ProcedureDefinition[];
    testimonials?: LocationTestimonialData[];
    faqs?: LocationFAQItem[];
    averageRating?: number;
    reviewCount?: number;
}

export function buildLocationPageSchema(data: LocationPageData): JsonLd[] {
    const schemas: JsonLd[] = [];

    // LocalBusiness schema
    schemas.push(buildLocationLocalBusinessSchema(data.location, data.procedures?.length));

    // Service area
    schemas.push(buildServiceAreaSchema([data.location]));

    // Aggregate rating if available
    if (data.averageRating && data.reviewCount) {
        schemas.push(
            buildLocationAggregateRatingSchema(data.averageRating, data.reviewCount, data.location)
        );
    }

    // Individual reviews
    if (data.testimonials?.length) {
        for (const testimonial of data.testimonials.slice(0, 3)) {
            schemas.push(buildLocationReviewSchema(testimonial, data.location));
        }
    }

    // FAQ schema
    if (data.faqs?.length) {
        schemas.push(buildLocationFAQSchema(data.faqs, data.location));
    }

    return schemas;
}

// ─── E-E-A-T Author Schema ──────────────────────────────────────────────────────

export function buildAuthorSchema(name: string, credentials?: string, imageUrl?: string): JsonLd {
    const identifierSlug = slugifyIdentifier(name) || 'author';

    const schema: JsonLd = {
        '@context': 'https://schema.org',
        '@type': 'Person',
        '@id': `${SEO_CONFIG.siteUrl}/authors/${identifierSlug}#author`,
        identifier: `author-${identifierSlug}`,
        name,
        ...(credentials
            ? {
                  hasCredential: {
                      '@type': 'EducationalOccupationalCredential',
                      credentialCategory: 'Medical Degree',
                      name: credentials,
                  },
              }
            : {}),
    };

    if (imageUrl) {
        schema.image = buildImageUrl(imageUrl);
    }

    return schema;
}

// ─── Medical Audience Schema ────────────────────────────────────────────────────

export function buildMedicalAudienceSchema(
    audienceType: 'Patient' | 'Clinician' | 'Researcher' = 'Patient'
): JsonLd {
    return {
        '@context': 'https://schema.org',
        '@type': 'MedicalAudience',
        '@id': `${SEO_CONFIG.siteUrl}/#medical-audience-${audienceType.toLowerCase()}`,
        identifier: `medical-audience-${audienceType.toLowerCase()}`,
        audienceType,
        healthCondition: {
            '@type': 'MedicalCondition',
            name: 'Cosmetic Concerns',
        },
    };
}

// ─── Utility: Combine Multiple Schemas ──────────────────────────────────────────

export function combineSchemas(schemas: JsonLd[]): JsonLd {
    const graph = schemas.flatMap((schema) => extractGraphNodes(schema));

    if (graph.length === 0) {
        return {
            '@context': 'https://schema.org',
            '@graph': [],
        };
    }

    if (graph.length === 1) {
        return {
            '@context': 'https://schema.org',
            ...graph[0],
        };
    }

    return {
        '@context': 'https://schema.org',
        '@graph': graph,
    };
}

// ─── Utility: Safe JSON-LD Script Tag ───────────────────────────────────────────

export function generateJsonLdScript(schema: JsonLd | JsonLd[], nonce?: string): string {
    const data = Array.isArray(schema) ? combineSchemas(schema) : schema;

    return buildJsonLdScriptTag(data, true, nonce);
}
