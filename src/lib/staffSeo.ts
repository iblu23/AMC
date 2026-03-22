/**
 * @deprecated Import from '@/domains/seo' instead.
 * This file re-exports from the SEO domain module for backward compatibility.
 */
export {
    generateSeoSlug,
    SEO_LIMITS,
    analyzeStaffSeo,
    generateStaffCanonicalUrl,
    autoGenerateStaffSeoFields,
    buildStaffJsonLd,
    buildStaffPersonSchema,
    extractStaffSchemaMarkup,
    buildStaffBreadcrumbJsonLd,
} from '@/domains/seo/services/staffSeo';
export type {
    SeoLevel,
    SeoFieldScore,
    StaffSeoInputData,
    StaffSeoAnalysis,
    StaffJsonLdInput,
    StaffPersonSchemaInput,
} from '@/domains/seo/services/staffSeo';
