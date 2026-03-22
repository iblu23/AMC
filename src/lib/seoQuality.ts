/**
 * @deprecated Import from '@/domains/seo' instead.
 * This file re-exports from the SEO domain module for backward compatibility.
 */
export {
    detectDuplicateContent,
    ensureCanonicalTags,
    updateIndexationStatus,
    getUnindexedPages,
    calculateReadabilityScore,
    scoreContentQuality,
    validateSchemaCompleteness,
    monitorLocationCannibalization,
    generateQAReport,
} from '@/domains/seo/services/seoQuality';
export type {
    DuplicateContentResult,
    IndexationStatus,
    ContentQualityScore,
    SchemaCompletenessResult,
    CannibalizationResult,
    QAReport,
} from '@/domains/seo/services/seoQuality';
