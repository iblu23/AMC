import type {
    ProcedureFaqGeneratorInput,
    ProcedureFaqItem,
    ProcedureFaqValidationReport,
} from '@/features/procedures/faqModule';
import type { ManagedTaxonomyLocaleLabels } from '@/lib/pricing/taxonomyTranslation';

export interface Staff {
    id: number;
    name: string;
    title: string;
    specialization?: string;
    specialties?: string;
    top_skills?: string;
    achievements?: string;
    patient_style?: string;
    groups_clubs?: string;
    best_procedures?: string;
    total_surgeries?: number;
    happy_patients_percent?: number;
    bio?: string;
    image_url?: string;
    email?: string;
    phone?: string;
    order_index: number;
    is_active: boolean;
    is_doctor: boolean;
    consultation_status: 'available' | 'unavailable';
    consultation_duration_minutes?: number;
    slug?: string;
    seo_title?: string;
    seo_description?: string;
    seo_keywords?: string;
    canonical_url?: string;
    og_title?: string;
    og_description?: string;
    og_image_url?: string;
    og_image_alt?: string;
    image_alt?: string;
    seo_score?: number;
    seo_data?: StaffSeoData;
    created_at: string;
    updated_at: string;
}

export interface StaffSeoData {
    keyword_density?: Record<string, number>;
    readability_score?: number;
    title_length?: number;
    description_length?: number;
    has_image_alt?: boolean;
    has_canonical?: boolean;
    has_og_tags?: boolean;
    schemaMarkup?: Record<string, unknown> | Array<Record<string, unknown>>;
    schema_markup?: Record<string, unknown> | Array<Record<string, unknown>>;
    [key: string]: unknown;
}

export interface CalendarSlot {
    id?: number;
    staff_id?: number;
    day_of_week: number; // 1=Monday, 7=Sunday
    start_time: string;
    end_time: string;
    is_recurring?: boolean;
}

export interface BlockedTime {
    id: number;
    staff_id: number;
    start_datetime: string;
    end_datetime: string;
    reason?: string;
    created_at: string;
}

export interface StaffCalendar {
    staff_id: number;
    consultation_status: 'available' | 'unavailable';
    consultation_duration_minutes: number;
    weekly_schedule: CalendarSlot[];
    blocked_times: BlockedTime[];
}

export interface NewsArticle {
    id: number;
    title: string;
    slug: string;
    excerpt?: string;
    content: string;
    image_url?: string;
    image_alt?: string;
    author_id?: number;
    author_name?: string;
    is_published: boolean;
    published_at?: string;
    display_published_at?: string | null;
    seo_metadata?: {
        seoTitle?: string;
        metaDescription?: string;
        focusKeyword?: string;
        ogTitle?: string;
        ogDescription?: string;
        ogImageUrl?: string;
        schemaType?: 'NewsArticle' | 'Article';
        twitterTitle?: string;
        twitterDescription?: string;
    };
    headings?: Array<{ id: string; level: number; text: string }>;
    created_at: string;
    updated_at: string;
}

export interface Specialty {
    id: number;
    label_key: string;
    image_url: string;
    panel_image_url?: string;
    order_index: number;
    is_active: number;
    created_at: string;
    updated_at: string;
}

export interface GalleryImage {
    id: number;
    filename: string;
    original_name: string;
    url: string;
    alt_text?: string;
    category?: string;
    size: number;
    mime_type: string;
    width?: number;
    height?: number;
    created_at: string;
}

export interface Service {
    id: number;
    name: string;
    slug: string;
    description?: string;
    duration_minutes: number;
    price: number;
    category?: string;
    image_url?: string;
    is_active: boolean;
    requires_consultation: boolean;
    created_at: string;
    updated_at: string;
}

export interface ProcedureStep {
    id?: number;
    procedure_id?: number;
    order_index: number;
    title?: string;
    instructions?: string;
    image_id?: number;
    image_url?: string;
    image_filename?: string;
    image_alt?: string;
    created_at?: string;
    updated_at?: string;
}

export interface ProcedurePricingLocalizedText {
    pl?: string;
    en?: string;
    de?: string;
}

export interface ProcedurePriceComponent {
    id: string;
    key: string;
    type: 'base' | 'addon' | 'anesthesia' | 'accommodation' | 'supplementary' | 'custom';
    label: ProcedurePricingLocalizedText;
    description?: ProcedurePricingLocalizedText;
    amountPln: number;
    chargeType: 'included' | 'additional';
    recurrence: 'one_time' | 'per_day' | 'per_unit';
    billingUnitLabel?: ProcedurePricingLocalizedText;
    defaultSelected?: boolean;
    required?: boolean;
    quantity?: {
        default?: number;
        min?: number;
        max?: number;
        step?: number;
    } | null;
    tiers?: Array<{
        id: string;
        minQuantity: number;
        maxQuantity?: number;
        unitAmountPln: number;
    }>;
    validity?: {
        validFrom?: string | null;
        validUntil?: string | null;
    };
    sortOrder?: number;
    metadata?: Record<string, unknown>;
}

export interface ProcedurePriceGroup {
    id: string;
    key: string;
    label: ProcedurePricingLocalizedText;
    description?: ProcedurePricingLocalizedText;
    selectionMode: 'single' | 'multiple';
    isCollapsible?: boolean;
    sortOrder?: number;
    components: ProcedurePriceComponent[];
}

export interface ProcedurePricingConfig {
    version: 1;
    baseCurrency: 'PLN';
    title?: ProcedurePricingLocalizedText;
    description?: ProcedurePricingLocalizedText;
    displayMode?: 'from' | 'exact';
    validity?: {
        validFrom?: string | null;
        validUntil?: string | null;
    };
    notes?: ProcedurePricingLocalizedText;
    groups: ProcedurePriceGroup[];
    advanced?: {
        promotions?: Array<{
            id: string;
            label: ProcedurePricingLocalizedText;
            discountType: 'percentage' | 'fixed';
            value: number;
            appliesTo?: 'grand_total' | 'included' | 'additional';
            stackable?: boolean;
            validity?: {
                validFrom?: string | null;
                validUntil?: string | null;
            };
        }>;
        dynamicRules?: Array<{
            id: string;
            label?: ProcedurePricingLocalizedText;
            ruleType: 'weekday' | 'weekend' | 'date_range' | 'quantity_threshold';
            adjustmentType: 'percentage' | 'fixed';
            value: number;
            applyOn?: 'grand_total' | 'additional';
            validity?: {
                validFrom?: string | null;
                validUntil?: string | null;
            };
            conditions?: {
                weekdays?: number[];
                minQuantity?: number;
            };
        }>;
        tax?: {
            enabled: boolean;
            rate: number;
            mode: 'exclusive' | 'inclusive';
            label?: string;
        };
        cost?: {
            baseCostPln?: number;
            overheadCostPln?: number;
            targetMarginPercent?: number;
        };
    };
    metadata?: Record<string, unknown>;
}

export interface ProcedurePricingSummary {
    startingAtPln: number;
    totalDefaultPln: number;
    includedPln: number;
    additionalPln: number;
    discountsPln?: number;
    taxAmountPln?: number;
    netTotalPln?: number;
    grossTotalPln?: number;
    marginPercent?: number | null;
    hasAdditionalOptions: boolean;
    hasRecurringCharges: boolean;
    hasPromotions?: boolean;
    validFrom?: string | null;
    validUntil?: string | null;
    startingAt?: string;
    included?: string;
    additional?: string;
    pricingNote?: string | null;
    currency?: 'PLN' | 'EUR' | 'USD';
}

export interface ProcedurePricingSelectionValue {
    selected?: boolean;
    quantity?: number;
}

export interface ProcedurePricingLineItem {
    componentId: string;
    componentKey: string;
    groupKey: string;
    groupLabel: string;
    label: string;
    description?: string;
    componentType: 'base' | 'addon' | 'anesthesia' | 'accommodation' | 'supplementary' | 'custom';
    chargeType: 'included' | 'additional';
    recurrence: 'one_time' | 'per_day' | 'per_unit';
    billingUnitLabel?: string;
    selected: boolean;
    required: boolean;
    defaultSelected: boolean;
    quantity: number;
    unitPricePln: number;
    totalPricePln: number;
    validFrom?: string | null;
    validUntil?: string | null;
    unitPrice?: string | null;
    totalPrice?: string | null;
    currency?: 'PLN' | 'EUR' | 'USD';
}

export interface ProcedurePricingResponse {
    config: ProcedurePricingConfig;
    calculation: {
        locale: 'pl' | 'en' | 'de';
        date: string;
        selections: Record<string, ProcedurePricingSelectionValue>;
        groups: Array<{
            groupKey: string;
            groupLabel: string;
            selectionMode: 'single' | 'multiple';
            items: ProcedurePricingLineItem[];
        }>;
        lineItems: ProcedurePricingLineItem[];
        totals: {
            subtotalPln: number;
            includedPln: number;
            additionalPln: number;
            recurringPln: number;
            discountsPln: number;
            dynamicAdjustmentsPln: number;
            taxAmountPln: number;
            netTotalPln: number;
            grossTotalPln: number;
            grandTotalPln: number;
            costTotalPln: number;
            marginAmountPln: number;
            marginPercent: number | null;
            subtotal: string;
            included: string;
            additional: string;
            discounts: string;
            dynamicAdjustments: string;
            tax: string;
            netTotal: string;
            grossTotal: string;
            recurring: string;
            grandTotal: string;
            costTotal: string;
            currency: 'PLN' | 'EUR' | 'USD';
        };
        summary: ProcedurePricingSummary;
    };
    meta: {
        baseCurrency: 'PLN';
        requestedCurrency: 'PLN' | 'EUR' | 'USD';
        effectiveCurrency: 'PLN' | 'EUR' | 'USD';
        fallbackApplied: boolean;
        rateSource: string | null;
        ratesFetchedAt: string | null;
        priceSource?: 'default' | 'doctor';
        staffId?: number | null;
        staffName?: string | null;
        doctorPriceId?: number | null;
    };
}

export interface ProcedureTreatmentBlock {
    id: string;
    type: 'rich_text' | 'image' | 'diagram' | 'link' | 'document' | 'embed' | 'faq';
    title?: string;
    content?: string;
    url?: string;
    imageId?: number;
    alt?: string;
    orderIndex?: number;
    metadata?: Record<string, unknown>;
}

export interface ProcedureMediaAsset {
    id: number;
    procedureId: number;
    mediaType: 'image' | 'video';
    originalName?: string | null;
    filename: string;
    url: string;
    cdnUrl?: string | null;
    storageKey?: string | null;
    mimeType: string;
    sizeBytes: number;
    width?: number | null;
    height?: number | null;
    durationSeconds?: number | null;
    posterUrl?: string | null;
    captions?: unknown;
    tags?: unknown;
    status: 'active' | 'archived' | 'deleted';
    createdAt: string;
    updatedAt: string;
}

export interface ProcedureMediaQuotaPolicy {
    scopeType: 'global' | 'organization' | 'user';
    scopeId: string;
    maxAssets: number | null;
    maxBytes: number | null;
    maxFileSizeBytes: number | null;
    allowedMimeTypes: string[];
    uploadsPerMinute: number;
    isActive: number;
}

export interface ProcedureMediaQuotaOverview {
    policy: ProcedureMediaQuotaPolicy;
    usage: {
        totalAssets: number;
        totalBytes: number;
    };
}

/** Approved emoji accents for premium medical section decoration. */
export type ProcedureSectionEmoji = '🩺' | '✨' | '🔬' | '🛡️';

export interface ProcedureStructuredSection {
    id: string;
    key: string;
    type:
        | 'about'
        | 'indications'
        | 'effects'
        | 'course'
        | 'preparation'
        | 'recovery'
        | 'faq'
        | 'custom';
    title: string;
    /** Short lead-in shown in editor and public surfaces when present. */
    summary?: string;
    body?: string;
    bullets?: string[];
    cta?: string;
    /** Optional emoji accent from the approved premium medical palette. */
    emoji?: ProcedureSectionEmoji;
    /** ✓ Trust / assurance statement for credibility signalling. */
    trustStatement?: string;
    /** Use open (○) bullet style instead of default filled (●). */
    openBulletStyle?: boolean;
    /** Editor-only SEO keyword hints — not rendered on public pages. */
    seoKeywords?: string[];
    media?: Array<{
        url?: string | null;
        alt?: string | null;
        type?: 'image' | 'video';
        mimeType?: string | null;
        posterUrl?: string | null;
        captions?: Array<{ src: string; srclang: string; label: string; default?: boolean }>;
    }>;
    order?: number;
    isCollapsed?: boolean;
    faqModule?: {
        prompt10008?: string;
        generatorInput: ProcedureFaqGeneratorInput;
        items: ProcedureFaqItem[];
    } | null;
}

/** Media item inside a normalized structured section (URL already resolved server-side). */
export interface TreatmentStructuredSectionMediaItem {
    url: string;
    alt: string;
    type?: 'image' | 'video';
    mimeType?: string;
    posterUrl?: string;
    captions?: Array<{ src: string; srclang: string; label: string; default?: boolean }>;
}

/** Structured section normalized for modal display: FAQs excluded, empty rows filtered, media URLs resolved. */
export interface TreatmentStructuredSection {
    id: string;
    type: ProcedureStructuredSection['type'];
    title: string;
    summary: string;
    body: string;
    bullets: string[];
    cta: string;
    order: number;
    isCollapsed: boolean;
    media: TreatmentStructuredSectionMediaItem[];
    emoji?: ProcedureSectionEmoji;
    trustStatement?: string;
    openBulletStyle?: boolean;
    seoKeywords?: string[];
}

export interface ProcedureAiPhase3Result {
    fields: {
        h1: string;
        slug: string;
        metaTitle: string;
        metaDescription: string;
    };
    text: string;
    optional?: Array<{
        field: 'H1' | 'Slug' | 'Meta Title' | 'Meta Description';
        note: string;
        optionA: string;
        optionB: string;
    }>;
}

export interface ProcedureAiOutlineSection {
    id: string;
    key: string;
    type: string;
    title: string;
    summary?: string | null;
    targetKeywords?: string[];
}

export interface ProcedureAiOutlineResult {
    pageTitle: string;
    metaTitle: string;
    metaDescription: string;
    sections: ProcedureAiOutlineSection[];
}

export interface ProcedureAiSectionResult {
    id: string;
    title: string;
    summary: string;
    content: string;
    internalLinks: string[];
    ctaPlacements: string[];
    quality: {
        clarity: string;
        flow: string;
        accuracy: string;
        accessibility: string;
    };
    correction: string;
}

export interface ProcedureAiStructuredDataInput {
    pageType: 'procedure' | 'procedure-location' | 'procedure-directory' | 'custom';
    pageUrl: string;
    pageTitle: string;
    pageDescription: string;
    breadcrumbs?: string[];
    procedures?: string[];
    physicians?: string[];
    faqs?: Array<{
        question: string;
        answer: string;
    }>;
    existingSchema?: Record<string, unknown> | Record<string, unknown>[] | null;
}

export interface ProcedureAiStructuredDataReport {
    graph: Record<string, unknown>;
    validation: {
        critical: string[];
        warnings: string[];
        includedTypes: string[];
        recommendedTypes: string[];
    };
}

export interface ProcedureAiInternalLinkingInput {
    coreTopic: string;
    primaryHubPageUrl?: string;
    supportingHubPageUrls?: string[];
    relatedProcedureSeeds?: string[];
    clusterSubtopics?: string[];
    brandTerms?: string[];
    localeBasePath?: string;
    maxSpokesPerHub?: number;
    targetLinkDensityPer1000Words?: number;
}

export interface ProcedureAiPhase8ClinicianCandidate {
    id: string | number;
    fullName: string;
    degreeTitles?: string[];
    specialty?: string;
    boardCertification?: string;
    licenseJurisdiction?: string;
    yearsPracticing?: number | null;
    primaryAffiliations?: string[];
    notablePositions?: string[];
    relevantPublications?: string[];
    conflictsOfInterestDisclosed?: string;
    publicProfileUrl?: string;
    isVerified?: boolean;
    verificationNotes?: string;
    topicsOfExpertise?: string[];
    lastVerifiedAt?: string;
}

export interface ProcedureAiPhase8Source {
    title: string;
    url?: string;
    doi?: string;
    publishedAt?: string;
    sourceType?: 'guideline' | 'peer_reviewed' | 'government' | 'institutional';
}

export interface ProcedureAiPhase8Input {
    topic: string;
    intendedAudience?: string;
    geographicRelevance?: string;
    currentDate?: string;
    disclosedConflictsOfInterest?: string[];
    clinicianProfiles?: ProcedureAiPhase8ClinicianCandidate[];
    availablePublicRecords?: string[];
    citedSources?: ProcedureAiPhase8Source[];
    blockVariant?: 'meta' | 'standard' | 'longform';
}

export interface ProcedureAiPhase8DoctorSelection {
    id: string;
    name: string;
    credentials: string;
    specialty: string;
    board: string;
    license: string;
    affiliations: string[];
    COI: string;
    profile_url: string;
    reliability_score: number;
    rationale: string;
    full_name?: string;
    degree_titles?: string[];
    board_certification_status?: string;
    license_jurisdiction?: string;
    years_practicing?: number | null;
    primary_affiliations?: string[];
    notable_positions?: string[];
    relevant_publications?: string[];
    conflicts_of_interest_disclosed?: string;
    public_profile_url?: string;
    reliability_justification?: string;
}

export interface ProcedureAiPhase8QaChecks {
    accuracy_check: string;
    privacy_check: string;
    alignment_check: string;
    update_needed_date: string;
    flags?: {
        fallback_to_guideline_based_authority?: boolean;
        missing_public_profile_url?: boolean;
        requires_human_review?: boolean;
    };
}

export interface ProcedureAiPhase8Result {
    doctor_selection: ProcedureAiPhase8DoctorSelection[];
    authority_block: string;
    cited_sources?: Array<{
        id: string;
        title: string;
        url: string | null;
        doi: string | null;
        date: string | null;
        type: string;
    }>;
    qa_checks: ProcedureAiPhase8QaChecks;
}

export interface InternalLinkReference {
    from: string;
    to: string;
    anchorText: string;
    anchorType: 'brand' | 'exact-match' | 'semantic';
    linkType: 'contextual' | 'navigational';
    follow: 'dofollow' | 'nofollow';
    rationale: string;
}

export interface InternalLinkHubPage {
    title: string;
    url: string;
    role: 'primary' | 'supporting';
    primaryKeyword: string;
    supportingKeywords: string[];
    maxSpokes: number;
}

export interface InternalLinkRelatedProcedure {
    title: string;
    purpose: string;
    outline: string[];
    hubPageUrl: string;
    internalLinkingPlan: InternalLinkReference[];
    recommendedAnchorTexts: string[];
    seoRationale: string;
}

export interface InternalLinkClusterArticle {
    workingTitle: string;
    outline: string[];
    primaryKeyword: string;
    estimatedWordCount: number;
    inboundInternalLinks: InternalLinkReference[];
    outboundInternalLinks: InternalLinkReference[];
    metaDescription: string;
}

export interface ProcedureAiInternalLinkingPlan {
    Phase: 'PHASE 7 — INTERNAL LINKING SYSTEM';
    CoreTopic: string;
    HubPages: InternalLinkHubPage[];
    RelatedProcedures: InternalLinkRelatedProcedure[];
    ClusterArticles: InternalLinkClusterArticle[];
    LinkingSchema: {
        anchorTextTaxonomy: {
            brand: string[];
            exactMatch: string[];
            semantic: string[];
        };
        hubPageUrls: string[];
        maxSpokesPerHub: number;
        targetLinkDensity: {
            linksPer1000Words: number;
            minInboundLinksPerPage: number;
            minOutboundLinksPerPage: number;
        };
        navigationalLinkingRules: string[];
        contextualLinkingRules: string[];
        followPolicy: {
            default: 'dofollow';
            exceptions: string[];
        };
    };
    ValidationRules: {
        noOrphanPages: {
            rule: string;
            minimumInboundLinks: number;
        };
        noBrokenInternalLinks: {
            rule: string;
            validationMethod: string;
        };
        balancedLinkDistribution: {
            rule: string;
            maxInboundLinksPerPageVariance: number;
            maxOutboundLinksPerPageVariance: number;
        };
        additionalRules: string[];
    };
    Rationale: string[];
}

export type ProcedureInternalLinkingExportDestination =
    | 'content-planning'
    | 'sitemap-tooling'
    | 'both';

export interface ProcedureInternalLinkingExportResponse {
    procedureId: number;
    locale: 'pl' | 'en' | 'de';
    destination: ProcedureInternalLinkingExportDestination;
    saved: boolean;
    savedAt: string;
    plan: ProcedureAiInternalLinkingPlan;
    payloads: {
        contentPlanning?: Record<string, unknown>;
        sitemapTooling?: Record<string, unknown>;
    };
}

export interface ProcedureAiGenerationResponse {
    phase3?: ProcedureAiPhase3Result;
    outline?: ProcedureAiOutlineResult;
    section?: ProcedureAiSectionResult;
    sections?: ProcedureAiSectionResult[];
    faqs?: ProcedureFaqItem[];
    faqValidation?: ProcedureFaqValidationReport;
    faqJsonLd?: Record<string, unknown>;
    structuredDataReport?: ProcedureAiStructuredDataReport;
    internalLinkingPlan?: ProcedureAiInternalLinkingPlan;
    phase8?: ProcedureAiPhase8Result;
    metadata?: {
        pageTitle: string;
        metaTitle: string;
        metaDescription: string;
    };
    fullDocument?: string;
}

export interface ProcedureTreatment {
    locale: 'pl' | 'en' | 'de';
    duration?: string;
    objective?: string;
    scope?: string;
    about_procedure?: string;
    indications?: string;
    effects?: string;
    procedure_course?: string;
    consultation_and_qualification?: string;
    preparation_for_procedure?: string;
    convalescence?: string;
    contraindications?: string;
    possible_complications?: string;
    prerequisites?: string[];
    workflow_inputs?: Array<{
        id: string;
        name: string;
        type: string;
        required: boolean;
        default?: string | number | boolean | null;
        description?: string | null;
    }>;
    workflow_outputs?: Array<{
        id: string;
        name: string;
        type: string;
        required?: boolean;
        description?: string | null;
    }>;
    workflow_steps?: Array<{
        id: string;
        order: number;
        title: string;
        description?: string | null;
        details?: string | null;
        roleId?: string | null;
    }>;
    workflow_roles?: Array<{
        id: string;
        name: string;
        responsibilities?: string[];
    }>;
    workflow_responsibilities?: Array<{
        id: string;
        roleId: string;
        summary: string;
    }>;
    workflow_approvals?: Array<{
        id: string;
        roleId: string;
        status: 'pending' | 'approved' | 'rejected' | 'not_required';
        note?: string | null;
        approvedAt?: string | null;
        approvedBy?: number | null;
    }>;
    workflow_dependencies?: Array<{
        id: string;
        procedureId: number;
        relation: 'blocks' | 'requires' | 'related';
        note?: string | null;
    }>;
    workflow_attachments?: Array<{
        id: string;
        name: string;
        url: string;
        mimeType?: string | null;
        sizeBytes?: number | null;
        safe: boolean;
    }>;
    custom_field_definitions?: Array<{
        id: string;
        key: string;
        label: string;
        type: string;
        section?: string | null;
        required?: boolean;
        condition?: Record<string, unknown> | null;
        options?: Array<{ label: string; value: string }>;
        children?: unknown[];
    }>;
    runtime_field_schema?: Record<string, unknown> | null;
    runtime_field_values?: Record<string, unknown> | null;
    structured_sections?: ProcedureStructuredSection[];
    workflow_version?: number;
    rich_content_blocks?: ProcedureTreatmentBlock[];
    editorial_status?: 'draft' | 'in_review' | 'approved' | 'scheduled' | 'published' | 'archived';
    editorial_notes?: string;
    content_tags?: string[];
    content_categories?: string[];
    related_treatments?: number[];
    scheduled_publish_at?: string | null;
    published_at?: string | null;
    unpublished_at?: string | null;
    change_summary?: string;
}

export interface ProcedureTreatmentVersion {
    id: number;
    treatment_id: number;
    procedure_id: number;
    locale: 'pl' | 'en' | 'de';
    version_number: number;
    snapshot: Record<string, unknown>;
    change_summary?: string | null;
    created_by?: number | null;
    created_at: string;
}

export interface ProcedureTreatmentComment {
    id: number;
    treatment_id: number;
    procedure_id: number;
    locale: 'pl' | 'en' | 'de';
    comment: string;
    is_resolved: number;
    created_by?: number | null;
    resolved_by?: number | null;
    resolved_at?: string | null;
    created_at: string;
    updated_at: string;
}

export interface Procedure {
    id: number;
    name: string;
    slug: string;
    category?: string;
    category_canonical?: string;
    subcategory?: string;
    subcategory_canonical?: string;
    subcategory_labels?: ManagedTaxonomyLocaleLabels | null;
    description?: string;
    detailed_description?: string;
    requirements?: string;
    preparations?: string;
    contraindications?: string;
    adverse_events?: string;
    price: number;
    price_text?: string;
    pricing_config?: ProcedurePricingConfig | null;
    pricing_summary?: ProcedurePricingSummary | null;
    duration_minutes: number;
    image_url?: string;
    staff_ids?: number[];
    assigned_staff_ids?: number[];
    assigned_staff?: Staff[];
    service_id?: number;
    service_name?: string;
    step_count?: number;
    steps?: ProcedureStep[];
    is_active: boolean;
    is_archived?: boolean;
    is_featured?: boolean;
    order_index?: number;
    seo_title?: string;
    seo_description?: string;
    seo_keywords?: string;
    canonical_url?: string;
    og_title?: string;
    og_description?: string;
    og_image_url?: string;
    og_image_alt?: string;
    image_alt?: string;
    seo_score?: number;
    schema_markup?: string | null;
    seo_data?: ProcedureSeoData;
    treatment?: ProcedureTreatment;
    /** Embedded when the request includes `include_media=true`. */
    mediaAssets?: ProcedureMediaAsset[];
    /** Pre-computed server-side: FAQs extracted and deduplicated from structured_sections. */
    normalizedFaqs?: Array<{ question: string; answer: string }>;
    /** Pre-computed server-side: sections normalized for modal display (FAQs excluded, empty rows filtered, URLs resolved). */
    normalizedStructuredSections?: TreatmentStructuredSection[];
    created_at: string;
    updated_at: string;
}

export interface ProcedureSeoData {
    keyword_density?: Record<string, number>;
    readability_score?: number;
    title_length?: number;
    description_length?: number;
    has_image_alt?: boolean;
    has_canonical?: boolean;
    has_og_tags?: boolean;
    breadcrumb_path?: string[];
}

export interface ProcedureCategory {
    id: number;
    name: string;
    slug: string;
    description?: string;
    icon_url?: string;
    background_image_url?: string;
    order_index: number;
    is_active: boolean;
    created_at: string;
    updated_at: string;
}

export interface PriceHistory {
    id: number;
    procedure_id: number;
    old_price: number;
    new_price: number;
    changed_by?: number;
    changed_by_name?: string;
    changed_at: string;
}

export interface ProcedureDoctorPriceOverride {
    id: number;
    price_catalog_entry_id: number;
    procedure_id: number;
    procedure_name: string;
    procedure_slug?: string | null;
    procedure_category?: string | null;
    staff_id: number;
    staff_name: string;
    staff_title?: string | null;
    price: number;
    price_text?: string | null;
    pricing_config?: ProcedurePricingConfig | null;
    price_mode: 'exact' | 'range';
    price_range_min?: number | null;
    price_range_max?: number | null;
    default_price: number | null;
    default_price_text?: string | null;
    default_pricing_config?: ProcedurePricingConfig | null;
    created_at: string;
    updated_at: string;
}

export interface ExchangeRatesSnapshot {
    baseCurrency: 'PLN';
    rates: {
        PLN: number;
        EUR: number | null;
        USD: number | null;
    };
    effectiveRates: {
        PLN: number;
        EUR: number | null;
        USD: number | null;
    };
    settings: {
        EUR: {
            marginBps: number;
            roundingMode: 'HALF_UP' | 'UP' | 'DOWN';
            roundingIncrement: number;
        };
        USD: {
            marginBps: number;
            roundingMode: 'HALF_UP' | 'UP' | 'DOWN';
            roundingIncrement: number;
        };
    };
    fetchedAt: string | null;
    source: string;
    stale: boolean;
}

export interface ExchangeRateSettingsSnapshot {
    baseCurrency: 'PLN';
    settings: {
        EUR: {
            marginBps: number;
            roundingMode: 'HALF_UP' | 'UP' | 'DOWN';
            roundingIncrement: number;
            isActive: boolean;
        };
        USD: {
            marginBps: number;
            roundingMode: 'HALF_UP' | 'UP' | 'DOWN';
            roundingIncrement: number;
            isActive: boolean;
        };
    };
    updatedAt: string | null;
}

// ─── Unified Price Management Types ─────────────

export interface PriceManagerEntry {
    id: number;
    procedure_id: number | null;
    procedure_name: string | null;
    name: string;
    slug: string;
    category: string | null;
    subcategory: string | null;
    subcategory_id?: number | null;
    short_description: string | null;
    description: string | null;
    additional_fields: Record<string, string> | null;
    additional_costs: Array<{
        label: string;
        amountMode?: 'exact' | 'range';
        amount: number;
        amountMin?: number;
        amountMax?: number;
        required?: boolean;
        countsTowardMax?: boolean;
    }> | null;
    exact_price: number | null;
    price_range_min: number | null;
    price_range_max: number | null;
    price: number;
    price_text: string | null;
    pricing_config: ProcedurePricingConfig | null;
    duration_minutes: number;
    image_url: string | null;
    is_active: boolean;
    is_price_list_only: boolean;
    display_order: number;
    is_featured: boolean;
    service_id: number | null;
    service_name: string | null;
    assigned_staff_count: number;
    assigned_staff_ids: number[];
    doctor_override_count: number;
    created_at: string;
    updated_at: string;
}

export interface PriceManagerStatsData {
    total_entries: number;
    active_entries: number;
    categories_count: number;
    average_price: number;
    min_price: number;
    max_price: number;
    doctor_overrides_count: number;
    recent_changes_count: number;
}

export interface PriceCategoryInfo {
    category: string;
    count: number;
    avgPrice: number;
}

export interface PriceDropdownProcedureOption {
    id: number;
    name: string;
    slug: string;
    category: string | null;
    subcategory: string | null;
    duration_minutes: number | null;
    is_active: boolean;
}

export interface PriceDropdownOptions {
    categories: string[];
    procedureNames: string[];
    procedureOptions: PriceDropdownProcedureOption[];
    additionalCostLabels: string[];
    subcategories: ManagedSubcategoryOption[];
}

export interface ManagedCategoryOption {
    id: number;
    name: string;
    order_index: number;
    created_at: string;
    updated_at: string;
}

export interface ManagedProcedureNameOption {
    id: number;
    name: string;
    procedure_id: number | null;
    created_at: string;
    updated_at: string;
}

export interface ManagedAdditionalCostLabelOption {
    id: number;
    name: string;
    order_index: number;
    created_at: string;
    updated_at: string;
}

export interface ManagedSubcategoryOption {
    id: number;
    name: string;
    slug: string;
    description: string | null;
    localized_labels: ManagedTaxonomyLocaleLabels | null;
    order_index: number;
    is_visible: boolean;
    is_deleted: boolean;
    created_at: string;
    updated_at: string;
}

export interface PriceAuditLogEntry {
    id: number;
    procedure_id: number | null;
    procedure_name?: string;
    staff_id: number | null;
    staff_name?: string;
    change_type: string;
    old_price: number | null;
    new_price: number | null;
    old_price_text: string | null;
    new_price_text: string | null;
    metadata: Record<string, unknown> | null;
    changed_by: number | null;
    changed_by_name: string | null;
    created_at: string;
}

export interface PriceExportData {
    procedure_id: number;
    procedure_name: string;
    category: string;
    subcategory: string;
    price_pln: number;
    price_eur: number | null;
    price_usd: number | null;
    price_text: string;
    status: 'active' | 'inactive';
    duration_minutes: number;
    doctor_overrides: number;
    last_changed: string;
    last_changed_by: string;
}

export interface Patient {
    id: number;
    first_name: string;
    last_name: string;
    email?: string;
    phone?: string;
    date_of_birth?: string;
    pesel?: string;
    address?: string;
    medical_history?: Record<string, unknown> | string;
    notes?: string;
    is_active: boolean;
    created_at: string;
    updated_at: string;
}

export interface PatientBooking {
    id: number;
    patient_id: number;
    staff_id?: number;
    staff_name?: string;
    staff_title?: string;
    procedure_id?: number;
    procedure_name?: string;
    procedure_category?: string;
    booking_date: string;
    status: 'pending' | 'confirmed' | 'completed' | 'cancelled' | 'no-show';
    notes?: string;
    created_at: string;
    updated_at: string;
}

export interface PatientCommunication {
    id: number;
    patient_id: number;
    type: 'email' | 'sms' | 'call' | 'note';
    subject?: string;
    content: string;
    sent_by?: number;
    sent_by_name?: string;
    sent_at: string;
}

export interface DashboardStats {
    bookings: {
        total: number;
        pending: number;
        confirmed: number;
        completed: number;
        today: number;
    };
    revenue: {
        total: number;
        last30Days: number;
        last7Days: number;
    };
    counts: {
        staff: number;
        news: number;
        services: number;
        procedures: number;
        patients: number;
    };
    patientBookings: {
        total: number;
        pending: number;
        confirmed: number;
    };
    recentBookings: Booking[];
    upcomingToday: Booking[];
    bookingsByCategory: { category: string; count: number; revenue: number }[];
    websiteVisits: {
        total: number;
        today: number;
    };
}

export interface AnalyticsOverview {
    totalVisitors: number;
    pageViews: number;
    averageSessionDurationSeconds: number;
    bounceRate: number;
}

export interface AnalyticsTrendPoint {
    date: string;
    visitors: number;
    pageViews: number;
}

export interface AnalyticsDistributionItem {
    name: string;
    visitors: number;
    pageViews: number;
    percentage: number;
}

export interface AnalyticsTrafficSource {
    source: string;
    sessions: number;
    conversions: number;
    conversionRate: number;
}

export interface AnalyticsAdvancedItem {
    name: string;
    sessions: number;
    conversions: number;
    conversionRate: number;
}

export interface AnalyticsAiReport {
    summary: string;
    keyInsights: string[];
    anomalies: string[];
    recommendations: string[];
    actionPlan: string[];
}

export interface AnalyticsRetentionRow {
    cohort: string;
    users: number;
    retention: number[];
    churnRate: number;
}

export interface AnalyticsRetentionPeriod {
    rows: AnalyticsRetentionRow[];
    averageChurnRate: number;
}

export interface WebAnalyticsData {
    dateRange: {
        startDate: string;
        endDate: string;
    };
    overview: AnalyticsOverview;
    trends: AnalyticsTrendPoint[];
    retention: {
        daily: AnalyticsRetentionPeriod;
        weekly: AnalyticsRetentionPeriod;
        monthly: AnalyticsRetentionPeriod;
        churn: {
            daily: number;
            weekly: number;
            monthly: number;
        };
    };
    browserDevice: {
        browsers: AnalyticsDistributionItem[];
        operatingSystems: AnalyticsDistributionItem[];
        devices: AnalyticsDistributionItem[];
        screenResolutions: AnalyticsDistributionItem[];
    };
    trafficSources: AnalyticsTrafficSource[];
    realtime: {
        activeUsers: number;
        activePages: Array<{ path: string; users: number }>;
    };
    geography: {
        countries: Array<{ country: string; users: number; percentage: number }>;
        cities: Array<{ city: string; country: string; users: number }>;
        heatMap: Array<{ country: string; city: string; intensity: number }>;
    };
    advanced: {
        attribution: {
            utmSources: AnalyticsAdvancedItem[];
            utmCampaigns: AnalyticsAdvancedItem[];
            referrerDomains: AnalyticsAdvancedItem[];
        };
        audience: {
            languages: AnalyticsAdvancedItem[];
            timezones: AnalyticsAdvancedItem[];
        };
        journeys: {
            landingPages: AnalyticsAdvancedItem[];
        };
    };
    dataQuality: {
        totalEvents: number;
        completenessScore: number;
        fields: Array<{
            field: string;
            present: number;
            missing: number;
            completeness: number;
        }>;
    };
    organicTraffic: Array<{
        date: string;
        sessions: number;
        visitors: number;
        conversions: number;
    }>;
    bounceRateTrend: Array<{
        date: string;
        bounceRate: number;
        totalSessions: number;
    }>;
    sessionDurationTrend: Array<{
        date: string;
        avgDurationSeconds: number;
        medianDurationSeconds: number;
    }>;
    geographicGrowth: Array<{
        date: string;
        countries: Array<{ country: string; visitors: number }>;
    }>;
}

export interface Booking {
    id: number;
    booking_reference: string;
    service_id: number;
    service_name?: string;
    staff_id?: number;
    staff_name?: string;
    customer_name: string;
    customer_email: string;
    customer_phone: string;
    booking_date: string;
    booking_time: string;
    duration_minutes: number;
    notes?: string;
    status: 'pending' | 'confirmed' | 'completed' | 'cancelled' | 'no-show';
    payment_status: 'unpaid' | 'paid' | 'refunded';
    amount: number;
    created_at: string;
}

export interface TimeSlot {
    time: string;
    end_time: string;
    available: boolean;
}

export interface Testimonial {
    id: number;
    author: string;
    content: string;
    rating: number;
    source: 'ZnanyLekarz' | 'Google' | 'manual' | 'staff';
    external_id?: string;
    procedure_name?: string;
    doctor_name?: string;
    is_visible: number;
    order_index: number;
    review_date?: string | null;
    created_at: string;
    updated_at: string;
}

export interface TestimonialSyncResult {
    inserted: number;
    skipped: number;
    errors: { external_id?: string; error: string }[];
}

export interface TestimonialTranslations {
    en?: { content: string; author: string; procedure_name: string };
    de?: { content: string; author: string; procedure_name: string };
}

export type PatientContentType = 'guide' | 'preparation' | 'faq' | 'resource';

export interface PatientContent {
    id: number;
    content_type: PatientContentType;
    title: string;
    slug: string;
    summary?: string;
    content?: string;
    icon_key?: string;
    category?: string;
    file_url?: string;
    file_name?: string;
    image_url?: string;
    seo_metadata?: {
        seoTitle?: string;
        metaDescription?: string;
        focusKeyword?: string;
        schemaMarkup?: unknown;
        hreflangOverrides?: unknown;
    };
    order_index: number;
    is_published: number;
    published_at?: string;
    created_at: string;
    updated_at: string;
}

export type ClientMessageStatus = 'new' | 'read' | 'archived';

export interface ClientMessage {
    id: number;
    name: string;
    email: string;
    subject: string;
    message: string;
    status: ClientMessageStatus;
    createdAt: string;
    updatedAt: string;
    readAt: string | null;
    archivedAt: string | null;
}

export interface ClientMessagesResponse {
    items: ClientMessage[];
    unreadCount: number;
    page: number;
    limit: number;
    total: number;
    totalPages: number;
}

export interface ApiResponse<T> {
    success: boolean;
    data?: T;
    error?: string;
    message?: string;
    pagination?: {
        page: number;
        limit: number;
        total: number;
        totalPages: number;
    };
}

export type MedievalEntityType =
    | 'merchant_caravans'
    | 'pilgrimage_itineraries'
    | 'feudal_waypoints'
    | 'trade_routes'
    | 'seasonal_hazards'
    | 'currency_exchanges'
    | 'supply_chains'
    | 'permit_authorities'
    | 'traveler_manifests';

export type MedievalAuditOperation = 'create' | 'read' | 'update' | 'delete';

export interface MedievalAuditDiffEntry {
    path: string;
    before: unknown;
    after: unknown;
}

export interface MedievalAuditEvent {
    id: number;
    entityType: MedievalEntityType;
    entityId: number;
    operation: MedievalAuditOperation;
    actorAdminUserId: number | null;
    actorEmail: string | null;
    actorRole: string | null;
    ipAddress: string | null;
    occurredAt: string;
    beforeState: Record<string, unknown> | null;
    afterState: Record<string, unknown> | null;
    stateDiff: MedievalAuditDiffEntry[];
    sessionMetadata: Record<string, unknown>;
}

export interface MedievalAuditFilters {
    entityType?: MedievalEntityType;
    operation?: MedievalAuditOperation;
    userId?: number;
    from?: string;
    to?: string;
    search?: string;
    limit?: number;
    offset?: number;
}

export interface MedievalAuditArchiveResult {
    movedRows: number;
    retentionDays: number;
    archivedAt: string;
}

export interface SeoQaSsrCheck {
    url: string;
    statusCode: number | null;
    hasMedicalClinicSchema: boolean;
    hasOpenGraph: boolean;
    hasHreflangSet: boolean;
    hasCanonical: boolean;
    errors: string[];
}

export interface SeoQaVariant {
    entityType: string;
    entityId: number;
    locationId: number;
    locationSlug: string;
    locationName: string;
    procedureSlug: string;
    procedureName: string;
    canonicalUrl: string;
    aiContentStatus: string | null;
    seoQuality: {
        duplicateRisk: boolean;
        contentVariantPresent: boolean;
    };
    metadataValidation: {
        schemaMedicalClinic: boolean | null;
        openGraph: boolean | null;
        hreflang: boolean | null;
        checks: SeoQaSsrCheck[];
    };
    indexation: {
        isIndexed: number | null;
        crawlStatus: string | null;
        httpStatus: number | null;
        hasIssues: boolean;
        lastCheckedAt: string | null;
        lastCrawledAt: string | null;
    };
    rankings: {
        averagePosition: number;
        impressions: number;
        clicks: number;
        ctr: number;
    };
    performance: {
        sessions24h: number;
        views24h: number;
        conversions24h: number;
        engagementRate: number;
    };
    issues: string[];
}

export interface SeoQaData {
    generatedAt: string;
    totals: {
        trackedPages: number;
        indexedPages: number;
        pendingIndexation: number;
        crawlErrors: number;
        duplicateGroups: number;
        averagePosition: number;
        avgCtr: number;
        schemaCoverage: number;
        openGraphCoverage: number;
        hreflangCoverage: number;
        ssrPassRate: number;
        /** 0–100: percentage of citation sources with consistent NAP data. */
        citationConsistencyScore?: number;
    };
    monitors: {
        crawlStatus: Record<string, number>;
        topPagesByTraffic: Array<{
            canonicalUrl: string;
            procedureName: string;
            locationName: string;
            sessions24h: number;
            conversions24h: number;
        }>;
        rankingWatchlist: Array<{
            canonicalUrl: string;
            keywordHint: string;
            averagePosition: number;
            impressions: number;
            clicks: number;
            ctr: number;
        }>;
    };
    aiInsights: {
        summary: string;
        findings: string[];
        recommendations: string[];
        riskLevel: 'low' | 'medium' | 'high';
    };
    variants: SeoQaVariant[];
}

export interface ContentLocationItem {
    id: number;
    entityType: string;
    entityId: number;
    locationId: number;
    location: { name: string; slug: string; country: string } | null;
    entity: { name: string; slug: string } | null;
    titleVariant: string | null;
    descriptionVariant: string | null;
    contentVariant: string | null;
    aiGeneratedContent: string | null;
    aiContentStatus: string;
    canonicalUrl: string | null;
    isCanonical: boolean;
    hreflangOverrides: unknown;
    schemaMarkup: unknown;
    // Open Graph
    ogTitle: string | null;
    ogDescription: string | null;
    ogImageUrl: string | null;
    ogImageAlt: string | null;
    // Twitter Card
    twitterTitle: string | null;
    twitterDescription: string | null;
    twitterImageUrl: string | null;
    // Additional SEO
    focusKeywords: string | null;
    robotsDirectives: string | null;
    h1Override: string | null;
    imageAlt: string | null;
    isPublished: boolean;
    isDeleted: boolean;
    pageViews: number;
    lastViewedAt: string | null;
    createdAt: string;
    updatedAt: string;
}

export type LocationEntityType = 'city' | 'region' | 'country' | 'metro_area' | 'district';

export interface LocationAdminItem {
    id: number;
    name: string;
    slug: string;
    type: LocationEntityType;
    country: string;
    countryCode: string;
    region?: string | null;
    regionCode?: string | null;
    postalCode?: string | null;
    latitude?: number | null;
    longitude?: number | null;
    population?: number | null;
    distanceFromClinicKm?: number | null;
    isActive: boolean;
    isPrimary: boolean;
    orderIndex: number;
    metaTitle?: string | null;
    metaDescription?: string | null;
    seoKeywords?: string | null;
    parkingInfo?: string | null;
    publicTransportInfo?: string | null;
    accommodationInfo?: string | null;
    localInsurancePartners?: Array<{ name: string; url?: string; description?: string }> | null;
    nearbyLandmarks?: string[] | null;
    createdAt: string;
    updatedAt: string;
}

export interface LocationAdminPayload {
    name: string;
    slug?: string;
    type: LocationEntityType;
    country: string;
    countryCode: string;
    region?: string;
    regionCode?: string;
    postalCode?: string;
    latitude?: number;
    longitude?: number;
    population?: number;
    distanceFromClinicKm?: number;
    isActive?: boolean;
    isPrimary?: boolean;
    orderIndex?: number;
    metaTitle?: string;
    metaDescription?: string;
    seoKeywords?: string;
    parkingInfo?: string;
    publicTransportInfo?: string;
    accommodationInfo?: string;
    localInsurancePartners?: Array<{ name: string; url?: string; description?: string }>;
    nearbyLandmarks?: string[];
}

export interface ContentLocationUpdatePayload {
    titleVariant?: string;
    descriptionVariant?: string;
    contentVariant?: string;
    aiGeneratedContent?: string;
    canonicalUrl?: string;
    isCanonical?: boolean;
    isPublished?: boolean;
    schemaMarkup?: unknown;
    hreflangOverrides?: unknown;
    // Open Graph
    ogTitle?: string;
    ogDescription?: string;
    ogImageUrl?: string;
    ogImageAlt?: string;
    // Twitter Card
    twitterTitle?: string;
    twitterDescription?: string;
    twitterImageUrl?: string;
    // Additional SEO
    focusKeywords?: string;
    robotsDirectives?: string;
    h1Override?: string;
    imageAlt?: string;
    changeSummary?: string;
}

export interface LocalSeoAiAssistPayload {
    context?: {
        entityType?: string;
        entityName?: string;
        entitySlug?: string;
        locationName?: string;
        locationSlug?: string;
        country?: string;
    };
    data: {
        titleVariant?: string;
        descriptionVariant?: string;
        contentVariant?: string;
        canonicalUrl?: string;
        isCanonical?: boolean;
        isPublished?: boolean;
        schemaMarkup?: unknown;
        hreflangOverrides?: unknown;
    };
    lang?: 'pl' | 'en' | 'de';
}

export interface LocalSeoAiGeneratedFields {
    titleVariant: string;
    descriptionVariant: string;
    contentVariant: string;
    schemaMarkup?: unknown;
    hreflangOverrides?: unknown;
}

export interface LocalSeoAiInsights {
    summary: string;
    highlights: string[];
}

export interface ContentLocationRevision {
    id: number;
    contentLocationId: number;
    revisionNumber: number;
    titleVariant: string | null;
    descriptionVariant: string | null;
    contentVariant: string | null;
    aiGeneratedContent: string | null;
    canonicalUrl: string | null;
    schemaMarkup: unknown;
    hreflangOverrides: unknown;
    isCanonical: boolean;
    isPublished: boolean;
    changedBy: number | null;
    changedByEmail: string | null;
    changeSummary: string | null;
    createdAt: string;
}

export interface LocalSeoGenerationReport {
    generatedAt: string;
    targetCities: {
        total: number;
        countries: Record<string, number>;
    };
    byEntityType: Record<
        'procedure' | 'staff' | 'news' | 'patient_content',
        {
            approvedCount: number;
            eligibleCount: number;
            skippedCount: number;
            combinationsPlanned: number;
            created: number;
            existing: number;
            skippedExamples: Array<{
                id: number;
                title: string;
                missingFields: string[];
            }>;
        }
    >;
    totals: {
        approved: number;
        eligible: number;
        skipped: number;
        plannedCombinations: number;
        created: number;
        existing: number;
    };
}

export interface LocalSeoDeleteAllReport {
    deleted: number;
    mode: 'soft' | 'permanent';
}

export interface DoctorProcedureLandingPagesReport {
    generatedAt: string;
    locationsProcessed: number;
    tripletsPlanned: number;
    created: number;
    existing: number;
    skipped: number;
    skipReasons: Array<{ staffId: number; procedureId: number; locationId: number; reason: string }>;
}

export interface Partner {
    id: number;
    name: string;
    logo_url: string;
    logo_alt: string | null;
    website_url: string | null;
    is_active: number;
    order_index: number;
    created_at: string;
    updated_at: string;
}
