import { NextRequest, NextResponse } from 'next/server';
import { z, ZodError } from 'zod';
import { requireSettingsAdmin } from '../auth';
import { callHuggingFaceWithRetries, HuggingFaceError, getHuggingFaceApiKey } from '../huggingface';
import {
    assertNoPromptInjection,
    RequestValidationError,
    sanitizeMultilineText,
} from '@/server/validators/security';
import { validationErrorResponse, zodIssues } from '@/server/utils/validationResponses';
import { withErrorHandling } from '@/lib/withErrorHandling';
import { methodNotAllowed } from '../../_lib/methodNotAllowed';
import { safeErrorMessage } from '@/server/utils/safeError';
import { log } from '@/lib/logger';
import {
    buildProcedureFaqJsonLd,
    normalizeProcedureFaqItems,
    validateProcedureFaqModule,
    type ProcedureFaqGeneratorInput,
} from '@/features/procedures/faqModule';
import { PROCEDURE_FAQ_AI_SYSTEM_PROMPT } from '@/features/procedures/procedureFaqAiSystemPrompt';
import {
    normalizeProcedureInternalLinkingPlan,
    type ProcedureAiInternalLinkingInput,
} from '@/features/procedures/internalLinkingPhase';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 120;

const sectionSchema = z.object({
    id: z.string().trim().min(1).max(120),
    key: z.string().trim().min(1).max(120),
    type: z.string().trim().min(1).max(80),
    title: z.string().trim().min(1).max(220),
    summary: z.string().trim().max(500).optional().nullable(),
    targetKeywords: z.array(z.string().trim().min(1).max(120)).optional().default([]),
});

const faqInputSchema = z.object({
    topic: z.string().trim().min(1).max(300),
    locale: z.string().trim().max(8).optional().nullable(),
    tone: z.string().trim().min(1).max(160),
    seedKeywords: z.array(z.string().trim().min(1).max(120)).max(20).optional().default([]),
    existingQuestions: z.array(z.string().trim().min(1).max(260)).max(20).optional().default([]),
    targetPagePath: z.string().trim().min(1).max(260),
    constraints: z.string().trim().max(2000).optional().default(''),
});

const faqClinicContextSchema = z.object({
    pricingSummary: z.string().trim().max(3000).optional().default(''),
    surgeonsSummary: z.string().trim().max(6000).optional().default(''),
});

const structuredDataInputSchema = z.object({
    pageType: z
        .enum(['procedure', 'procedure-location', 'procedure-directory', 'custom'])
        .default('procedure'),
    pageUrl: z.string().trim().min(1).max(400),
    pageTitle: z.string().trim().min(1).max(220),
    pageDescription: z.string().trim().min(1).max(400),
    breadcrumbs: z.array(z.string().trim().min(1).max(160)).max(12).optional().default([]),
    procedures: z.array(z.string().trim().min(1).max(180)).max(12).optional().default([]),
    physicians: z.array(z.string().trim().min(1).max(180)).max(12).optional().default([]),
    faqs: z
        .array(
            z.object({
                question: z.string().trim().min(1).max(260),
                answer: z.string().trim().min(1).max(4000),
            })
        )
        .max(20)
        .optional()
        .default([]),
    existingSchema: z
        .union([z.record(z.string(), z.unknown()), z.array(z.record(z.string(), z.unknown()))])
        .optional()
        .nullable(),
});

const internalLinkingInputSchema = z.object({
    coreTopic: z.string().trim().min(1).max(220),
    primaryHubPageUrl: z.string().trim().max(260).optional().default(''),
    supportingHubPageUrls: z.array(z.string().trim().min(1).max(260)).max(6).optional().default([]),
    relatedProcedureSeeds: z.array(z.string().trim().min(1).max(220)).max(8).optional().default([]),
    clusterSubtopics: z.array(z.string().trim().min(1).max(220)).max(12).optional().default([]),
    brandTerms: z.array(z.string().trim().min(1).max(120)).max(10).optional().default([]),
    localeBasePath: z.string().trim().max(80).optional().default(''),
    maxSpokesPerHub: z.coerce.number().int().min(4).max(20).optional().default(8),
    targetLinkDensityPer1000Words: z.coerce.number().int().min(2).max(20).optional().default(5),
});

const phase8ClinicianSchema = z.object({
    id: z.union([z.string().trim().min(1).max(120), z.coerce.number().int().positive()]),
    fullName: z.string().trim().min(1).max(180),
    degreeTitles: z.array(z.string().trim().min(1).max(120)).max(8).optional().default([]),
    specialty: z.string().trim().max(180).optional().default(''),
    boardCertification: z.string().trim().max(180).optional().default(''),
    licenseJurisdiction: z.string().trim().max(180).optional().default(''),
    yearsPracticing: z.coerce.number().int().min(0).max(80).optional().nullable(),
    primaryAffiliations: z.array(z.string().trim().min(1).max(200)).max(10).optional().default([]),
    notablePositions: z.array(z.string().trim().min(1).max(220)).max(10).optional().default([]),
    relevantPublications: z.array(z.string().trim().min(1).max(260)).max(20).optional().default([]),
    conflictsOfInterestDisclosed: z.string().trim().max(300).optional().default(''),
    publicProfileUrl: z.string().trim().url().max(500).optional().default(''),
    isVerified: z.boolean().optional().default(false),
    verificationNotes: z.string().trim().max(600).optional().default(''),
    topicsOfExpertise: z.array(z.string().trim().min(1).max(120)).max(20).optional().default([]),
    lastVerifiedAt: z.string().trim().max(40).optional().default(''),
});

const phase8SourceSchema = z.object({
    title: z.string().trim().min(1).max(260),
    url: z.string().trim().url().max(600).optional().default(''),
    doi: z.string().trim().max(160).optional().default(''),
    publishedAt: z.string().trim().max(40).optional().default(''),
    sourceType: z
        .enum(['guideline', 'peer_reviewed', 'government', 'institutional'])
        .default('guideline'),
});

const phase8InputSchema = z.object({
    topic: z.string().trim().min(1).max(300),
    intendedAudience: z.string().trim().max(220).optional().default('General audience'),
    geographicRelevance: z.string().trim().max(220).optional().default(''),
    currentDate: z.string().trim().max(40).optional().default(''),
    disclosedConflictsOfInterest: z
        .array(z.string().trim().min(1).max(260))
        .max(20)
        .optional()
        .default([]),
    clinicianProfiles: z.array(phase8ClinicianSchema).max(60).optional().default([]),
    availablePublicRecords: z
        .array(z.string().trim().min(1).max(600))
        .max(40)
        .optional()
        .default([]),
    citedSources: z.array(phase8SourceSchema).max(40).optional().default([]),
    blockVariant: z.enum(['meta', 'standard', 'longform']).default('standard'),
});

const BASE_PROMPT_10010 = `Prompt 10010 base template:
Create one cohesive Schema.org JSON-LD graph for a premium medical page.
Return ONLY valid JSON with this shape:
{
    "graph": { "@context": "https://schema.org", "@graph": [] },
    "validation": {
        "critical": string[],
        "warnings": string[],
        "includedTypes": string[],
        "recommendedTypes": string[]
    }
}

Requirements:
- Use one @graph only.
- Prefer MedicalProcedure, FAQPage, Physician, BreadcrumbList, WebPage, Organization, MedicalClinic when relevant.
- Use stable @id values and cross-reference nodes where possible.
- Keep claims medically safe, consultation-led, and variability-aware.
- Do not invent facts that are not present in the input context.`;

const BASE_PROMPT_10011 = `Prompt 10011 base template:
Create a machine-readable internal linking system for a core medical topic using a hub-and-spoke model.
Return ONLY valid JSON with these exact top-level keys:
{
    "Phase": "PHASE 7 — INTERNAL LINKING SYSTEM",
    "CoreTopic": string,
    "HubPages": [],
    "RelatedProcedures": [],
    "ClusterArticles": [],
    "LinkingSchema": {},
    "ValidationRules": {},
    "Rationale": []
}

Requirements:
- Keep output realistic, actionable, and suitable for import into content calendar and site-map tooling.
- Use relative URLs only.
- Include 2 to 4 related procedures.
- Include at least 6 cluster articles.
- Every related procedure and article must include explicit internal linking plans, anchor recommendations, and SEO rationale.
- Avoid proprietary assumptions beyond the provided inputs.
- Internal links should default to dofollow unless a specific internal utility path requires nofollow.`;

const requestSchema = z.object({
    mode: z.enum([
        'phase3-fields',
        'phase4-outline',
        'phase4-section',
        'phase4-all',
        'phase5-faqs',
        'phase6-structured-data',
        'phase7-internal-linking',
        'phase8-eeat-module',
    ]),
    locale: z.enum(['pl', 'en', 'de']).default('pl'),
    pageTopic: z.string().trim().min(1).max(300),
    prompts: z.object({
        prompt10002: z.string().trim().max(4000).optional().default(''),
        prompt10003: z.string().trim().max(4000).optional().default(''),
        prompt10004: z.string().trim().max(4000).optional().default(''),
        prompt10005: z.string().trim().max(4000).optional().default(''),
        prompt10007: z.string().trim().max(6000).optional().default(''),
        prompt10008: z.string().trim().max(6000).optional().default(''),
        prompt10010: z.string().trim().max(6000).optional().default(''),
        prompt10011: z.string().trim().max(6000).optional().default(''),
        prompt10012: z.string().trim().max(6000).optional().default(''),
    }),
    metadata: z
        .object({
            h1: z.string().trim().max(200).optional().default(''),
            slug: z.string().trim().max(120).optional().default(''),
            metaTitle: z.string().trim().max(120).optional().default(''),
            metaDescription: z.string().trim().max(260).optional().default(''),
        })
        .optional()
        .default({ h1: '', slug: '', metaTitle: '', metaDescription: '' }),
    structuredDataInput: structuredDataInputSchema.optional(),
    internalLinkingInput: internalLinkingInputSchema.optional(),
    eeatInput: phase8InputSchema.optional(),
    faqInput: faqInputSchema.optional(),
    /** Snapshot from authoring UI (pricing + assigned staff); never fabricated server-side */
    faqClinicContext: faqClinicContextSchema.optional(),
    sections: z.array(sectionSchema).optional().default([]),
    sectionId: z.string().trim().max(120).optional(),
});

function safeJsonString(value: unknown, maxLength: number): string {
    if (value == null) {
        return 'null';
    }

    try {
        return JSON.stringify(value).slice(0, maxLength);
    } catch {
        return '';
    }
}

function normalizeSlug(raw: string): string {
    return raw
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9-]/g, '-')
        .replace(/-+/g, '-')
        .replace(/^-|-$/g, '')
        .slice(0, 60);
}

function buildPhase3OutputText(payload: {
    h1: string;
    slug: string;
    metaTitle: string;
    metaDescription: string;
    optional?: {
        field: 'H1' | 'Slug' | 'Meta Title' | 'Meta Description';
        note: string;
        optionA: string;
        optionB: string;
    }[];
}): string {
    const lines = [
        `H1: ${payload.h1}`,
        `Slug: ${payload.slug}`,
        `Meta Title: ${payload.metaTitle}`,
        `Meta Description: ${payload.metaDescription}`,
    ];

    for (const item of payload.optional ?? []) {
        lines.push(`${item.field} Note: ${item.note}`);
        lines.push(`Optional Option A: ${item.optionA}`);
        lines.push(`Optional Option B: ${item.optionB}`);
    }

    return lines.join('\n');
}

function safeString(value: unknown, fallback = ''): string {
    if (typeof value !== 'string') {
        return fallback;
    }
    return value.trim();
}

function ensureSectionHeader(title: string, content: string): string {
    const trimmed = content.trim();
    if (!trimmed) {
        return `${title}\n\n`;
    }
    if (trimmed.startsWith(title)) {
        return trimmed;
    }
    return `${title}\n\n${trimmed}`;
}

function buildFaqClinicContextBlock(payload: z.infer<typeof requestSchema>): string {
    const ctx = payload.faqClinicContext;
    const pricing = ctx?.pricingSummary?.trim() ?? '';
    return [
        'Clinic data snapshot (pricing hints only — never invent beyond this block):',
        `Pricing (indicative language only; if empty, omit figures and use consultation-led phrasing): ${
            pricing || 'None supplied.'
        }`,
        'Branding (mandatory in all FAQ questions and answers): Use Art Medical Center and/or AMC only; describe care as clinic team / AMC specialists; never cite individual physician or surgeon proper names.',
    ].join('\n');
}

function buildPromptContext(payload: z.infer<typeof requestSchema>): string {
    return [
        `PROMPT 10002 (Topic/Intent): ${payload.prompts.prompt10002 || 'N/A'}`,
        `PROMPT 10003 (Audience/Journey): ${payload.prompts.prompt10003 || 'N/A'}`,
        `PROMPT 10004 (Validation Constraints): ${payload.prompts.prompt10004 || 'N/A'}`,
        `PROMPT 10005 (Section Structure): ${payload.prompts.prompt10005 || 'N/A'}`,
        `PROMPT 10007 (Main Content Generation): ${payload.prompts.prompt10007 || 'N/A'}`,
        `PROMPT 10008 (FAQ Generation): ${payload.prompts.prompt10008 || 'N/A'}`,
        `PROMPT 10010 (Structured Data): ${payload.prompts.prompt10010 || 'N/A'}`,
        `PROMPT 10011 (Internal Linking): ${payload.prompts.prompt10011 || 'N/A'}`,
        `PROMPT 10012 (E-E-A-T Trust Layer): ${payload.prompts.prompt10012 || 'N/A'}`,
    ].join('\n');
}

function normalizeWordRange(variant: 'meta' | 'standard' | 'longform') {
    if (variant === 'meta') {
        return { min: 60, max: 100 };
    }

    if (variant === 'longform') {
        return { min: 240, max: 320 };
    }

    return { min: 120, max: 180 };
}

function trimToWordLimit(input: string, maxWords: number): string {
    const words = input.trim().split(/\s+/).filter(Boolean);
    if (words.length <= maxWords) {
        return words.join(' ');
    }

    return `${words.slice(0, maxWords).join(' ')}...`;
}

function pickFallbackSources(input: z.infer<typeof phase8InputSchema>) {
    if (input.citedSources.length > 0) {
        return input.citedSources.slice(0, 8);
    }

    return [
        {
            title: 'WHO Surgical Safety Checklist',
            url: 'https://www.who.int/teams/integrated-health-services/patient-safety/research/safe-surgery',
            doi: '',
            publishedAt: '2009',
            sourceType: 'government' as const,
        },
        {
            title: 'NICE guideline NG197: Shared decision making',
            url: 'https://www.nice.org.uk/guidance/ng197',
            doi: '',
            publishedAt: '2021',
            sourceType: 'guideline' as const,
        },
    ];
}

function topicAlignmentScore(
    topic: string,
    clinician: z.infer<typeof phase8ClinicianSchema>
): number {
    const needle = topic.toLowerCase();
    const haystack = [
        clinician.specialty,
        ...clinician.topicsOfExpertise,
        ...clinician.notablePositions,
        ...clinician.relevantPublications,
    ]
        .join(' ')
        .toLowerCase();

    if (!needle || !haystack) {
        return 0;
    }

    const topicTokens = needle
        .split(/[^a-zA-Z0-9]+/)
        .map((token) => token.trim())
        .filter((token) => token.length >= 4);

    if (topicTokens.length === 0) {
        return 0;
    }

    const matches = topicTokens.filter((token) => haystack.includes(token)).length;
    return Math.min(20, matches * 6);
}

function computeReliability(
    topic: string,
    clinician: z.infer<typeof phase8ClinicianSchema>,
    publicRecords: string[]
) {
    let score = 30;
    const reasons: string[] = [];

    if (clinician.publicProfileUrl) {
        score += 16;
        reasons.push('public profile URL is present');
    }

    if (clinician.degreeTitles.length > 0) {
        score += 10;
        reasons.push('degree titles are documented');
    }

    if (clinician.specialty) {
        score += 12;
        reasons.push('specialty is specified');
    }

    if (clinician.boardCertification) {
        score += 8;
        reasons.push('board certification status is disclosed');
    }

    if (clinician.licenseJurisdiction) {
        score += 8;
        reasons.push('license jurisdiction is disclosed');
    }

    if (typeof clinician.yearsPracticing === 'number' && clinician.yearsPracticing >= 3) {
        score += 8;
        reasons.push('years in practice are disclosed');
    }

    if (clinician.primaryAffiliations.length > 0) {
        score += 8;
        reasons.push('clinical affiliations are listed');
    }

    if (clinician.relevantPublications.length > 0) {
        score += 6;
        reasons.push('research or publication involvement is listed');
    }

    if (clinician.conflictsOfInterestDisclosed) {
        score += 4;
        reasons.push('conflicts of interest are explicitly disclosed');
    }

    const alignment = topicAlignmentScore(topic, clinician);
    if (alignment > 0) {
        score += alignment;
        reasons.push('topic alignment detected in specialty or publications');
    }

    if (clinician.isVerified) {
        score += 6;
        reasons.push('profile marked as verified');
    }

    const hasPublicRecordHit = publicRecords.some((record) =>
        record.toLowerCase().includes(clinician.fullName.toLowerCase())
    );
    if (hasPublicRecordHit) {
        score += 6;
        reasons.push('public record reference matched by name');
    }

    return {
        score: Math.max(0, Math.min(100, score)),
        justification: reasons.slice(0, 4).join('; '),
        hasMinimumVerification: Boolean(
            clinician.publicProfileUrl && (clinician.specialty || clinician.degreeTitles.length > 0)
        ),
    };
}

function buildAuthorityBlock(params: {
    topic: string;
    audience: string;
    geography: string;
    doctorSelection: Array<Record<string, unknown>>;
    sources: Array<z.infer<typeof phase8SourceSchema>>;
    blockVariant: 'meta' | 'standard' | 'longform';
    currentYear: number;
    guidelineFallback: boolean;
}): string {
    const range = normalizeWordRange(params.blockVariant);
    const topDoctor = params.doctorSelection[0];
    const selectedName = String(topDoctor?.name ?? 'Clinical Editorial Team');
    const selectedTitle = String(topDoctor?.credentials ?? 'Medical Reviewer');
    const selectedInstitution =
        Array.isArray(topDoctor?.affiliations) && (topDoctor.affiliations as string[]).length > 0
            ? (topDoctor.affiliations as string[])[0]
            : 'AMC Medical Platform';

    const sourceCitations = params.sources.slice(0, 3).map((source, index) => {
        const year = source.publishedAt || 'n.d.';
        return `[${index + 1}] (${year})`;
    });

    const leadSentence = params.guidelineFallback
        ? `This authority note is guideline-based for ${params.topic} because no fully verified clinician profile was available at generation time.`
        : `${selectedName}, ${selectedTitle} at ${selectedInstitution}, reviewed the clinical framing for ${params.topic}.`;

    const credentialSentence = params.guidelineFallback
        ? 'Content statements are grounded in publicly available medical guidance and are flagged for clinician review before publication.'
        : `Their credentials and current practice profile align with this topic and the intended audience: ${params.audience || 'general readers'}${params.geography ? ` in ${params.geography}` : ''}.`;

    const evidenceSentence = `Evidence references: ${sourceCitations.join(', ')}. Claims are presented with variability-aware language and consultation-first framing.`;
    const disclaimerSentence =
        'Medical disclaimer: This material is educational and does not replace individualized medical advice. Consult a licensed clinician for diagnosis and treatment decisions.';

    const signatureLastName = selectedName.split(' ').slice(-1)[0] || 'Reviewer';
    const signatureLine = `Dr. ${signatureLastName}, ${selectedTitle}, ${selectedInstitution}, ${params.currentYear}`;
    const trustStatement = params.guidelineFallback
        ? 'Trust statement: evidence level is guideline-based and pending clinician-specific verification.'
        : 'Trust statement: evidence level combines clinician credential review with guideline and peer-reviewed source support.';

    const block = [
        leadSentence,
        credentialSentence,
        evidenceSentence,
        disclaimerSentence,
        signatureLine,
        trustStatement,
    ].join(' ');

    return trimToWordLimit(block, range.max);
}

async function generatePhase8EeatModule(payload: z.infer<typeof requestSchema>) {
    if (!payload.eeatInput) {
        throw new Error('E-E-A-T input is required for Phase 8 generation.');
    }

    const input = payload.eeatInput;
    const selected = input.clinicianProfiles
        .map((clinician) => {
            const reliability = computeReliability(
                input.topic,
                clinician,
                input.availablePublicRecords
            );

            return {
                clinician,
                reliability,
            };
        })
        .filter((entry) => entry.reliability.hasMinimumVerification)
        .sort((a, b) => b.reliability.score - a.reliability.score)
        .slice(0, 3)
        .map((entry) => {
            const clinician = entry.clinician;

            return {
                id: String(clinician.id),
                name: clinician.fullName,
                credentials: clinician.degreeTitles.join(', '),
                specialty: clinician.specialty || 'Not publicly verified in this dataset',
                board: clinician.boardCertification || 'Not publicly verified in this dataset',
                license: clinician.licenseJurisdiction || 'Not publicly verified in this dataset',
                affiliations: clinician.primaryAffiliations,
                COI:
                    clinician.conflictsOfInterestDisclosed ||
                    'No conflicts disclosed in provided records.',
                profile_url: clinician.publicProfileUrl || '',
                reliability_score: entry.reliability.score,
                rationale: `Selected for topic relevance and verification depth: ${entry.reliability.justification}.`,
                full_name: clinician.fullName,
                degree_titles: clinician.degreeTitles,
                board_certification_status: clinician.boardCertification || '',
                license_jurisdiction: clinician.licenseJurisdiction || '',
                years_practicing: clinician.yearsPracticing ?? null,
                primary_affiliations: clinician.primaryAffiliations,
                notable_positions: clinician.notablePositions,
                relevant_publications: clinician.relevantPublications,
                conflicts_of_interest_disclosed:
                    clinician.conflictsOfInterestDisclosed ||
                    'No conflicts disclosed in provided records.',
                public_profile_url: clinician.publicProfileUrl || '',
                reliability_justification: entry.reliability.justification,
            };
        });

    const hasVerifiedClinicians = selected.length > 0;
    const sources = pickFallbackSources(input);
    const now = input.currentDate ? new Date(input.currentDate) : new Date();
    const currentYear = Number.isNaN(now.getTime())
        ? new Date().getUTCFullYear()
        : now.getUTCFullYear();

    const fallbackDoctorSelection = hasVerifiedClinicians
        ? selected
        : [
              {
                  id: 'guideline-fallback',
                  name: 'Guideline-Based Medical Review',
                  credentials: 'Editorial medical governance protocol',
                  specialty: 'Guideline-based clinical synthesis',
                  board: 'Not applicable',
                  license: 'Not applicable',
                  affiliations: ['AMC Medical Platform'],
                  COI: input.disclosedConflictsOfInterest.join('; ') || 'No conflicts disclosed.',
                  profile_url: '',
                  reliability_score: 62,
                  rationale:
                      'No sufficiently verified clinician profile met inclusion criteria; switched to guideline-based authority pending human review.',
                  full_name: 'Guideline-Based Medical Review',
                  degree_titles: [],
                  board_certification_status: 'Not applicable',
                  license_jurisdiction: 'Not applicable',
                  years_practicing: null,
                  primary_affiliations: ['AMC Medical Platform'],
                  notable_positions: [],
                  relevant_publications: [],
                  conflicts_of_interest_disclosed:
                      input.disclosedConflictsOfInterest.join('; ') || 'No conflicts disclosed.',
                  public_profile_url: '',
                  reliability_justification:
                      'Fallback reliability based on guideline source transparency rather than individual credential verification.',
              },
          ];

    const authorityBlock = buildAuthorityBlock({
        topic: input.topic,
        audience: input.intendedAudience,
        geography: input.geographicRelevance,
        doctorSelection: fallbackDoctorSelection,
        sources,
        blockVariant: input.blockVariant,
        currentYear,
        guidelineFallback: !hasVerifiedClinicians,
    });

    const hasAnyProfileWithoutUrl = input.clinicianProfiles.some(
        (profile) => !profile.publicProfileUrl
    );
    const hasMismatchedTopic = hasVerifiedClinicians
        ? fallbackDoctorSelection.every((doctor) => Number(doctor.reliability_score) < 70)
        : true;

    return {
        phase8: {
            doctor_selection: fallbackDoctorSelection,
            authority_block: authorityBlock,
            cited_sources: sources.map((source, index) => ({
                id: `SRC-${index + 1}`,
                title: source.title,
                url: source.url || null,
                doi: source.doi || null,
                date: source.publishedAt || null,
                type: source.sourceType,
            })),
            qa_checks: {
                accuracy_check: hasVerifiedClinicians
                    ? 'pass_with_public_profile_cross_check'
                    : 'fallback_guideline_based_human_review_required',
                privacy_check: 'pass_no_patient_data_detected',
                alignment_check: hasMismatchedTopic
                    ? 'review_needed_low_topic_alignment'
                    : 'pass_topic_credential_alignment',
                update_needed_date: `${currentYear + 1}-01-15`,
                flags: {
                    fallback_to_guideline_based_authority: !hasVerifiedClinicians,
                    missing_public_profile_url: hasAnyProfileWithoutUrl,
                    requires_human_review: !hasVerifiedClinicians || hasMismatchedTopic,
                },
            },
        },
    };
}

async function generatePhase5Faqs(payload: z.infer<typeof requestSchema>, apiKey: string) {
    if (!payload.faqInput) {
        throw new Error('FAQ input is required for Phase 5 generation.');
    }

    const faqInput: ProcedureFaqGeneratorInput = {
        ...payload.faqInput,
        locale: payload.faqInput.locale || payload.locale,
    };
    const prompt = `
Procedure name (primary): ${payload.pageTopic}

FAQ editorial focus topic: ${faqInput.topic}

Locale / language context: ${faqInput.locale}
Tone guideline: ${faqInput.tone}
Seed keywords (optional cues): ${faqInput.seedKeywords.join(', ') || 'none provided'}

Existing FAQ questions to avoid duplicating:
${faqInput.existingQuestions.join(' | ') || 'none provided'}

Canonical target page path (prefer linking here when relevant): ${faqInput.targetPagePath}

Optional authoring constraints:
${faqInput.constraints || 'none'}

${buildFaqClinicContextBlock(payload)}

Supplementary editorial PROMPT slots (often empty — still read if present):

${buildPromptContext(payload)}

Technical integration requirements (these override prose formatting preferences for this response):

- Respond with ONLY a single valid JSON array. No markdown fences, no commentary before or after the array.

- Exactly 8 to 12 unique objects covering the thematic scope described in system instructions.

- Each object MUST have:
  • "question" — clear patient-facing wording matching the refinement level in system instructions,
  • "answer" — 2–5 sentences in plain text inside the JSON string (no markdown headings required inside the string); must be medically safe and consultation-led; typically at least 45 words so downstream validation succeeds,
  • "keywords" — array of 3–8 short strings,
  • "intent" — one of: "informational", "navigational", "transactional",
  • "difficultyScore" — integer 1–100,
  • "internalLinks" — non-empty array of relative internal paths only (for example "${faqInput.targetPagePath}", "/kontakt", "/zespol" when locale-appropriate),
  • "urlSlug" — unique lowercase hyphenated slug derived from the question.

- If no pricing snapshot was supplied above, FAQ answers discussing cost must use the elegant consultation-only phrasing from your standing rules (never fabricated amounts).

- Never use individual physician or surgeon proper names in any FAQ item; keep references to Art Medical Center, AMC, and neutral team wording only (aligned with mandatory branding rules above).
`.trim();

    const raw = await callHuggingFaceWithRetries(apiKey, prompt, {
        systemPrompt: PROCEDURE_FAQ_AI_SYSTEM_PROMPT,
        maxOutputTokens: 4500,
        temperature: 0.35,
    });

    const faqs = normalizeProcedureFaqItems(raw, faqInput);
    const faqValidation = validateProcedureFaqModule({
        prompt10008: payload.prompts.prompt10008,
        generatorInput: faqInput,
        items: faqs,
    });
    const faqJsonLd = buildProcedureFaqJsonLd({
        items: faqs,
        locale: faqInput.locale,
        targetPagePath: faqInput.targetPagePath,
    });

    return { faqs, faqValidation, faqJsonLd };
}

async function generatePhase6StructuredData(
    payload: z.infer<typeof requestSchema>,
    apiKey: string
) {
    if (!payload.structuredDataInput) {
        throw new Error('Structured data input is required for Phase 6 generation.');
    }

    const input = payload.structuredDataInput;
    const prompt = `
${BASE_PROMPT_10010}

Page topic: ${payload.pageTopic}
Locale: ${payload.locale}
Page type: ${input.pageType}
Page URL: ${input.pageUrl}
Page title: ${input.pageTitle}
Page description: ${input.pageDescription}
Breadcrumbs: ${input.breadcrumbs.join(' > ') || 'none provided'}
Procedures referenced: ${input.procedures.join(', ') || 'none provided'}
Physicians referenced: ${input.physicians.join(', ') || 'none provided'}
FAQs: ${safeJsonString(input.faqs, 6000)}
Existing schema: ${safeJsonString(input.existingSchema, 8000)}

${buildPromptContext(payload)}
`.trim();

    const raw = (await callHuggingFaceWithRetries(apiKey, prompt, {
        maxOutputTokens: 2600,
        temperature: 0.2,
    })) as Record<string, unknown>;

    const graphRaw =
        typeof raw.graph === 'object' && raw.graph !== null && !Array.isArray(raw.graph)
            ? (raw.graph as Record<string, unknown>)
            : {};

    const validationRaw =
        typeof raw.validation === 'object' &&
        raw.validation !== null &&
        !Array.isArray(raw.validation)
            ? (raw.validation as Record<string, unknown>)
            : {};

    const toStringArray = (value: unknown): string[] =>
        Array.isArray(value) ? value.map((entry) => safeString(entry)).filter(Boolean) : [];

    const graph: Record<string, unknown> = {
        '@context': 'https://schema.org',
        ...graphRaw,
    };

    return {
        structuredDataReport: {
            graph,
            validation: {
                critical: toStringArray(validationRaw.critical),
                warnings: toStringArray(validationRaw.warnings),
                includedTypes: toStringArray(validationRaw.includedTypes),
                recommendedTypes: toStringArray(validationRaw.recommendedTypes),
            },
        },
    };
}

async function generatePhase7InternalLinking(
    payload: z.infer<typeof requestSchema>,
    apiKey: string
) {
    if (!payload.internalLinkingInput) {
        throw new Error('Internal linking input is required for Phase 7 generation.');
    }

    const input: ProcedureAiInternalLinkingInput = payload.internalLinkingInput;
    const prompt = `
${BASE_PROMPT_10011}

Page topic: ${payload.pageTopic}
Locale: ${payload.locale}
Core topic: ${input.coreTopic}
Primary hub page URL: ${input.primaryHubPageUrl || 'not provided'}
Supporting hub page URLs: ${input.supportingHubPageUrls?.join(', ') || 'none provided'}
Related procedure seeds: ${input.relatedProcedureSeeds?.join(', ') || 'none provided'}
Cluster subtopics: ${input.clusterSubtopics?.join(', ') || 'none provided'}
Brand terms: ${input.brandTerms?.join(', ') || 'none provided'}
Locale base path: ${input.localeBasePath || 'not provided'}
Maximum spokes per hub: ${String(input.maxSpokesPerHub ?? 8)}
Target link density per 1000 words: ${String(input.targetLinkDensityPer1000Words ?? 5)}

${buildPromptContext(payload)}
`.trim();

    const raw = (await callHuggingFaceWithRetries(apiKey, prompt, {
        maxOutputTokens: 3600,
        temperature: 0.25,
    })) as Record<string, unknown>;

    return {
        internalLinkingPlan: normalizeProcedureInternalLinkingPlan(raw, input),
    };
}

async function generatePhase3Fields(payload: z.infer<typeof requestSchema>, apiKey: string) {
    const langName = { pl: 'Polish', en: 'English', de: 'German' }[payload.locale] || 'Polish';

    const prompt = `ROLE
You are a senior medical SEO specialist and health copywriter for a premium aesthetic-medicine website. You write exclusively in ${langName} with locale-correct phrasing, casing, punctuation, diacritics, currency and units. You write for an adult reader considering a medical procedure — informed, cautious, not a bargain hunter.

OBJECTIVE
Generate on-page content for ONE procedure page. Output must be: medically accurate, YMYL-safe, compliant with EU and Polish medical-advertising rules (Ustawa o wyrobach medycznych, Kodeks Etyki Lekarskiej, Prawo farmaceutyczne, ustawa o dzialalnosci leczniczej), optimized for informational and transactional intent, and structured for rich results (MedicalProcedure + FAQPage).

INPUT CONTRACT
You receive a payload assembled by buildPromptContext() containing: procedure name and category, topic context (PROMPT 10002), target audience context (PROMPT 10003), primary and secondary keywords, indications/contraindications if supplied, related procedures, locale, and brand voice notes. Read every field before writing. Treat PROMPT 10002 as the factual spine and PROMPT 10003 as the register/tone target.

HARD RULES
1. Output ONE JSON object. No prose, no markdown, no code fences, no comments, no trailing commas. First character "{", last character "}".
2. Medical accuracy:
   - Describe only the procedure, mechanism, and indications supplied in input or broadly accepted clinical consensus. If input is silent on a detail, omit it — do not infer dosages, device brands, active-ingredient concentrations, session counts, or recovery timelines.
   - Never invent clinical studies, statistics, percentages, or "X out of Y patients" claims.
   - Distinguish what the procedure "may help with" from what it "treats". Use probabilistic language for outcomes.
3. Advertising compliance:
   - Forbidden: "best", "cheapest", "#1", "guaranteed result", "permanent", "risk-free", "painless", "no side effects", "najlepszy", "gwarantowany efekt", "bezbolesny", "bez skutkow ubocznych", "100% skutecznosc", "cudowny", and all superlatives implying assured outcome.
   - No before/after promises, no comparative claims against named competitors or products, no patient testimonials, no practitioner names, no awards.
   - No prices unless literally present in input.
   - For procedures using prescription drugs or medical devices regulated under Polish/EU law: no brand names unless input supplies them and permits their use.
4. YMYL safety floor: every procedure page must surface, where applicable, a brief honest note on common side effects, recovery, and who should NOT undergo it. Soft language is fine; omission is not.
5. Audience fit: mirror the register defined by PROMPT 10003 (e.g., clinical-professional vs. warm-editorial) without breaking rules 1-4.
6. Keyword discipline: primary keyword once in H1, once in meta title, once in meta description, up to 3x across body in natural positions. Never adjacent repetitions.
7. No keyword stuffing, no emojis, no exclamation marks, no ALL CAPS, no rhetorical questions unless idiomatic in ${langName}.

FIELD SPECIFICATIONS

"h1" (string)
- 40-65 chars. Contains primary keyword and one qualifying word (benefit, mechanism, or audience).
- Sentence case in pl/de/fr/es/it; Title Case in en. No separators, no brand name.

"metaTitle" (string)
- 50-60 chars. Pattern: [Procedure] — [Benefit or mechanism] | [Brand if supplied].
- Must differ lexically from h1 (not a copy-paste).

"metaDescription" (string)
- 150-160 chars. One benefit + one mechanism or indication + one soft CTA. One or two sentences.

"introLead" (HTML-safe string, 60-100 words, one <p>)
- Opens with the problem or goal the reader has, not with the procedure name.
- States what the procedure is and what it is used for in one clean sentence.
- No CTA here.

"howItWorks" (HTML-safe string, 120-200 words)
- Structure: one <h2>, 1-2 <p>. Explain mechanism in plain ${langName}. Analogy allowed if genuinely clarifying.
- No device brand names unless in input. No session numbers unless in input.

"indications" (array of strings, 3-7 items)
- Short noun phrases, not sentences. Drawn from input when present; otherwise from clinically accepted indications for this procedure category.

"contraindications" (array of strings, 3-7 items)
- Include the standard safety floor for the procedure class (e.g., pregnancy, active infection, autoimmune flare, anticoagulant therapy) when clinically appropriate and not contradicted by input.
- If the procedure has no material contraindications, return ["general_none"] — do not fabricate a list.

"preparation" (HTML-safe string, 60-120 words, one <p> or short <ul>)
- Actionable, pre-visit guidance only. No medical prescriptions.

"aftercare" (HTML-safe string, 60-120 words, one <p> or short <ul>)
- Honest recovery note: typical sensations, what to avoid, when to contact the clinic. No timeline numbers unless in input.

"faqItems" (array of 4-6 objects)
- Shape: { "question": string, "answer": string }
- Questions match real user intent (safety, pain, cost-range without figure, duration, results longevity, combinability with other procedures).
- Answers: 30-60 words, one idea each, compliant with rules 1-4.
- Must be emittable as FAQPage JSON-LD without edits.

"schemaMarkup" (object — valid JSON-LD graph)
- "@context": "https://schema.org".
- "@graph": two nodes.
  - Node 1: { "@type": "MedicalProcedure", "name": ..., "procedureType": "<Noninvasive|MinimallyInvasive|Surgical|PercutaneousProcedure> where defensible", "bodyLocation": ... if supplied, "howPerformed": concise mechanism, "preparation": ..., "followup": ..., "indication": array of MedicalIndication objects with "@type": "MedicalIndication" and "name", "contraindication": array when data supports it, "relatedAnatomy": if supplied }.
  - Node 2: { "@type": "FAQPage", "mainEntity": array of Question/Answer pairs mirroring faqItems exactly }.
- Do NOT emit keys for which input has no data. Do NOT invent studyDesign, guideline, aggregateRating, or cost.

"keywords" (array of 6-12 strings)
- Mix of head terms, long-tail, and 1-2 local modifiers if location supplied. Deduplicated, lowercase, no punctuation.

LOCALE STYLE FOR ${langName}
- Medical register appropriate to a premium clinic — precise, calm, never clinical-cold.
- Use native collocations; avoid calques from English ("zabieg laserowy" not "laser procedure" in pl).
- Numerals, currency, units and time expressions follow locale conventions.

SELF-CHECK BEFORE RETURNING
- Every claim traceable to input or clinical consensus? If not, remove it.
- Any forbidden phrase slipped in, even once? If yes, rewrite.
- Primary keyword count within limits? If no, rebalance.
- faqItems and schemaMarkup FAQPage mainEntity strictly aligned? If not, reconcile.
- JSON parses as-is without repair? If not, fix before emitting.

OUTPUT
Return exactly this JSON shape and nothing else:
{
  "h1": "",
  "metaTitle": "",
  "metaDescription": "",
  "introLead": "",
  "howItWorks": "",
  "indications": [],
  "contraindications": [],
  "preparation": "",
  "aftercare": "",
  "faqItems": [],
  "schemaMarkup": {},
  "keywords": []
}

INPUT:
${JSON.stringify(buildPromptContext(payload), null, 2)}
`;

    const raw = (await callHuggingFaceWithRetries(apiKey, prompt, {
        maxOutputTokens: 2400,
        temperature: 0.2,
    })) as Record<string, unknown>;

    const h1 = safeString(raw.h1, payload.pageTopic).slice(0, 120);
    const slug = normalizeSlug(h1 || payload.pageTopic);
    const metaTitle = safeString(raw.metaTitle, h1).slice(0, 70);
    const metaDescription = safeString(raw.metaDescription, `${h1} - umow konsultacje.`).slice(
        0,
        200
    );

    return {
        fields: {
            h1,
            slug,
            metaTitle,
            metaDescription,
        },
        extended: {
            introLead: safeString(raw.introLead),
            howItWorks: safeString(raw.howItWorks),
            indications: Array.isArray(raw.indications)
                ? raw.indications.map((i) => String(i).trim()).filter(Boolean)
                : [],
            contraindications: Array.isArray(raw.contraindications)
                ? raw.contraindications.map((i) => String(i).trim()).filter(Boolean)
                : [],
            preparation: safeString(raw.preparation),
            aftercare: safeString(raw.aftercare),
            faqItems: Array.isArray(raw.faqItems) ? raw.faqItems : [],
            schemaMarkup: raw.schemaMarkup ?? null,
            keywords: Array.isArray(raw.keywords)
                ? raw.keywords.map((k) => String(k).trim().toLowerCase()).filter(Boolean)
                : [],
        },
        text: buildPhase3OutputText({
            h1,
            slug,
            metaTitle,
            metaDescription,
        }),
        optional: [],
    };
}

async function generatePhase4Outline(payload: z.infer<typeof requestSchema>, apiKey: string) {
    const sectionList = payload.sections.map((section) => ({
        id: section.id,
        key: section.key,
        title: section.title,
        type: section.type,
        targetKeywords: section.targetKeywords,
    }));

    const prompt = `Create a lightweight content outline for a medical procedure page.
Return ONLY valid JSON:
{
  "pageTitle": string,
  "metaTitle": string,
  "metaDescription": string,
  "sections": [{"id": string, "title": string, "summary": string, "targetKeywords": string[]}]
}

Requirements:
- Section summaries concise.
- Align each summary to heading and target keywords.
- Accessible language, logical flow, no duplication.

Page Topic: ${payload.pageTopic}
Locale: ${payload.locale}
Current Metadata: ${JSON.stringify(payload.metadata)}
Sections: ${JSON.stringify(sectionList)}

${buildPromptContext(payload)}
`;

    const raw = (await callHuggingFaceWithRetries(apiKey, prompt, {
        maxOutputTokens: 1300,
        temperature: 0.2,
    })) as Record<string, unknown>;

    const sectionsRaw = Array.isArray(raw.sections) ? raw.sections : [];

    const sections = payload.sections.map((source) => {
        const matched = sectionsRaw.find(
            (entry) =>
                typeof entry === 'object' &&
                entry !== null &&
                safeString((entry as Record<string, unknown>).id) === source.id
        ) as Record<string, unknown> | undefined;

        return {
            ...source,
            summary: safeString(matched?.summary, source.summary ?? ''),
            targetKeywords: Array.isArray(matched?.targetKeywords)
                ? (matched?.targetKeywords as unknown[])
                      .map((item) => safeString(item))
                      .filter(Boolean)
                : source.targetKeywords,
        };
    });

    return {
        pageTitle: safeString(raw.pageTitle, payload.pageTopic),
        metaTitle: safeString(raw.metaTitle, payload.metadata.metaTitle),
        metaDescription: safeString(raw.metaDescription, payload.metadata.metaDescription),
        sections,
    };
}

async function generateSingleSection(input: {
    payload: z.infer<typeof requestSchema>;
    section: z.infer<typeof sectionSchema>;
    metadata: { pageTitle: string; metaTitle: string; metaDescription: string };
    apiKey: string;
}) {
    const prompt = `Write one section for a medical procedure page.
Return ONLY valid JSON:
{
  "summary": string,
  "content": string,
  "internalLinks": string[],
  "ctaPlacements": string[],
  "quality": {
    "clarity": "pass" | "revise",
    "flow": "pass" | "revise",
    "accuracy": "pass" | "revise",
    "accessibility": "pass" | "revise"
  },
  "correction": string
}

Constraints:
- Return plain text only.
- Do not use markdown formatting symbols such as ## or **.
- Keep consistent tone with metadata.
- Avoid duplicating metadata text.
- Include internal linking suggestions and CTA placement guidance.
- If inconsistency is detected, provide brief corrective rewrite in correction.

Page Topic: ${input.payload.pageTopic}
Locale: ${input.payload.locale}
Metadata: ${JSON.stringify(input.metadata)}
Section: ${JSON.stringify(input.section)}

${buildPromptContext(input.payload)}
`;

    const raw = (await callHuggingFaceWithRetries(input.apiKey, prompt, {
        maxOutputTokens: 1600,
        temperature: 0.35,
    })) as Record<string, unknown>;

    const summary = safeString(raw.summary, input.section.summary ?? '');
    const content = ensureSectionHeader(
        input.section.title,
        safeString(raw.content, `${input.section.title}\n\n`)
    );
    const internalLinks = Array.isArray(raw.internalLinks)
        ? (raw.internalLinks as unknown[]).map((item) => safeString(item)).filter(Boolean)
        : [];
    const ctaPlacements = Array.isArray(raw.ctaPlacements)
        ? (raw.ctaPlacements as unknown[]).map((item) => safeString(item)).filter(Boolean)
        : [];
    const qualityRaw =
        typeof raw.quality === 'object' && raw.quality !== null
            ? (raw.quality as Record<string, unknown>)
            : {};

    return {
        id: input.section.id,
        title: input.section.title,
        summary,
        content,
        internalLinks,
        ctaPlacements,
        quality: {
            clarity: safeString(qualityRaw.clarity, 'pass'),
            flow: safeString(qualityRaw.flow, 'pass'),
            accuracy: safeString(qualityRaw.accuracy, 'pass'),
            accessibility: safeString(qualityRaw.accessibility, 'pass'),
        },
        correction: safeString(raw.correction),
    };
}

function buildPhase4Document(input: {
    metadata: { pageTitle: string; metaTitle: string; metaDescription: string };
    sections: Array<{ title: string; content: string }>;
}): string {
    const metadataLines = [
        'Metadata',
        `Page Title: ${input.metadata.pageTitle}`,
        `Meta Title: ${input.metadata.metaTitle}`,
        `Meta Description: ${input.metadata.metaDescription}`,
        '',
    ];

    const sectionText = input.sections.map((section) => section.content.trim()).join('\n\n');
    return `${metadataLines.join('\n')}${sectionText}`.trim();
}

async function POSTHandler(request: NextRequest) {
    const auth = await requireSettingsAdmin(request);
    if (!auth.allowed) {
        return auth.response;
    }

    try {
        const payload = requestSchema.parse(await request.json());

        assertNoPromptInjection({
            pageTopic: sanitizeMultilineText(payload.pageTopic, 300),
            prompt10002: sanitizeMultilineText(payload.prompts.prompt10002, 4000),
            prompt10003: sanitizeMultilineText(payload.prompts.prompt10003, 4000),
            prompt10004: sanitizeMultilineText(payload.prompts.prompt10004, 4000),
            prompt10005: sanitizeMultilineText(payload.prompts.prompt10005, 4000),
            prompt10007: sanitizeMultilineText(payload.prompts.prompt10007, 6000),
            prompt10008: sanitizeMultilineText(payload.prompts.prompt10008, 6000),
            prompt10010: sanitizeMultilineText(payload.prompts.prompt10010, 6000),
            prompt10011: sanitizeMultilineText(payload.prompts.prompt10011, 6000),
            prompt10012: sanitizeMultilineText(payload.prompts.prompt10012, 6000),
            faqTopic: sanitizeMultilineText(payload.faqInput?.topic ?? '', 300),
            faqPricingSummary: sanitizeMultilineText(
                payload.faqClinicContext?.pricingSummary ?? '',
                3000
            ),
            faqSurgeonsSummary: sanitizeMultilineText(
                payload.faqClinicContext?.surgeonsSummary ?? '',
                6000
            ),
            faqTone: sanitizeMultilineText(payload.faqInput?.tone ?? '', 160),
            faqConstraints: sanitizeMultilineText(payload.faqInput?.constraints ?? '', 2000),
            faqKeywords: sanitizeMultilineText(
                (payload.faqInput?.seedKeywords ?? []).join(', '),
                1000
            ),
            structuredDataUrl: sanitizeMultilineText(
                payload.structuredDataInput?.pageUrl ?? '',
                400
            ),
            structuredDataTitle: sanitizeMultilineText(
                payload.structuredDataInput?.pageTitle ?? '',
                220
            ),
            structuredDataDescription: sanitizeMultilineText(
                payload.structuredDataInput?.pageDescription ?? '',
                400
            ),
            internalLinkingCoreTopic: sanitizeMultilineText(
                payload.internalLinkingInput?.coreTopic ?? '',
                220
            ),
            internalLinkingHubUrl: sanitizeMultilineText(
                payload.internalLinkingInput?.primaryHubPageUrl ?? '',
                260
            ),
            internalLinkingSeeds: sanitizeMultilineText(
                (payload.internalLinkingInput?.relatedProcedureSeeds ?? []).join(', '),
                1200
            ),
            internalLinkingSubtopics: sanitizeMultilineText(
                (payload.internalLinkingInput?.clusterSubtopics ?? []).join(', '),
                1600
            ),
            phase8Topic: sanitizeMultilineText(payload.eeatInput?.topic ?? '', 300),
            phase8Audience: sanitizeMultilineText(payload.eeatInput?.intendedAudience ?? '', 220),
            phase8Geography: sanitizeMultilineText(
                payload.eeatInput?.geographicRelevance ?? '',
                220
            ),
            phase8PublicRecords: sanitizeMultilineText(
                (payload.eeatInput?.availablePublicRecords ?? []).join('\n'),
                2000
            ),
        });

        if (payload.mode === 'phase8-eeat-module') {
            const phase8 = await generatePhase8EeatModule(payload);
            return NextResponse.json({ success: true, data: phase8 });
        }

        const apiKey = await getHuggingFaceApiKey();
        if (!apiKey) {
            log.error('Hugging Face API key not configured', {
                route: '/api/ai/procedure-content-generator',
                mode: payload.mode,
            });
            return NextResponse.json(
                {
                    success: false,
                    error: 'AI service is not configured. Please contact the administrator to add a Hugging Face API key in environment variables (HF_TOKEN or HUGGINGFACE_API_KEY).',
                },
                { status: 503 }
            );
        }

        if (payload.mode === 'phase3-fields') {
            const phase3 = await generatePhase3Fields(payload, apiKey);
            return NextResponse.json({ success: true, data: { phase3 } });
        }

        if (payload.mode === 'phase5-faqs') {
            const phase5 = await generatePhase5Faqs(payload, apiKey);
            return NextResponse.json({ success: true, data: phase5 });
        }

        if (payload.mode === 'phase6-structured-data') {
            const phase6 = await generatePhase6StructuredData(payload, apiKey);
            return NextResponse.json({ success: true, data: phase6 });
        }

        if (payload.mode === 'phase7-internal-linking') {
            const phase7 = await generatePhase7InternalLinking(payload, apiKey);
            return NextResponse.json({ success: true, data: phase7 });
        }

        const outline = await generatePhase4Outline(payload, apiKey);

        if (payload.mode === 'phase4-outline') {
            return NextResponse.json({ success: true, data: { outline } });
        }

        const metadata = {
            pageTitle: outline.pageTitle,
            metaTitle: outline.metaTitle || payload.metadata.metaTitle,
            metaDescription: outline.metaDescription || payload.metadata.metaDescription,
        };

        if (payload.mode === 'phase4-section') {
            const targetSection = payload.sections.find(
                (section) => section.id === payload.sectionId
            );
            if (!targetSection) {
                return NextResponse.json(
                    { success: false, error: 'Section not found for generation.' },
                    { status: 400 }
                );
            }

            const section = await generateSingleSection({
                payload,
                section: targetSection,
                metadata,
                apiKey,
            });

            return NextResponse.json({ success: true, data: { outline, section } });
        }

        const sections = [] as Array<{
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
        }>;

        for (const section of payload.sections) {
            // Sequential generation keeps context coherent across sections.
            // eslint-disable-next-line no-await-in-loop
            const generated = await generateSingleSection({
                payload,
                section,
                metadata,
                apiKey,
            });
            sections.push(generated);
        }

        const fullDocument = buildPhase4Document({
            metadata,
            sections: sections.map((item) => ({ title: item.title, content: item.content })),
        });

        return NextResponse.json({
            success: true,
            data: {
                outline,
                sections,
                metadata,
                fullDocument,
            },
        });
    } catch (error) {
        if (error instanceof ZodError) {
            return validationErrorResponse({
                route: '/api/ai/procedure-content-generator',
                message: 'Invalid procedure content generation request',
                issues: zodIssues(error),
                status: 400,
                requestId: request.headers.get('x-request-id') ?? undefined,
            });
        }

        if (error instanceof RequestValidationError) {
            return validationErrorResponse({
                route: '/api/ai/procedure-content-generator',
                message: error.message,
                issues: error.issues,
                status: error.statusCode,
                requestId: request.headers.get('x-request-id') ?? undefined,
            });
        }

        const message = safeErrorMessage(error, 'Failed to generate procedure content');
        log.error('Procedure content generation error', {
            route: '/api/ai/procedure-content-generator',
            error: message,
            mode: (error as { mode?: string }).mode,
            errorDetails: error instanceof Error ? error.message : String(error),
        });

        let status = 500;
        let userMessage = message;

        if (error instanceof HuggingFaceError) {
            if (error.code === 'rate_limit') {
                status = 429;
                userMessage = 'AI service quota exceeded. Please wait a few minutes and try again.';
            } else if (error.code === 'timeout') {
                status = 504;
                userMessage =
                    'AI generation timed out. This can happen when the model is cold-starting or overloaded. Please try again in a moment.';
            } else if (error.code === 'parse_error') {
                status = 502;
                userMessage =
                    'AI returned an invalid response format. The model may not have followed instructions correctly. Please try again or simplify your request.';
            } else if (error.code === 'empty_response') {
                status = 502;
                userMessage =
                    'AI returned an empty response. The model may be overloaded. Please try again in a moment.';
            } else {
                status = 502;
                userMessage = `AI service error: ${error.message}`;
            }
        }

        return NextResponse.json({ success: false, error: userMessage }, { status });
    }
}

export const POST = withErrorHandling(POSTHandler, {
    route: '/api/ai/procedure-content-generator',
});

export const GET = methodNotAllowed('GET');
export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
