/**
 * SEO Domain — Validation
 *
 * SEO-specific validation functions. Currently, validation logic is
 * embedded within the service modules (analyzeSeo, analyzeStaffSeo,
 * buildSeoSentinelReport, validateSchemaCompleteness, etc.).
 *
 * This file re-exports the validation-oriented functions for
 * domain-pattern consistency.
 */

export { analyzeSeo } from '../services/procedureSeo';
export { analyzeStaffSeo } from '../services/staffSeo';
export { buildSeoSentinelReport, validateSchemaIdentityGeo } from '../services/seoSentinel';
export {
    validateSchemaCompleteness,
    monitorLocationCannibalization,
    detectDuplicateContent,
} from '../services/seoQuality';

// Schema.org medical vocabulary validators
export {
    zMedicalProcedureSchema,
    zMedicalTherapySchema,
    zPhysicianSchema,
    zMedicalClinicSchema,
    zMedicalBusinessSchema,
    zMedicalWebPageSchema,
    validateSchemaMarkupForEntity,
    coerceSchemaMarkupForEntity,
    detectEntityType,
    MedicalSchemaValidators,
} from './schemaMarkupVocabulary';
export type {
    ValidatedMedicalProcedureSchema,
    ValidatedMedicalTherapySchema,
    ValidatedPhysicianSchema,
    ValidatedMedicalClinicSchema,
    ValidatedMedicalBusinessSchema,
    ValidatedMedicalWebPageSchema,
    SchemaValidationResult,
    SchemaValidationSuccess,
    SchemaValidationFailure,
} from './schemaMarkupVocabulary';
