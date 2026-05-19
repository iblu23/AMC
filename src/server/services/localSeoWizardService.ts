import { db } from '@/db/drizzle';
import {
    doctorProcedureLandingPages,
    localSeoManualSelectionQueue,
    locations,
    staff,
    procedures,
} from '@/db/schema';
import { eq, and, sql } from 'drizzle-orm';
import { log } from '@/lib/logger';
import type { SchemaMarkupConfig, UrlConfig } from '@/components/admin/local-seo/wizard/types';

export interface CreateLandingPageInput {
    locationId: number;
    staffId: number;
    procedureId: number;
    pageSlug: string;
    schemaConfig: SchemaMarkupConfig;
    urlConfig: UrlConfig;
    titleVariant?: string;
    descriptionVariant?: string;
    h1Override?: string;
    focusKeywords?: string;
    createdBy: number;
}

export interface CreateLandingPageResult {
    id: number;
    url: string;
    pageSlug: string;
    locationId: number;
    staffId: number;
    procedureId: number;
    status: 'active' | 'pending_review' | 'draft';
}

/**
 * Creates a new Local SEO landing page with full schema markup.
 * This service handles the end-to-end creation of doctor-procedure-location landing pages.
 */
export async function createLocalSeoLandingPage(
    input: CreateLandingPageInput
): Promise<CreateLandingPageResult> {
    // Validate that the location, doctor, and procedure exist
    const [location, doctor, procedure] = await Promise.all([
        db.query.locations.findFirst({
            where: eq(locations.id, input.locationId),
        }),
        db.query.staff.findFirst({
            where: and(eq(staff.id, input.staffId), eq(staff.isDoctor, 1)),
        }),
        db.query.procedures.findFirst({
            where: eq(procedures.id, input.procedureId),
        }),
    ]);

    if (!location) {
        throw new Error(`Location with ID ${input.locationId} not found`);
    }
    if (!doctor) {
        throw new Error(`Doctor with ID ${input.staffId} not found or is not marked as a doctor`);
    }
    if (!procedure) {
        throw new Error(`Procedure with ID ${input.procedureId} not found`);
    }

    // Check for duplicate slug
    const existing = await db.query.doctorProcedureLandingPages.findFirst({
        where: and(
            eq(doctorProcedureLandingPages.locationId, input.locationId),
            eq(doctorProcedureLandingPages.pageSlug, input.pageSlug)
        ),
    });

    if (existing) {
        throw new Error(`A landing page with slug "${input.pageSlug}" already exists for this location`);
    }

    // Generate the full schema markup JSON
    const schemaMarkup = generateSchemaMarkupJson(input.schemaConfig, {
        location,
        doctor,
        procedure,
        pageSlug: input.pageSlug,
    });

    // Insert the landing page
    const result = await db.insert(doctorProcedureLandingPages).values({
        locationId: input.locationId,
        staffId: input.staffId,
        procedureId: input.procedureId,
        pageSlug: input.pageSlug,
        titleVariant: input.titleVariant,
        descriptionVariant: input.descriptionVariant,
        h1Override: input.h1Override,
        focusKeywords: input.focusKeywords,
        canonicalUrl: `/locations/${location.slug}/${input.pageSlug}`,
        schemaMarkup,
        customJsonLd: schemaMarkup,
        isAiAssisted: 0,
        isIndexed: 1,
        isPublished: 0, // Starts as draft, admin must publish
        status: 'draft',
        createdBy: input.createdBy,
    }).returning();

    const landingPage = result[0];

    // Also create a manual selection queue entry to track this creation
    await db.insert(localSeoManualSelectionQueue).values({
        selectionType: 'doctor_procedure_location',
        staffId: input.staffId,
        procedureId: input.procedureId,
        locationId: input.locationId,
        status: 'completed',
        doctorConfirmed: 1,
        procedureConfirmed: 1,
        locationConfirmed: 1,
        generatedDplpId: landingPage.id,
        selectedBy: input.createdBy,
        confirmedAt: new Date(),
        generatedAt: new Date(),
    });

    log.info('Local SEO landing page created', {
        route: 'localSeoWizardService.createLocalSeoLandingPage',
        landingPageId: landingPage.id,
        locationId: input.locationId,
        staffId: input.staffId,
        procedureId: input.procedureId,
        pageSlug: input.pageSlug,
    });

    return {
        id: landingPage.id,
        url: landingPage.canonicalUrl || `/locations/${location.slug}/${input.pageSlug}`,
        pageSlug: landingPage.pageSlug,
        locationId: landingPage.locationId,
        staffId: landingPage.staffId,
        procedureId: landingPage.procedureId,
        status: 'draft',
    };
}

/**
 * Generates the full Schema.org JSON-LD markup for a landing page.
 * Uses unified @id references for entity relationships.
 */
function generateSchemaMarkupJson(
    config: SchemaMarkupConfig,
    data: {
        location: typeof locations.$inferSelect;
        doctor: typeof staff.$inferSelect;
        procedure: typeof procedures.$inferSelect;
        pageSlug: string;
    }
): Record<string, unknown> {
    const baseUrl = 'https://artmedicalcenter.pl';
    const pageUrl = `${baseUrl}/locations/${data.location.slug}/${data.pageSlug}`;

    const schemas: Record<string, unknown>[] = [
        // 1. LocalBusiness (Core Entity)
        {
            '@type': 'MedicalClinic',
            '@id': `${pageUrl}${config.entityIds.business}`,
            name: `${config.localBusiness.name} — ${data.location.name}`,
            description: config.localBusiness.description,
            url: pageUrl,
            telephone: config.localBusiness.telephone,
            email: config.localBusiness.email,
            address: {
                '@type': 'PostalAddress',
                streetAddress: config.localBusiness.streetAddress,
                addressLocality: data.location.name,
                addressRegion: data.location.region || config.localBusiness.addressRegion,
                postalCode: data.location.postalCode || config.localBusiness.postalCode,
                addressCountry: data.location.countryCode || config.localBusiness.addressCountry,
            },
            geo: {
                '@type': 'GeoCoordinates',
                latitude: data.location.latitude || config.localBusiness.latitude,
                longitude: data.location.longitude || config.localBusiness.longitude,
            },
            openingHoursSpecification: config.localBusiness.openingHours.map((oh) => ({
                '@type': 'OpeningHoursSpecification',
                dayOfWeek: oh.dayOfWeek,
                opens: oh.opens,
                closes: oh.closes,
            })),
            priceRange: config.localBusiness.priceRange,
            image: data.doctor.imageUrl || data.procedure.imageUrl,
            areaServed: {
                '@type': 'Place',
                name: data.location.name,
            },
            parentOrganization: {
                '@id': `${baseUrl}${config.entityIds.organization}`,
            },
        },

        // 2. Organization (Global)
        {
            '@type': 'MedicalOrganization',
            '@id': `${baseUrl}${config.entityIds.organization}`,
            name: config.organization.name,
            url: config.organization.url,
            logo: config.organization.logo,
            sameAs: config.organization.sameAs,
        },

        // 3. WebSite (Global)
        {
            '@type': 'WebSite',
            '@id': `${baseUrl}${config.entityIds.website}`,
            name: config.website.name,
            url: config.website.url,
            potentialAction: {
                '@type': 'SearchAction',
                target: config.website.searchUrl,
                'query-input': 'required name=search_term_string',
            },
        },

        // 4. Physician
        {
            '@type': 'Physician',
            '@id': `${pageUrl}${config.entityIds.physician}`,
            name: data.doctor.name,
            jobTitle: data.doctor.title,
            description: data.doctor.bio,
            image: data.doctor.imageUrl,
            worksFor: {
                '@id': `${pageUrl}${config.entityIds.business}`,
            },
        },

        // 5. MedicalProcedure
        {
            '@type': 'MedicalProcedure',
            '@id': `${pageUrl}${config.entityIds.procedure}`,
            name: data.procedure.name,
            description: data.procedure.description,
            procedureType: data.procedure.category,
            performer: {
                '@id': `${pageUrl}${config.entityIds.physician}`,
            },
            provider: {
                '@id': `${pageUrl}${config.entityIds.business}`,
            },
            image: data.procedure.imageUrl,
        },
    ];

    // 6. BreadcrumbList (if enabled)
    if (config.breadcrumb.enabled) {
        schemas.push({
            '@type': 'BreadcrumbList',
            '@id': `${pageUrl}${config.entityIds.breadcrumb}`,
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
                    name: data.location.name,
                    item: `${baseUrl}/locations/${data.location.slug}`,
                },
                {
                    '@type': 'ListItem',
                    position: 4,
                    name: `${data.doctor.name} — ${data.procedure.name}`,
                    item: pageUrl,
                },
            ],
        });
    }

    // 7. FAQPage (if enabled and has items)
    if (config.faq.enabled && config.faq.items.length > 0) {
        schemas.push({
            '@type': 'FAQPage',
            '@id': `${pageUrl}${config.entityIds.faq}`,
            mainEntity: config.faq.items.map((faq) => ({
                '@type': 'Question',
                name: faq.question,
                acceptedAnswer: {
                    '@type': 'Answer',
                    text: faq.answer,
                },
            })),
        });
    }

    // 8. AggregateRating (if enabled)
    if (config.reviews.enabled) {
        schemas.push({
            '@type': 'AggregateRating',
            '@id': `${pageUrl}#aggregate-rating`,
            itemReviewed: {
                '@id': `${pageUrl}${config.entityIds.business}`,
            },
            ratingValue: config.reviews.ratingValue,
            reviewCount: config.reviews.reviewCount,
            bestRating: config.reviews.bestRating,
            worstRating: config.reviews.worstRating,
        });
    }

    return {
        '@context': 'https://schema.org',
        '@graph': schemas,
    };
}

/**
 * Gets all landing pages with their relationships for the wizard.
 */
export async function getLandingPagesForWizard(
    locationId?: number,
    staffId?: number,
    procedureId?: number
) {
    const conditions = [];
    
    if (locationId) {
        conditions.push(eq(doctorProcedureLandingPages.locationId, locationId));
    }
    if (staffId) {
        conditions.push(eq(doctorProcedureLandingPages.staffId, staffId));
    }
    if (procedureId) {
        conditions.push(eq(doctorProcedureLandingPages.procedureId, procedureId));
    }

    const pages = await db.query.doctorProcedureLandingPages.findMany({
        where: conditions.length > 0 ? and(...conditions) : undefined,
        with: {
            staff: true,
            procedure: true,
            location: true,
        },
        orderBy: [sql`${doctorProcedureLandingPages.createdAt} DESC`],
    });

    return pages;
}
