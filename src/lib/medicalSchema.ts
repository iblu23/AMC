/**
 * @deprecated Import from '@/domains/seo' instead.
 * This file re-exports from the SEO domain module for backward compatibility.
 */
export {
    buildMedicalClinicSchema,
    buildLocalBusinessSchema,
    buildPhysicianSchema,
    buildMedicalProcedureSchema,
    buildFAQSchema,
    buildBreadcrumbSchema,
    buildArticleSchema,
    buildWebSiteSchema,
    buildImageGallerySchema,
    buildOrganizationSchema,
    buildLocationAwareProcedureSchema,
    buildServiceAreaSchema,
    buildLocationFAQSchema,
    buildLocationLocalBusinessSchema,
    buildLocationReviewSchema,
    buildLocationAggregateRatingSchema,
    buildLocationBreadcrumbSchema,
    buildLocationArticleSchema,
    buildLocationPageSchema,
    buildAuthorSchema,
    buildMedicalAudienceSchema,
    combineSchemas,
    generateJsonLdScript,
} from '@/domains/seo/services/medicalSchema';
export type {
    JsonLd,
    BreadcrumbItem,
    ArticleMeta,
    FAQItem,
    LocationData,
    LocationProcedureData,
    LocationFAQItem,
    LocationTestimonialData,
    LocationBreadcrumbItem,
    LocationArticleMeta,
    LocationPageData,
} from '@/domains/seo/services/medicalSchema';
