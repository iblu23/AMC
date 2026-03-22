/**
 * @deprecated Import from '@/domains/seo' instead.
 * This file re-exports from the SEO domain module for backward compatibility.
 */
export {
    generateSeoSlug,
    generateCanonicalUrl,
    SEO_LIMITS,
    analyzeSeo,
    buildProcedureJsonLd,
    buildProcedureBreadcrumbJsonLd,
    autoGenerateSeoFields,
} from '@/domains/seo/services/procedureSeo';
export type {
    SeoLevel,
    SeoFieldScore,
    SeoAnalysis,
    SeoInputData,
    ProcedureJsonLdInput,
} from '@/domains/seo/services/procedureSeo';
