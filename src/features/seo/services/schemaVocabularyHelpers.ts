/**
 * Schema.org Medical Vocabulary — Typed Helper Builders
 *
 * Wraps the existing untyped builders from `medicalSchema.ts` with:
 *   1. Strongly-typed input interfaces from `schemaVocabulary.ts`
 *   2. Zod validation of the output (so any builder change gets caught early)
 *   3. Return types that narrow from generic `JsonLd` to the exact schema type
 *
 * Usage:
 *   import { buildTypedProcedureSchema } from '@/domains/seo/services/schemaVocabularyHelpers';
 *   const schema = buildTypedProcedureSchema({ name, url, slug, ... });
 *   // schema is MedicalProcedureSchemaObject
 */

import { SEO_CONFIG } from './seoConfig';
import { buildJsonLdScriptTag } from '@/lib/jsonLd';
import {
    validateSchemaMarkupForEntity,
    type SchemaValidationResult,
} from '../validation/schemaMarkupVocabulary';
import type {
    MedicalProcedureSchemaObject,
    MedicalTherapySchemaObject,
    PhysicianSchemaObject,
    MedicalClinicSchemaObject,
    MedicalBusinessSchemaObject,
    MedicalWebPageSchemaObject,
    ProcedureSchemaInput,
    TherapySchemaInput,
    PhysicianSchemaInput,
    LocationSchemaInput,
    PatientContentSchemaInput,
} from '../types/schemaVocabulary';

// ─── MedicalProcedure builder ─────────────────────────────────────────────────

/**
 * Build a validated MedicalProcedure schema object from typed input.
 */
export function buildTypedProcedureSchema(
    input: ProcedureSchemaInput
): SchemaValidationResult<MedicalProcedureSchemaObject> {
    const raw: Record<string, unknown> = {
        '@context': 'https://schema.org',
        '@type': 'MedicalProcedure',
        name: input.name,
        url: input.url,
        ...(input.alternateName ? { alternateName: input.alternateName } : {}),
        ...(input.description ? { description: input.description } : {}),
        ...(input.procedureType
            ? { procedureType: `https://schema.org/${input.procedureType}` }
            : {}),
        status: 'https://schema.org/ActiveActionStatus',
        ...(input.bodyLocation
            ? { bodyLocation: { '@type': 'AnatomicalStructure', name: input.bodyLocation } }
            : {}),
        ...(input.preparation ? { preparation: input.preparation } : {}),
        ...(input.followUp ? { followup: input.followUp } : {}),
        ...(input.risks?.length ? { risks: input.risks.join('; ') } : {}),
        ...(input.expectedPrognosis ? { expectedPrognosis: input.expectedPrognosis } : {}),
        ...(input.image ? { image: input.image } : {}),
    };

    if (input.physicianId || input.physicianName) {
        raw.performedBy = {
            '@type': 'Physician',
            ...(input.physicianId ? { '@id': input.physicianId } : {}),
            ...(input.physicianName ? { name: input.physicianName } : {}),
        };
    }

    if (input.clinicId) {
        raw.howPerformed = {
            '@type': 'MedicalClinic',
            '@id': input.clinicId,
            name: SEO_CONFIG.clinic.name,
        };
    }

    return validateSchemaMarkupForEntity('procedure', raw);
}

// ─── MedicalTherapy builder ───────────────────────────────────────────────────

/**
 * Build a validated MedicalTherapy schema object from typed input.
 */
export function buildTypedTherapySchema(
    input: TherapySchemaInput
): SchemaValidationResult<MedicalTherapySchemaObject> {
    const raw: Record<string, unknown> = {
        '@context': 'https://schema.org',
        '@type': 'MedicalTherapy',
        name: input.name,
        url: input.url,
        ...(input.alternateName ? { alternateName: input.alternateName } : {}),
        ...(input.description ? { description: input.description } : {}),
        ...(input.procedureType
            ? { procedureType: `https://schema.org/${input.procedureType}` }
            : {}),
        status: 'https://schema.org/ActiveActionStatus',
        ...(input.bodyLocation
            ? { bodyLocation: { '@type': 'AnatomicalStructure', name: input.bodyLocation } }
            : {}),
        ...(input.preparation ? { preparation: input.preparation } : {}),
        ...(input.followUp ? { followup: input.followUp } : {}),
        ...(input.risks?.length ? { risks: input.risks.join('; ') } : {}),
        ...(input.expectedPrognosis ? { expectedPrognosis: input.expectedPrognosis } : {}),
        ...(input.image ? { image: input.image } : {}),
        ...(input.indication
            ? { indication: { '@type': 'MedicalIndication', name: input.indication } }
            : {}),
        ...(input.contraindication ? { contraindication: input.contraindication } : {}),
    };

    if (input.physicianId || input.physicianName) {
        raw.performedBy = {
            '@type': 'Physician',
            ...(input.physicianId ? { '@id': input.physicianId } : {}),
            ...(input.physicianName ? { name: input.physicianName } : {}),
        };
    }

    if (input.clinicId) {
        raw.howPerformed = {
            '@type': 'MedicalClinic',
            '@id': input.clinicId,
            name: SEO_CONFIG.clinic.name,
        };
    }

    return validateSchemaMarkupForEntity('therapy', raw);
}

// ─── Physician builder ────────────────────────────────────────────────────────

/**
 * Build a validated Physician schema object.
 */
export function buildTypedPhysicianSchema(
    input: PhysicianSchemaInput
): SchemaValidationResult<PhysicianSchemaObject> {
    const raw: Record<string, unknown> = {
        '@context': 'https://schema.org',
        '@type': 'Physician',
        '@id': `${input.url}#physician`,
        identifier: `physician-${input.slug}`,
        name: input.name,
        url: input.url,
        ...(input.jobTitle ? { jobTitle: input.jobTitle } : {}),
        ...(input.description ? { description: input.description } : {}),
        ...(input.image ? { image: input.image } : {}),
        ...(input.telephone ? { telephone: input.telephone } : {}),
        ...(input.email ? { email: input.email } : {}),
        ...(input.sameAs?.length ? { sameAs: input.sameAs } : {}),
        worksFor: {
            '@type': 'MedicalClinic',
            '@id': `${SEO_CONFIG.siteUrl}/#medical-clinic`,
            name: SEO_CONFIG.clinic.name,
        },
    };

    if (input.medicalSpecialties?.length) {
        raw.medicalSpecialty = input.medicalSpecialties.map((s) => ({
            '@type': 'MedicalSpecialty',
            name: s,
        }));
    }

    if (input.education) {
        raw.hasCredential = {
            '@type': 'EducationalOccupationalCredential',
            credentialCategory: 'Medical Degree',
            name: input.education,
        };
    }

    if (input.medicalLicense) {
        // medicalLicense overrides education in hasCredential (matches existing builder logic)
        raw.hasCredential = {
            '@type': 'EducationalOccupationalCredential',
            credentialCategory: 'Medical License',
            name: input.medicalLicense,
        };
    }

    if (input.affiliations?.length) {
        raw.affiliation = input.affiliations.map((org) => ({
            '@type': 'Organization',
            name: org,
        }));
    }

    if (input.yearsOfExperience && input.medicalSpecialties?.length) {
        raw.knowsAbout = input.medicalSpecialties;
    }

    return validateSchemaMarkupForEntity('physician', raw);
}

// ─── MedicalClinic / MedicalBusiness builders ─────────────────────────────────

/**
 * Build a validated MedicalClinic or MedicalBusiness schema object.
 * Pass `type: 'MedicalClinic'` for primary clinic pages (the default).
 * Pass `type: 'MedicalBusiness'` for micro-site / secondary location pages.
 */
export function buildTypedLocationSchema(
    input: LocationSchemaInput
): SchemaValidationResult<MedicalClinicSchemaObject | MedicalBusinessSchemaObject> {
    const raw: Record<string, unknown> = {
        '@context': 'https://schema.org',
        '@type': input.type,
        name: input.name,
        url: input.url,
        ...(input.description ? { description: input.description } : {}),
        ...(input.telephone ? { telephone: input.telephone } : {}),
        ...(input.email ? { email: input.email } : {}),
        ...(input.priceRange ? { priceRange: input.priceRange } : {}),
        ...(input.image ? { image: input.image } : {}),
        ...(input.logo ? { logo: input.logo } : {}),
        ...(input.sameAs?.length ? { sameAs: input.sameAs } : {}),
    };

    // Address
    if (
        input.streetAddress ||
        input.addressLocality ||
        input.addressRegion ||
        input.postalCode ||
        input.addressCountry
    ) {
        raw.address = {
            '@type': 'PostalAddress',
            ...(input.streetAddress ? { streetAddress: input.streetAddress } : {}),
            ...(input.addressLocality ? { addressLocality: input.addressLocality } : {}),
            ...(input.addressRegion ? { addressRegion: input.addressRegion } : {}),
            ...(input.postalCode ? { postalCode: input.postalCode } : {}),
            ...(input.addressCountry ? { addressCountry: input.addressCountry } : {}),
        };
    }

    // Geo
    if (input.latitude != null && input.longitude != null) {
        raw.geo = {
            '@type': 'GeoCoordinates',
            latitude: input.latitude,
            longitude: input.longitude,
        };
    }

    // Specialties
    if (input.medicalSpecialties?.length) {
        raw.medicalSpecialty = input.medicalSpecialties;
    }

    // Available services
    if (input.availableServices?.length) {
        raw.availableService = input.availableServices.map((s) => ({
            '@type': 'MedicalTherapy',
            name: s,
        }));
    }

    const entityType = input.type === 'MedicalClinic' ? 'location_clinic' : 'location_business';
    return validateSchemaMarkupForEntity(entityType, raw) as SchemaValidationResult<
        MedicalClinicSchemaObject | MedicalBusinessSchemaObject
    >;
}

// ─── MedicalWebPage builder ────────────────────────────────────────────────────

/**
 * Build a validated MedicalWebPage schema with enforced `lastReviewed` +
 * `reviewedBy` fields — required for YMYL / patient-content pages.
 */
export function buildTypedPatientContentSchema(
    input: PatientContentSchemaInput
): SchemaValidationResult<MedicalWebPageSchemaObject> {
    const raw: Record<string, unknown> = {
        '@context': 'https://schema.org',
        '@type': 'MedicalWebPage',
        name: input.name,
        url: input.url,
        lastReviewed: input.lastReviewed,
        reviewedBy: {
            '@type': input.reviewerType ?? 'Physician',
            name: input.reviewerName,
            ...(input.reviewerUrl ? { url: input.reviewerUrl } : {}),
        },
        ...(input.description ? { description: input.description } : {}),
        ...(input.datePublished ? { datePublished: input.datePublished } : {}),
        ...(input.dateModified ? { dateModified: input.dateModified } : {}),
        ...(input.image ? { image: input.image } : {}),
        ...(input.inLanguage ? { inLanguage: input.inLanguage } : {}),
        ...(input.keywords?.length ? { keywords: input.keywords.join(', ') } : {}),
    };

    if (input.authorName) {
        raw.author = {
            '@type': 'Person',
            name: input.authorName,
            ...(input.authorUrl ? { url: input.authorUrl } : {}),
        };
    }

    raw.publisher = {
        '@type': 'Organization',
        name: SEO_CONFIG.clinic.name,
        logo: {
            '@type': 'ImageObject',
            url: SEO_CONFIG.clinic.logo,
        },
    };

    raw.medicalAudience = {
        '@type': 'MedicalAudience',
        audienceType: input.medicalAudienceType ?? 'Patient',
    };

    return validateSchemaMarkupForEntity('patient_content', raw);
}

// ─── JSON-LD script tag shortcut ─────────────────────────────────────────────

/**
 * Build and validate a schema, then immediately serialize it to a
 * `<script type="application/ld+json">` tag string.
 *
 * Returns null if validation fails (and logs issues to console.error in dev).
 */
export function buildValidatedSchemaScriptTag(
    result: SchemaValidationResult<unknown>,
    nonce?: string
): string | null {
    if (!result.success) {
        if (process.env.NODE_ENV !== 'production') {
            console.error('[SchemaVocabulary] Validation failed:', result.errors);
        }
        return null;
    }
    return buildJsonLdScriptTag(result.data, false, nonce);
}
