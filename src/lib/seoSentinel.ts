/**
 * @deprecated Import from '@/domains/seo' instead.
 * This file re-exports from the SEO domain module for backward compatibility.
 */
export {
    validateSchemaIdentityGeo,
    buildSeoSentinelReport,
} from '@/domains/seo/services/seoSentinel';
export type {
    SeoSentinelLevel,
    SeoSentinelProfile,
    SeoSentinelInput,
    SeoSentinelCheck,
    SeoSentinelReport,
    SchemaIdentityGeoQaResult,
} from '@/domains/seo/services/seoSentinel';
