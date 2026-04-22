/**
 * Schema.org Medical Vocabulary — Zod Validators
 *
 * Validates the `schema_markup` JSON field before persistence, ensuring
 * every entity carries the correct Schema.org @type and its required fields.
 *
 * Usage:
 *   const result = validateSchemaMarkupForEntity('procedure', rawJson);
 *   if (!result.success) console.error(result.errors);
 *
 * Entity-to-validator mapping:
 *   procedure        → zMedicalProcedureSchema
 *   therapy          → zMedicalTherapySchema
 *   physician        → zPhysicianSchema
 *   location_clinic  → zMedicalClinicSchema
 *   location_business→ zMedicalBusinessSchema
 *   patient_content  → zMedicalWebPageSchema
 */

import { z } from 'zod';
import type {
    MedicalSchemaEntityType,
    MedicalProcedureSchemaObject,
    MedicalTherapySchemaObject,
    PhysicianSchemaObject,
    MedicalClinicSchemaObject,
    MedicalBusinessSchemaObject,
    MedicalWebPageSchemaObject,
} from '../types/schemaVocabulary';

// ─── Shared primitives ─────────────────────────────────────────────────────────

/** Matches ISO 8601 full-date (YYYY-MM-DD) or full datetime. */
const zIso8601Date = z
    .string()
    .regex(
        /^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:\d{2})?)?$/,
        'Must be a valid ISO 8601 date (YYYY-MM-DD or full datetime)'
    );

const zSchemaOrgContext = z.literal('https://schema.org');

const zSchemaOrgRef = z
    .object({
        '@type': z.string(),
        '@id': z.string().url().optional(),
        name: z.string().optional(),
    })
    .passthrough();

const zPostalAddress = z
    .object({
        '@type': z.literal('PostalAddress'),
        streetAddress: z.string().optional(),
        addressLocality: z.string().optional(),
        addressRegion: z.string().optional(),
        postalCode: z.string().optional(),
        addressCountry: z.string().optional(),
    })
    .optional();

const zGeoCoordinates = z
    .object({
        '@type': z.literal('GeoCoordinates'),
        latitude: z.union([z.string(), z.number()]),
        longitude: z.union([z.string(), z.number()]),
    })
    .optional();

const zOpeningHoursSpec = z.object({
    '@type': z.literal('OpeningHoursSpecification'),
    dayOfWeek: z.union([z.string(), z.array(z.string())]),
    opens: z.string(),
    closes: z.string(),
});

// ─── MedicalProcedure ─────────────────────────────────────────────────────────

export const zMedicalProcedureSchema = z
    .object({
        '@context': zSchemaOrgContext,
        '@type': z.literal('MedicalProcedure'),
        '@id': z.string().optional(),
        name: z.string().min(1, 'Procedure name is required'),
        url: z.string().url('Procedure URL must be a valid absolute URL'),
        alternateName: z.string().optional(),
        description: z.string().optional(),
        procedureType: z.string().optional(),
        status: z.string().optional(),
        bodyLocation: z.union([zSchemaOrgRef, z.string()]).optional(),
        preparation: z.string().optional(),
        followup: z.string().optional(),
        risks: z.string().optional(),
        expectedPrognosis: z.string().optional(),
        performedBy: zSchemaOrgRef.optional(),
        howPerformed: zSchemaOrgRef.optional(),
        image: z.union([z.string().url(), zSchemaOrgRef]).optional(),
        availableAt: zSchemaOrgRef.optional(),
        areaServed: zSchemaOrgRef.optional(),
        contentLocation: zSchemaOrgRef.optional(),
        identifier: z.string().optional(),
    })
    .passthrough();

export type ValidatedMedicalProcedureSchema = z.infer<typeof zMedicalProcedureSchema>;

// ─── MedicalTherapy ──────────────────────────────────────────────────────────

export const zMedicalTherapySchema = z
    .object({
        '@context': zSchemaOrgContext,
        '@type': z.literal('MedicalTherapy'),
        '@id': z.string().optional(),
        name: z.string().min(1, 'Therapy name is required'),
        url: z.string().url('Therapy URL must be a valid absolute URL'),
        alternateName: z.string().optional(),
        description: z.string().optional(),
        procedureType: z.string().optional(),
        status: z.string().optional(),
        bodyLocation: z.union([zSchemaOrgRef, z.string()]).optional(),
        preparation: z.string().optional(),
        followup: z.string().optional(),
        risks: z.string().optional(),
        expectedPrognosis: z.string().optional(),
        performedBy: zSchemaOrgRef.optional(),
        howPerformed: zSchemaOrgRef.optional(),
        image: z.union([z.string().url(), zSchemaOrgRef]).optional(),
        indication: z.union([zSchemaOrgRef, z.string()]).optional(),
        contraindication: z.string().optional(),
        seriousAdverseOutcome: z.union([zSchemaOrgRef, z.string()]).optional(),
        identifier: z.string().optional(),
    })
    .passthrough();

export type ValidatedMedicalTherapySchema = z.infer<typeof zMedicalTherapySchema>;

// ─── Physician ────────────────────────────────────────────────────────────────

export const zPhysicianSchema = z
    .object({
        '@context': zSchemaOrgContext,
        '@type': z.literal('Physician'),
        '@id': z.string().optional(),
        name: z.string().min(1, 'Physician name is required'),
        url: z.string().url('Physician profile URL must be a valid absolute URL'),
        jobTitle: z.string().optional(),
        description: z.string().optional(),
        image: z.union([z.string().url(), zSchemaOrgRef]).optional(),
        telephone: z.string().optional(),
        email: z.string().email().optional(),
        medicalSpecialty: z.union([zSchemaOrgRef, z.array(zSchemaOrgRef)]).optional(),
        worksFor: zSchemaOrgRef.optional(),
        affiliation: z.union([zSchemaOrgRef, z.array(zSchemaOrgRef)]).optional(),
        hasCredential: z.union([zSchemaOrgRef, z.array(zSchemaOrgRef)]).optional(),
        knowsAbout: z.union([z.string(), z.array(z.string())]).optional(),
        areaServed: z.union([z.string(), z.array(z.string())]).optional(),
        alumniOf: z.union([zSchemaOrgRef, z.array(zSchemaOrgRef)]).optional(),
        honorificSuffix: z.string().optional(),
        memberOf: z.union([zSchemaOrgRef, z.array(zSchemaOrgRef)]).optional(),
        sameAs: z.union([z.string().url(), z.array(z.string().url())]).optional(),
        identifier: z.string().optional(),
    })
    .passthrough();

export type ValidatedPhysicianSchema = z.infer<typeof zPhysicianSchema>;

// ─── MedicalClinic ────────────────────────────────────────────────────────────

export const zMedicalClinicSchema = z
    .object({
        '@context': zSchemaOrgContext,
        '@type': z.literal('MedicalClinic'),
        '@id': z.string().optional(),
        name: z.string().min(1, 'Clinic name is required'),
        url: z.string().url('Clinic URL must be a valid absolute URL'),
        alternateName: z.string().optional(),
        description: z.string().optional(),
        telephone: z.string().optional(),
        email: z.string().email().optional(),
        address: zPostalAddress,
        geo: zGeoCoordinates,
        openingHoursSpecification: z
            .union([zOpeningHoursSpec, z.array(zOpeningHoursSpec)])
            .optional(),
        priceRange: z.string().optional(),
        currenciesAccepted: z.string().optional(),
        paymentAccepted: z.string().optional(),
        medicalSpecialty: z
            .union([z.string(), z.array(z.string()), zSchemaOrgRef, z.array(zSchemaOrgRef)])
            .optional(),
        availableService: z.union([zSchemaOrgRef, z.array(zSchemaOrgRef)]).optional(),
        image: z.union([z.string().url(), zSchemaOrgRef]).optional(),
        logo: z.union([z.string().url(), zSchemaOrgRef]).optional(),
        hasMap: z.string().url().optional(),
        sameAs: z.union([z.string().url(), z.array(z.string().url())]).optional(),
        founder: zSchemaOrgRef.optional(),
        foundingDate: z.string().optional(),
        areaServed: z.union([zSchemaOrgRef, z.array(zSchemaOrgRef)]).optional(),
        isAcceptingNewPatients: z.boolean().optional(),
        containedInPlace: zSchemaOrgRef.optional(),
        identifier: z.string().optional(),
    })
    .passthrough();

export type ValidatedMedicalClinicSchema = z.infer<typeof zMedicalClinicSchema>;

// ─── MedicalBusiness ─────────────────────────────────────────────────────────

export const zMedicalBusinessSchema = z
    .object({
        '@context': zSchemaOrgContext,
        '@type': z.literal('MedicalBusiness'),
        '@id': z.string().optional(),
        name: z.string().min(1, 'Business name is required'),
        url: z.string().url('Business URL must be a valid absolute URL'),
        alternateName: z.string().optional(),
        description: z.string().optional(),
        telephone: z.string().optional(),
        email: z.string().email().optional(),
        address: zPostalAddress,
        geo: zGeoCoordinates,
        openingHoursSpecification: z
            .union([zOpeningHoursSpec, z.array(zOpeningHoursSpec)])
            .optional(),
        priceRange: z.string().optional(),
        medicalSpecialty: z
            .union([z.string(), z.array(z.string()), zSchemaOrgRef, z.array(zSchemaOrgRef)])
            .optional(),
        availableService: z.union([zSchemaOrgRef, z.array(zSchemaOrgRef)]).optional(),
        image: z.union([z.string().url(), zSchemaOrgRef]).optional(),
        logo: z.union([z.string().url(), zSchemaOrgRef]).optional(),
        sameAs: z.union([z.string().url(), z.array(z.string().url())]).optional(),
        areaServed: z.union([zSchemaOrgRef, z.array(zSchemaOrgRef)]).optional(),
        identifier: z.string().optional(),
    })
    .passthrough();

export type ValidatedMedicalBusinessSchema = z.infer<typeof zMedicalBusinessSchema>;

// ─── MedicalWebPage ────────────────────────────────────────────────────────────

/**
 * `reviewedBy` must be @type Physician or Person.
 * `lastReviewed` must be a valid ISO 8601 date.
 * Both are required for YMYL / patient-content pages.
 */
export const zMedicalWebPageSchema = z
    .object({
        '@context': zSchemaOrgContext,
        '@type': z.literal('MedicalWebPage'),
        '@id': z.string().optional(),
        name: z.string().optional(),
        headline: z.string().optional(),
        url: z.string().url('Page URL must be a valid absolute URL'),
        description: z.string().optional(),
        lastReviewed: zIso8601Date,
        reviewedBy: z
            .object({
                '@type': z.enum(['Physician', 'Person']),
                '@id': z.string().url().optional(),
                name: z.string().min(1, 'Reviewer name is required'),
                url: z.string().url().optional(),
            })
            .passthrough(),
        datePublished: zIso8601Date.optional(),
        dateModified: zIso8601Date.optional(),
        author: zSchemaOrgRef.optional(),
        publisher: zSchemaOrgRef.optional(),
        image: z.union([z.string().url(), zSchemaOrgRef]).optional(),
        inLanguage: z.string().optional(),
        keywords: z.string().optional(),
        about: zSchemaOrgRef.optional(),
        medicalAudience: zSchemaOrgRef.optional(),
        isPartOf: zSchemaOrgRef.optional(),
        speakable: zSchemaOrgRef.optional(),
        identifier: z.string().optional(),
    })
    .refine((d) => !!(d.name ?? d.headline), {
        message: 'Either "name" or "headline" is required on MedicalWebPage',
        path: ['name'],
    })
    .passthrough();

export type ValidatedMedicalWebPageSchema = z.infer<typeof zMedicalWebPageSchema>;

// ─── Dispatch map ─────────────────────────────────────────────────────────────

type EntityValidatorMap = {
    procedure: typeof zMedicalProcedureSchema;
    therapy: typeof zMedicalTherapySchema;
    physician: typeof zPhysicianSchema;
    location_clinic: typeof zMedicalClinicSchema;
    location_business: typeof zMedicalBusinessSchema;
    patient_content: typeof zMedicalWebPageSchema;
};

const ENTITY_VALIDATORS: EntityValidatorMap = {
    procedure: zMedicalProcedureSchema,
    therapy: zMedicalTherapySchema,
    physician: zPhysicianSchema,
    location_clinic: zMedicalClinicSchema,
    location_business: zMedicalBusinessSchema,
    patient_content: zMedicalWebPageSchema,
};

// ─── Validation result types ─────────────────────────────────────────────────

export type SchemaValidationSuccess<T> = {
    success: true;
    data: T;
};

export type SchemaValidationFailure = {
    success: false;
    errors: Array<{ path: string; message: string }>;
    /** Raw Zod issues for detailed logging. */
    rawIssues: z.ZodIssue[];
};

export type SchemaValidationResult<T> = SchemaValidationSuccess<T> | SchemaValidationFailure;

// ─── Return type map ─────────────────────────────────────────────────────────

type EntityReturnMap = {
    procedure: MedicalProcedureSchemaObject;
    therapy: MedicalTherapySchemaObject;
    physician: PhysicianSchemaObject;
    location_clinic: MedicalClinicSchemaObject;
    location_business: MedicalBusinessSchemaObject;
    patient_content: MedicalWebPageSchemaObject;
};

// ─── Main dispatch validator ──────────────────────────────────────────────────

/**
 * Validates a `schema_markup` JSON value against the Zod schema for the
 * given AMC entity type.
 *
 * @param entityType - AMC entity context (e.g. 'procedure', 'physician')
 * @param rawInput   - Raw value from DB JSON column or API request body
 * @returns          Typed success result or structured error list
 *
 * @example
 * const result = validateSchemaMarkupForEntity('procedure', row.schemaMarkup);
 * if (result.success) {
 *   // result.data is MedicalProcedureSchemaObject
 * }
 */
export function validateSchemaMarkupForEntity<E extends MedicalSchemaEntityType>(
    entityType: E,
    rawInput: unknown
): SchemaValidationResult<EntityReturnMap[E]> {
    const validator = ENTITY_VALIDATORS[entityType];
    const parsed = validator.safeParse(rawInput);

    if (parsed.success) {
        return { success: true, data: parsed.data as unknown as EntityReturnMap[E] };
    }

    return {
        success: false,
        errors: parsed.error.issues.map((issue) => ({
            path: issue.path.map(String).join('.'),
            message: issue.message,
        })),
        rawIssues: parsed.error.issues,
    };
}

/**
 * Type-guard-style validator — returns the validated object or null.
 * Intended for non-throwing call sites (rendering, service layer pre-checks).
 */
export function coerceSchemaMarkupForEntity<E extends MedicalSchemaEntityType>(
    entityType: E,
    rawInput: unknown
): EntityReturnMap[E] | null {
    const result = validateSchemaMarkupForEntity(entityType, rawInput);
    return result.success ? result.data : null;
}

/**
 * Detects the entity type from a parsed schema object's `@type` field.
 * Returns null when the type is unknown or the input is not a valid object.
 */
export function detectEntityType(rawInput: unknown): MedicalSchemaEntityType | null {
    if (typeof rawInput !== 'object' || rawInput === null || Array.isArray(rawInput)) {
        return null;
    }
    const type = (rawInput as Record<string, unknown>)['@type'];
    switch (type) {
        case 'MedicalProcedure':
            return 'procedure';
        case 'MedicalTherapy':
            return 'therapy';
        case 'Physician':
            return 'physician';
        case 'MedicalClinic':
            return 'location_clinic';
        case 'MedicalBusiness':
            return 'location_business';
        case 'MedicalWebPage':
            return 'patient_content';
        default:
            return null;
    }
}

// Re-export Zod schemas together for convenience
export const MedicalSchemaValidators = ENTITY_VALIDATORS;
