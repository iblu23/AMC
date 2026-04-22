/**
 * SEO Domain — Type Definitions
 *
 * Re-exports all SEO-related types from the service modules.
 */

// Procedure SEO types
export type {
    SeoLevel,
    SeoFieldScore,
    SeoAnalysis,
    SeoInputData,
    ProcedureJsonLdInput,
} from '../services/procedureSeo';

// Staff SEO types
export type {
    StaffSeoInputData,
    StaffSeoAnalysis,
    StaffJsonLdInput,
    StaffPersonSchemaInput,
} from '../services/staffSeo';

// SEO Sentinel types
export type {
    SeoSentinelLevel,
    SeoSentinelProfile,
    SeoSentinelInput,
    SeoSentinelCheck,
    SeoSentinelReport,
    SchemaIdentityGeoQaResult,
} from '../services/seoSentinel';

// SEO Quality types
export type {
    DuplicateContentResult,
    IndexationStatus,
    ContentQualityScore,
    SchemaCompletenessResult,
    CannibalizationResult,
    QAReport,
} from '../services/seoQuality';

// Medical Schema types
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
} from '../services/medicalSchema';

// Schema.org medical vocabulary types
export type {
    Iso8601Date,
    SchemaOrgContext,
    SchemaOrgRef,
    PostalAddressSchemaObject,
    GeoCoordinatesSchemaObject,
    OpeningHoursSpecSchemaObject,
    MedicalProcedureSchemaObject,
    MedicalTherapySchemaObject,
    PhysicianSchemaObject,
    MedicalClinicSchemaObject,
    MedicalBusinessSchemaObject,
    MedicalWebPageSchemaObject,
    AnyMedicalSchemaObject,
    MedicalSchemaEntityType,
    ProcedureSchemaInput,
    TherapySchemaInput,
    PhysicianSchemaInput,
    LocationSchemaInput,
    PatientContentSchemaInput,
} from './schemaVocabulary';
export { MEDICAL_SCHEMA_TYPE_MAP } from './schemaVocabulary';

