/**
 * Schema.org Medical Vocabulary — TypeScript Type Definitions
 *
 * Provides strongly-typed interfaces for every Schema.org medical entity
 * stored in the `schema_markup` JSON column across AMC tables:
 *
 *   procedures            → MedicalProcedureSchemaObject | MedicalTherapySchemaObject
 *   staff / physicians    → PhysicianSchemaObject
 *   contentLocations      → MedicalClinicSchemaObject | MedicalBusinessSchemaObject
 *   patient_content pages → MedicalWebPageSchemaObject
 *
 * @see https://schema.org/MedicalProcedure
 * @see https://schema.org/MedicalTherapy
 * @see https://schema.org/Physician
 * @see https://schema.org/MedicalClinic
 * @see https://schema.org/MedicalBusiness
 * @see https://schema.org/MedicalWebPage
 */

// ─── Shared primitives ─────────────────────────────────────────────────────────

/** ISO 8601 date string (YYYY-MM-DD or full datetime). */
export type Iso8601Date = string;

export interface SchemaOrgContext {
    '@context': 'https://schema.org';
}

export interface SchemaOrgRef {
    '@type': string;
    '@id'?: string;
    name?: string;
}

// ─── MedicalProcedure ─────────────────────────────────────────────────────────

export interface MedicalProcedureSchemaObject extends SchemaOrgContext {
    '@type': 'MedicalProcedure';
    '@id'?: string;
    /** Canonical English name of the procedure. Required. */
    name: string;
    /** Canonical URL of the procedure page. Required. */
    url: string;
    /** Short Polish / multilingual alternate name. */
    alternateName?: string;
    description?: string;
    /** Schema.org MedicalProcedureType value URI. */
    procedureType?: string;
    /** Schema.org ActionStatusType URI. */
    status?: string;
    bodyLocation?: SchemaOrgRef | string;
    preparation?: string;
    /** Post-procedure follow-up instructions. */
    followup?: string;
    risks?: string;
    expectedPrognosis?: string;
    /** Physician performing the procedure. */
    performedBy?: SchemaOrgRef;
    /** Clinic where procedure is performed. */
    howPerformed?: SchemaOrgRef;
    image?: string | SchemaOrgRef;
    /** Available at a specific location (for location-aware pages). */
    availableAt?: SchemaOrgRef;
    areaServed?: SchemaOrgRef;
    contentLocation?: SchemaOrgRef;
}

// ─── MedicalTherapy ──────────────────────────────────────────────────────────

export interface MedicalTherapySchemaObject extends SchemaOrgContext {
    '@type': 'MedicalTherapy';
    '@id'?: string;
    /** Canonical name. Required. */
    name: string;
    /** Canonical URL. Required. */
    url: string;
    alternateName?: string;
    description?: string;
    procedureType?: string;
    status?: string;
    bodyLocation?: SchemaOrgRef | string;
    preparation?: string;
    followup?: string;
    risks?: string;
    expectedPrognosis?: string;
    performedBy?: SchemaOrgRef;
    howPerformed?: SchemaOrgRef;
    image?: string | SchemaOrgRef;
    /** Therapeutic indication — what the therapy treats. */
    indication?: SchemaOrgRef | string;
    /** Contraindications text. */
    contraindication?: string;
    seriousAdverseOutcome?: SchemaOrgRef | string;
}

// ─── Physician ────────────────────────────────────────────────────────────────

export interface PhysicianSchemaObject extends SchemaOrgContext {
    '@type': 'Physician';
    '@id'?: string;
    /** Full professional name including title. Required. */
    name: string;
    /** Canonical profile URL. Required. */
    url: string;
    jobTitle?: string;
    description?: string;
    image?: string | SchemaOrgRef;
    telephone?: string;
    email?: string;
    medicalSpecialty?: SchemaOrgRef | SchemaOrgRef[];
    worksFor?: SchemaOrgRef;
    affiliation?: SchemaOrgRef | SchemaOrgRef[];
    /** Degrees, licences, and credentials. */
    hasCredential?: SchemaOrgRef | SchemaOrgRef[];
    knowsAbout?: string | string[];
    /** ISO country codes. */
    areaServed?: string | string[];
    /** ISO 8601 date or year. */
    alumniOf?: SchemaOrgRef | SchemaOrgRef[];
    honorificSuffix?: string;
    /** Member of medical associations/boards. */
    memberOf?: SchemaOrgRef | SchemaOrgRef[];
    sameAs?: string | string[];
}

// ─── MedicalClinic ────────────────────────────────────────────────────────────

export interface PostalAddressSchemaObject {
    '@type': 'PostalAddress';
    streetAddress?: string;
    addressLocality?: string;
    addressRegion?: string;
    postalCode?: string;
    addressCountry?: string;
}

export interface GeoCoordinatesSchemaObject {
    '@type': 'GeoCoordinates';
    latitude: string | number;
    longitude: string | number;
}

export interface OpeningHoursSpecSchemaObject {
    '@type': 'OpeningHoursSpecification';
    dayOfWeek: string | string[];
    opens: string;
    closes: string;
}

export interface MedicalClinicSchemaObject extends SchemaOrgContext {
    '@type': 'MedicalClinic';
    '@id'?: string;
    /** Clinic name. Required. */
    name: string;
    /** Canonical URL. Required. */
    url: string;
    alternateName?: string;
    description?: string;
    telephone?: string;
    email?: string;
    address?: PostalAddressSchemaObject;
    geo?: GeoCoordinatesSchemaObject;
    openingHoursSpecification?: OpeningHoursSpecSchemaObject | OpeningHoursSpecSchemaObject[];
    priceRange?: string;
    currenciesAccepted?: string;
    paymentAccepted?: string;
    medicalSpecialty?: string | string[] | SchemaOrgRef | SchemaOrgRef[];
    availableService?: SchemaOrgRef | SchemaOrgRef[];
    image?: string | SchemaOrgRef;
    logo?: string | SchemaOrgRef;
    hasMap?: string;
    sameAs?: string | string[];
    founder?: SchemaOrgRef;
    foundingDate?: string;
    areaServed?: SchemaOrgRef | SchemaOrgRef[];
    isAcceptingNewPatients?: boolean;
    /** Specifies the location for location-page variants. */
    containedInPlace?: SchemaOrgRef;
}

// ─── MedicalBusiness (parent type for clinics, pharmacies, etc.) ─────────────

export interface MedicalBusinessSchemaObject extends SchemaOrgContext {
    '@type': 'MedicalBusiness';
    '@id'?: string;
    /** Business name. Required. */
    name: string;
    /** Canonical URL. Required. */
    url: string;
    alternateName?: string;
    description?: string;
    telephone?: string;
    email?: string;
    address?: PostalAddressSchemaObject;
    geo?: GeoCoordinatesSchemaObject;
    openingHoursSpecification?: OpeningHoursSpecSchemaObject | OpeningHoursSpecSchemaObject[];
    priceRange?: string;
    medicalSpecialty?: string | string[] | SchemaOrgRef | SchemaOrgRef[];
    availableService?: SchemaOrgRef | SchemaOrgRef[];
    image?: string | SchemaOrgRef;
    logo?: string | SchemaOrgRef;
    sameAs?: string | string[];
    areaServed?: SchemaOrgRef | SchemaOrgRef[];
}

// ─── MedicalWebPage ───────────────────────────────────────────────────────────

export interface MedicalWebPageSchemaObject extends SchemaOrgContext {
    '@type': 'MedicalWebPage';
    '@id'?: string;
    /** Page title / headline. Required. */
    name?: string;
    headline?: string;
    /** Canonical URL. Required. */
    url: string;
    description?: string;
    /**
     * ISO 8601 date when the content was last medically reviewed.
     * Required for patient-facing content (E-E-A-T + Google Rich Results).
     */
    lastReviewed: Iso8601Date;
    /**
     * Physician or organisation that reviewed the content.
     * Must resolve to @type Physician or Person. Required for YMYL pages.
     */
    reviewedBy: SchemaOrgRef & { '@type': 'Physician' | 'Person' };
    datePublished?: Iso8601Date;
    dateModified?: Iso8601Date;
    author?: SchemaOrgRef;
    publisher?: SchemaOrgRef;
    image?: string | SchemaOrgRef;
    inLanguage?: string;
    keywords?: string;
    about?: SchemaOrgRef;
    medicalAudience?: SchemaOrgRef;
    isPartOf?: SchemaOrgRef;
    speakable?: SchemaOrgRef;
}

// ─── Discriminated union ──────────────────────────────────────────────────────

/** All entity-specific schema types that can be stored in `schema_markup`. */
export type AnyMedicalSchemaObject =
    | MedicalProcedureSchemaObject
    | MedicalTherapySchemaObject
    | PhysicianSchemaObject
    | MedicalClinicSchemaObject
    | MedicalBusinessSchemaObject
    | MedicalWebPageSchemaObject;

/** The AMC entity context: maps each DB table to its expected schema `@type`. */
export type MedicalSchemaEntityType =
    | 'procedure'
    | 'therapy'
    | 'physician'
    | 'location_clinic'
    | 'location_business'
    | 'patient_content';

/** Map from AMC entity type → expected Schema.org @type string. */
export const MEDICAL_SCHEMA_TYPE_MAP: Record<MedicalSchemaEntityType, string> = {
    procedure: 'MedicalProcedure',
    therapy: 'MedicalTherapy',
    physician: 'Physician',
    location_clinic: 'MedicalClinic',
    location_business: 'MedicalBusiness',
    patient_content: 'MedicalWebPage',
} as const;

// ─── Typed build-input interfaces ─────────────────────────────────────────────
// These are the INPUT shapes for the typed helper builders
// (see schemaVocabularyHelpers.ts). They are separate from the output
// schema objects so callers don't need to construct @context/@type manually.

export interface ProcedureSchemaInput {
    name: string;
    url: string;
    alternateName?: string;
    description?: string;
    procedureType?: 'SurgicalProcedure' | 'PhysicianDiagnosticTest' | 'PalliativeProcedure';
    bodyLocation?: string;
    preparation?: string;
    followUp?: string;
    risks?: string[];
    expectedPrognosis?: string;
    image?: string;
    physicianId?: string;
    physicianName?: string;
    clinicId?: string;
}

export interface TherapySchemaInput extends ProcedureSchemaInput {
    indication?: string;
    contraindication?: string;
}

export interface PhysicianSchemaInput {
    name: string;
    url: string;
    slug: string;
    jobTitle?: string;
    description?: string;
    image?: string;
    telephone?: string;
    email?: string;
    medicalSpecialties?: string[];
    education?: string;
    medicalLicense?: string;
    affiliations?: string[];
    yearsOfExperience?: number;
    sameAs?: string[];
}

export interface LocationSchemaInput {
    name: string;
    url: string;
    type: 'MedicalClinic' | 'MedicalBusiness';
    description?: string;
    telephone?: string;
    email?: string;
    streetAddress?: string;
    addressLocality?: string;
    addressRegion?: string;
    postalCode?: string;
    addressCountry?: string;
    latitude?: string | number;
    longitude?: string | number;
    priceRange?: string;
    medicalSpecialties?: string[];
    availableServices?: string[];
    image?: string;
    logo?: string;
    sameAs?: string[];
}

export interface PatientContentSchemaInput {
    name: string;
    url: string;
    description?: string;
    /** ISO 8601 date when a physician last reviewed this content. */
    lastReviewed: Iso8601Date;
    reviewerName: string;
    reviewerUrl?: string;
    reviewerType?: 'Physician' | 'Person';
    datePublished?: Iso8601Date;
    dateModified?: Iso8601Date;
    authorName?: string;
    authorUrl?: string;
    image?: string;
    inLanguage?: string;
    keywords?: string[];
    medicalAudienceType?: string;
}
