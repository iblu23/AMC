/**
 * Advanced Schema Markup Engine for Local SEO
 * 
 * This module implements a modular, interconnected Schema.org architecture
 * using a unified @id referencing system to establish clear entity relationships.
 * 
 * Architecture:
 * - LocalBusiness: The core anchor entity (#business)
 * - Organization: Global entity (#organization)
 * - WebSite: Global entity (#website)
 * - BreadcrumbList: Site hierarchy (#breadcrumb)
 * - FAQPage: Rich snippets (#faq)
 * - Service: Linked to business via "provider"
 * - Review/AggregateRating: Linked to business via "itemReviewed"
 */

import type { locations, staff, procedures } from '@/db/schema';

// Infer types from schema
type Location = typeof locations.$inferSelect;
type Staff = typeof staff.$inferSelect;
type Procedure = typeof procedures.$inferSelect;

/**
 * Unified Entity IDs for @id referencing
 * These ensure consistent cross-referencing across all schema types
 */
export const ENTITY_IDS = {
    business: '#business',
    organization: '#organization',
    website: '#website',
    service: '#service',
    physician: '#physician',
    procedure: '#procedure',
    faq: '#faq',
    breadcrumb: '#breadcrumb',
} as const;

export type EntityId = typeof ENTITY_IDS[keyof typeof ENTITY_IDS];

/**
 * Opening hours specification
 */
export interface OpeningHoursSpec {
    dayOfWeek: string[];
    opens: string;
    closes: string;
}

/**
 * LocalBusiness configuration
 */
export interface LocalBusinessConfig {
    name: string;
    description: string;
    telephone: string;
    email: string;
    streetAddress: string;
    addressLocality: string;
    addressRegion: string;
    postalCode: string;
    addressCountry: string;
    latitude: number;
    longitude: number;
    openingHours: OpeningHoursSpec[];
    priceRange: string;
}

/**
 * Organization configuration
 */
export interface OrganizationConfig {
    name: string;
    url: string;
    logo: string;
    sameAs: string[];
}

/**
 * WebSite configuration
 */
export interface WebSiteConfig {
    name: string;
    url: string;
    searchUrl: string;
}

/**
 * FAQ item
 */
export interface FAQItem {
    question: string;
    answer: string;
}

/**
 * Breadcrumb item
 */
export interface BreadcrumbItem {
    name: string;
    url: string;
}

/**
 * Review configuration
 */
export interface ReviewConfig {
    enabled: boolean;
    ratingValue: number;
    reviewCount: number;
    bestRating: number;
    worstRating: number;
}

/**
 * Complete schema configuration
 */
export interface SchemaConfig {
    localBusiness: LocalBusinessConfig;
    organization: OrganizationConfig;
    website: WebSiteConfig;
    faq: {
        enabled: boolean;
        items: FAQItem[];
    };
    breadcrumb: {
        enabled: boolean;
        items: BreadcrumbItem[];
    };
    reviews: ReviewConfig;
    entityIds: typeof ENTITY_IDS;
}

/**
 * Schema builder context
 */
export interface SchemaContext {
    baseUrl: string;
    pageUrl: string;
    location: Location;
    doctor: Staff;
    procedure: Procedure;
}

/**
 * Builds the complete Schema.org JSON-LD structure
 */
export function buildCompleteSchema(
    config: SchemaConfig,
    context: SchemaContext
): Record<string, unknown> {
    const schemas: Record<string, unknown>[] = [
        buildLocalBusinessSchema(config, context),
        buildOrganizationSchema(config, context),
        buildWebSiteSchema(config, context),
        buildPhysicianSchema(config, context),
        buildMedicalProcedureSchema(config, context),
    ];

    if (config.breadcrumb.enabled) {
        schemas.push(buildBreadcrumbSchema(config, context));
    }

    if (config.faq.enabled && config.faq.items.length > 0) {
        schemas.push(buildFAQSchema(config, context));
    }

    if (config.reviews.enabled) {
        schemas.push(buildAggregateRatingSchema(config, context));
    }

    return {
        '@context': 'https://schema.org',
        '@graph': schemas,
    };
}

/**
 * Builds the LocalBusiness schema (core entity)
 */
function buildLocalBusinessSchema(
    config: SchemaConfig,
    context: SchemaContext
): Record<string, unknown> {
    const { localBusiness, entityIds } = config;
    const { pageUrl, location } = context;

    return {
        '@type': 'MedicalClinic',
        '@id': `${pageUrl}${entityIds.business}`,
        name: `${localBusiness.name} — ${location.name}`,
        description: localBusiness.description,
        url: pageUrl,
        telephone: localBusiness.telephone,
        email: localBusiness.email,
        address: {
            '@type': 'PostalAddress',
            streetAddress: localBusiness.streetAddress,
            addressLocality: location.name,
            addressRegion: location.region || localBusiness.addressRegion,
            postalCode: location.postalCode || localBusiness.postalCode,
            addressCountry: location.countryCode || localBusiness.addressCountry,
        },
        geo: {
            '@type': 'GeoCoordinates',
            latitude: location.latitude || localBusiness.latitude,
            longitude: location.longitude || localBusiness.longitude,
        },
        openingHoursSpecification: localBusiness.openingHours.map((oh) => ({
            '@type': 'OpeningHoursSpecification',
            dayOfWeek: oh.dayOfWeek,
            opens: oh.opens,
            closes: oh.closes,
        })),
        priceRange: localBusiness.priceRange,
        image: context.doctor.imageUrl || context.procedure.imageUrl,
        areaServed: {
            '@type': 'Place',
            name: location.name,
        },
        parentOrganization: {
            '@id': `${context.baseUrl}${entityIds.organization}`,
        },
    };
}

/**
 * Builds the Organization schema (global entity)
 */
function buildOrganizationSchema(
    config: SchemaConfig,
    context: SchemaContext
): Record<string, unknown> {
    const { organization, entityIds } = config;

    return {
        '@type': 'MedicalOrganization',
        '@id': `${context.baseUrl}${entityIds.organization}`,
        name: organization.name,
        url: organization.url,
        logo: organization.logo,
        sameAs: organization.sameAs,
    };
}

/**
 * Builds the WebSite schema (global entity)
 */
function buildWebSiteSchema(
    config: SchemaConfig,
    context: SchemaContext
): Record<string, unknown> {
    const { website, entityIds } = config;

    return {
        '@type': 'WebSite',
        '@id': `${context.baseUrl}${entityIds.website}`,
        name: website.name,
        url: website.url,
        potentialAction: {
            '@type': 'SearchAction',
            target: website.searchUrl,
            'query-input': 'required name=search_term_string',
        },
    };
}

/**
 * Builds the Physician schema
 */
function buildPhysicianSchema(
    config: SchemaConfig,
    context: SchemaContext
): Record<string, unknown> {
    const { entityIds } = config;
    const { pageUrl, doctor } = context;

    return {
        '@type': 'Physician',
        '@id': `${pageUrl}${entityIds.physician}`,
        name: doctor.name,
        jobTitle: doctor.title,
        description: doctor.bio,
        image: doctor.imageUrl,
        worksFor: {
            '@id': `${pageUrl}${entityIds.business}`,
        },
    };
}

/**
 * Builds the MedicalProcedure schema
 */
function buildMedicalProcedureSchema(
    config: SchemaConfig,
    context: SchemaContext
): Record<string, unknown> {
    const { entityIds } = config;
    const { pageUrl, procedure } = context;

    return {
        '@type': 'MedicalProcedure',
        '@id': `${pageUrl}${entityIds.procedure}`,
        name: procedure.name,
        description: procedure.description,
        procedureType: procedure.category,
        performer: {
            '@id': `${pageUrl}${entityIds.physician}`,
        },
        provider: {
            '@id': `${pageUrl}${entityIds.business}`,
        },
        image: procedure.imageUrl,
    };
}

/**
 * Builds the BreadcrumbList schema
 */
function buildBreadcrumbSchema(
    config: SchemaConfig,
    context: SchemaContext
): Record<string, unknown> {
    const { entityIds } = config;
    const { baseUrl, pageUrl, location, doctor, procedure } = context;

    return {
        '@type': 'BreadcrumbList',
        '@id': `${pageUrl}${entityIds.breadcrumb}`,
        itemListElement: [
            {
                '@type': 'ListItem',
                position: 1,
                name: 'Home',
                item: baseUrl,
            },
            {
                '@type': 'ListItem',
                position: 2,
                name: 'Locations',
                item: `${baseUrl}/locations`,
            },
            {
                '@type': 'ListItem',
                position: 3,
                name: location.name,
                item: `${baseUrl}/locations/${location.slug}`,
            },
            {
                '@type': 'ListItem',
                position: 4,
                name: `${doctor.name} — ${procedure.name}`,
                item: pageUrl,
            },
        ],
    };
}

/**
 * Builds the FAQPage schema
 */
function buildFAQSchema(
    config: SchemaConfig,
    context: SchemaContext
): Record<string, unknown> {
    const { entityIds, faq } = config;
    const { pageUrl } = context;

    return {
        '@type': 'FAQPage',
        '@id': `${pageUrl}${entityIds.faq}`,
        mainEntity: faq.items.map((item) => ({
            '@type': 'Question',
            name: item.question,
            acceptedAnswer: {
                '@type': 'Answer',
                text: item.answer,
            },
        })),
    };
}

/**
 * Builds the AggregateRating schema
 */
function buildAggregateRatingSchema(
    config: SchemaConfig,
    context: SchemaContext
): Record<string, unknown> {
    const { entityIds, reviews } = config;
    const { pageUrl } = context;

    return {
        '@type': 'AggregateRating',
        '@id': `${pageUrl}#aggregate-rating`,
        itemReviewed: {
            '@id': `${pageUrl}${entityIds.business}`,
        },
        ratingValue: reviews.ratingValue,
        reviewCount: reviews.reviewCount,
        bestRating: reviews.bestRating,
        worstRating: reviews.worstRating,
    };
}

/**
 * Validates schema configuration for completeness
 */
export function validateSchemaConfig(config: SchemaConfig): { valid: boolean; errors: string[] } {
    const errors: string[] = [];

    // Validate LocalBusiness
    if (!config.localBusiness.name) {
        errors.push('LocalBusiness name is required');
    }
    if (!config.localBusiness.telephone) {
        errors.push('LocalBusiness telephone is required');
    }
    if (!config.localBusiness.latitude || !config.localBusiness.longitude) {
        errors.push('LocalBusiness geo coordinates are required');
    }

    // Validate Organization
    if (!config.organization.name) {
        errors.push('Organization name is required');
    }
    if (!config.organization.url) {
        errors.push('Organization URL is required');
    }

    // Validate WebSite
    if (!config.website.name) {
        errors.push('WebSite name is required');
    }

    return {
        valid: errors.length === 0,
        errors,
    };
}

/**
 * Default schema configuration
 */
export const DEFAULT_SCHEMA_CONFIG: SchemaConfig = {
    localBusiness: {
        name: 'Art Medical Center',
        description: 'Premium aesthetic medicine and plastic surgery clinic serving international patients with world-class care.',
        telephone: '+48 91 820 20 20',
        email: 'kontakt@artmedicalcenter.pl',
        streetAddress: 'al. Wojska Polskiego 116',
        addressLocality: 'Szczecin',
        addressRegion: 'West Pomeranian Voivodeship',
        postalCode: '70-481',
        addressCountry: 'PL',
        latitude: 53.4285,
        longitude: 14.5528,
        openingHours: [
            {
                dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
                opens: '09:00',
                closes: '19:00',
            },
        ],
        priceRange: '€€€',
    },
    organization: {
        name: 'Art Medical Center',
        url: 'https://artmedicalcenter.pl',
        logo: 'https://artmedicalcenter.pl/logo.png',
        sameAs: [
            'https://www.facebook.com/artmedicalcenter',
            'https://www.instagram.com/artmedicalcenter',
            'https://www.linkedin.com/company/art-medical-center',
        ],
    },
    website: {
        name: 'Art Medical Center',
        url: 'https://artmedicalcenter.pl',
        searchUrl: 'https://artmedicalcenter.pl/search?q={search_term_string}',
    },
    faq: {
        enabled: true,
        items: [],
    },
    breadcrumb: {
        enabled: true,
        items: [],
    },
    reviews: {
        enabled: true,
        ratingValue: 4.8,
        reviewCount: 127,
        bestRating: 5,
        worstRating: 1,
    },
    entityIds: ENTITY_IDS,
};
