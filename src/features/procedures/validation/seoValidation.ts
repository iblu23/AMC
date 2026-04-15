import { analyzeSeo, generateSeoSlug } from '@/lib/procedureSeo';
import {
    validateProcedureFaqModule,
    type ProcedureFaqModuleData,
} from '@/features/procedures/faqModule';

export const PROCEDURE_SEO_RULES = {
    slug: {
        min: 3,
        max: 60,
        pattern: /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
    },
    metaTitle: { min: 50, max: 60 },
    metaDescription: { min: 150, max: 160 },
    minWords: 600,
    publishMinScore: 70,
} as const;

export type ValidationSeverity = 'critical' | 'warning' | 'info';

export interface ValidationIssue {
    code:
        | 'missing_h1'
        | 'missing_slug'
        | 'invalid_slug'
        | 'missing_meta_title'
        | 'missing_meta_description'
        | 'meta_title_length'
        | 'meta_description_length'
        | 'duplicate_meta_title'
        | 'duplicate_meta_description'
        | 'keyword_stuffing'
        | 'low_word_count'
        | 'missing_faq'
        | 'faq_count_invalid'
        | 'faq_answer_too_short'
        | 'faq_internal_links_invalid'
        | 'faq_json_ld_invalid'
        | 'low_readability'
        | 'weak_internal_linking';
    severity: ValidationSeverity;
    field: string;
    message: string;
    recommendation: string;
}

export interface ValidationScoreBreakdown {
    foundation: number;
    metadata: number;
    contentDepth: number;
    readability: number;
    linking: number;
    keywordUse: number;
}

export interface ProcedureSeoValidationReport {
    score: number;
    breakdown: ValidationScoreBreakdown;
    issues: ValidationIssue[];
    criticalBlockers: ValidationIssue[];
    recommendations: string[];
    wordCount: number;
    canPublish: boolean;
}

interface StructuredSection {
    id?: string;
    key?: string;
    title?: string;
    body?: string;
    bullets?: string[];
    cta?: string;
    type?: string;
    media?: Array<{ alt?: string | null }>;
    faqModule?: ProcedureFaqModuleData | null;
}

export interface ProcedureSeoValidationInput {
    name: string;
    slug?: string | null;
    seoTitle?: string | null;
    seoDescription?: string | null;
    seoKeywords?: string | null;
    description?: string | null;
    canonicalUrl?: string | null;
    ogTitle?: string | null;
    ogDescription?: string | null;
    imageAlt?: string | null;
    hasImage?: boolean;
    treatment?: {
        about_procedure?: string | null;
        indications?: string | null;
        effects?: string | null;
        procedure_course?: string | null;
        consultation_and_qualification?: string | null;
        preparation_for_procedure?: string | null;
        convalescence?: string | null;
        contraindications?: string | null;
        possible_complications?: string | null;
        rich_content_blocks?: unknown;
        runtime_field_values?: Record<string, unknown> | null;
        structured_sections?: unknown;
    };
    duplicateMetaTitle?: boolean;
    duplicateMetaDescription?: boolean;
    targetStatus?: 'draft' | 'in_review' | 'approved' | 'scheduled' | 'published' | 'archived';
}

function toText(value: unknown): string {
    return typeof value === 'string' ? value.trim() : '';
}

function countWords(text: string): number {
    return text
        .replace(/<[^>]+>/g, ' ')
        .split(/\s+/)
        .map((token) => token.trim())
        .filter((token) => token.length > 0).length;
}

function getRuntimeFieldValues(
    values: Record<string, unknown> | null | undefined
): Record<string, unknown> {
    if (!values || typeof values !== 'object') {
        return {};
    }
    return values;
}

function getStructuredSections(input: ProcedureSeoValidationInput): StructuredSection[] {
    const fromPayload = input.treatment?.structured_sections;
    if (Array.isArray(fromPayload)) {
        return fromPayload;
    }

    const runtimeValues = getRuntimeFieldValues(input.treatment?.runtime_field_values);
    const runtimeSections = runtimeValues.structured_sections;
    if (Array.isArray(runtimeSections)) {
        return runtimeSections as StructuredSection[];
    }

    return [];
}

function hasFaq(input: ProcedureSeoValidationInput): boolean {
    const sections = getStructuredSections(input);
    if (sections.some((section) => (section.type ?? section.key) === 'faq')) {
        return true;
    }

    const blocks = Array.isArray(input.treatment?.rich_content_blocks)
        ? (input.treatment?.rich_content_blocks as Array<{
              type?: string;
              title?: string | null;
              content?: string | null;
          }>)
        : [];
    if (
        blocks.some((block) => {
            if ((block.type ?? '').toLowerCase() === 'faq') {
                return true;
            }
            const title = toText(block.title).toLowerCase();
            return title.includes('faq') || title.includes('najczesciej zadawane pytania');
        })
    ) {
        return true;
    }

    return false;
}

function getFaqSection(input: ProcedureSeoValidationInput): StructuredSection | undefined {
    return getStructuredSections(input).find((section) => (section.type ?? section.key) === 'faq');
}

function getH1(input: ProcedureSeoValidationInput): string {
    const runtimeValues = getRuntimeFieldValues(input.treatment?.runtime_field_values);
    const explicit = toText(runtimeValues.h1);
    return explicit || toText(input.name);
}

function normalizeSlug(value: string | null | undefined, fallbackName: string): string {
    const candidate = toText(value) || generateSeoSlug(fallbackName);
    return candidate
        .toLowerCase()
        .replace(/[^a-z0-9-]/g, '-')
        .replace(/-+/g, '-')
        .replace(/^-|-$/g, '');
}

function detectKeywordStuffing(
    metaTitle: string,
    metaDescription: string,
    keywords: string
): boolean {
    const keywordList = keywords
        .split(',')
        .map((entry) => entry.trim().toLowerCase())
        .filter(Boolean);

    if (keywordList.length === 0) {
        return false;
    }

    const text = `${metaTitle} ${metaDescription}`.toLowerCase();
    return keywordList.some((keyword) => {
        if (keyword.length < 3) {
            return false;
        }
        const occurrences = text.split(keyword).length - 1;
        return occurrences >= 3;
    });
}

export function validateProcedureSeo(input: ProcedureSeoValidationInput): ProcedureSeoValidationReport {
    const issues: ValidationIssue[] = [];
    const h1 = getH1(input);
    const slug = normalizeSlug(input.slug, input.name);
    const metaTitle = toText(input.seoTitle);
    const metaDescription = toText(input.seoDescription);
    const seoKeywords = toText(input.seoKeywords);
    const targetStatus = input.targetStatus ?? 'draft';
    const requiresPublishGate = targetStatus === 'published' || targetStatus === 'scheduled';

    if (!h1) {
        issues.push({
            code: 'missing_h1',
            severity: 'critical',
            field: 'h1',
            message: 'H1 is required for every procedure page.',
            recommendation: 'Set a clear H1 in the editor (defaults to procedure name).',
        });
    }

    if (!slug) {
        issues.push({
            code: 'missing_slug',
            severity: 'critical',
            field: 'slug',
            message: 'Slug is required.',
            recommendation: 'Generate or enter a unique slug before publishing.',
        });
    } else {
        if (!PROCEDURE_SEO_RULES.slug.pattern.test(slug)) {
            issues.push({
                code: 'invalid_slug',
                severity: 'critical',
                field: 'slug',
                message: 'Slug format is invalid.',
                recommendation: 'Use lowercase letters, numbers and single hyphens only.',
            });
        }
        if (
            slug.length < PROCEDURE_SEO_RULES.slug.min ||
            slug.length > PROCEDURE_SEO_RULES.slug.max
        ) {
            issues.push({
                code: 'invalid_slug',
                severity: 'critical',
                field: 'slug',
                message: `Slug must be ${PROCEDURE_SEO_RULES.slug.min}-${PROCEDURE_SEO_RULES.slug.max} characters.`,
                recommendation: 'Shorten or expand the slug to match SEO limits.',
            });
        }
    }

    if (!metaTitle) {
        issues.push({
            code: 'missing_meta_title',
            severity: 'critical',
            field: 'seo_title',
            message: 'Meta title is required.',
            recommendation: 'Provide a concise title between 50-60 characters.',
        });
    } else if (
        metaTitle.length < PROCEDURE_SEO_RULES.metaTitle.min ||
        metaTitle.length > PROCEDURE_SEO_RULES.metaTitle.max
    ) {
        issues.push({
            code: 'meta_title_length',
            severity: 'warning',
            field: 'seo_title',
            message: `Meta title should be ${PROCEDURE_SEO_RULES.metaTitle.min}-${PROCEDURE_SEO_RULES.metaTitle.max} characters.`,
            recommendation: 'Adjust title length to improve SERP rendering.',
        });
    }

    if (!metaDescription) {
        issues.push({
            code: 'missing_meta_description',
            severity: 'critical',
            field: 'seo_description',
            message: 'Meta description is required.',
            recommendation: 'Add a description between 150-160 characters.',
        });
    } else if (
        metaDescription.length < PROCEDURE_SEO_RULES.metaDescription.min ||
        metaDescription.length > PROCEDURE_SEO_RULES.metaDescription.max
    ) {
        issues.push({
            code: 'meta_description_length',
            severity: 'warning',
            field: 'seo_description',
            message: `Meta description should be ${PROCEDURE_SEO_RULES.metaDescription.min}-${PROCEDURE_SEO_RULES.metaDescription.max} characters.`,
            recommendation: 'Tune description length for better click-through.',
        });
    }

    if (input.duplicateMetaTitle) {
        issues.push({
            code: 'duplicate_meta_title',
            severity: 'warning',
            field: 'seo_title',
            message: 'Meta title duplicates another page.',
            recommendation: 'Differentiate this title to avoid SERP cannibalization.',
        });
    }

    if (input.duplicateMetaDescription) {
        issues.push({
            code: 'duplicate_meta_description',
            severity: 'warning',
            field: 'seo_description',
            message: 'Meta description duplicates another page.',
            recommendation: 'Use unique benefit-focused metadata for this page.',
        });
    }

    const textFragments = [
        input.description,
        input.treatment?.about_procedure,
        input.treatment?.indications,
        input.treatment?.effects,
        input.treatment?.procedure_course,
        input.treatment?.consultation_and_qualification,
        input.treatment?.preparation_for_procedure,
        input.treatment?.convalescence,
        input.treatment?.contraindications,
        input.treatment?.possible_complications,
        ...(Array.isArray(input.treatment?.rich_content_blocks)
            ? (input.treatment?.rich_content_blocks as Array<{
                  title?: string | null;
                  content?: string | null;
              }>)
            : []
        ).flatMap((block) => [block.title, block.content]),
        ...getStructuredSections(input).flatMap((section) => [
            section.title,
            section.body,
            ...(section.bullets ?? []),
            section.cta,
        ]),
    ]
        .map((item) => toText(item))
        .filter(Boolean);

    const fullText = textFragments.join(' ');
    const wordCount = countWords(fullText);

    if (wordCount < PROCEDURE_SEO_RULES.minWords) {
        issues.push({
            code: 'low_word_count',
            severity: requiresPublishGate ? 'critical' : 'warning',
            field: 'content',
            message: `Content has ${wordCount} words. Minimum is ${PROCEDURE_SEO_RULES.minWords}.`,
            recommendation: 'Expand medical detail, recovery context, and FAQ coverage.',
        });
    }

    if (!hasFaq(input)) {
        issues.push({
            code: 'missing_faq',
            severity: 'critical',
            field: 'faq',
            message: 'At least one FAQ section is required before publish.',
            recommendation: 'Add a FAQ section with patient-focused Q&A.',
        });
    } else {
        const faqSection = getFaqSection(input);
        if (!faqSection?.faqModule || faqSection.faqModule.items.length === 0) {
            issues.push({
                code: 'faq_count_invalid',
                severity: 'critical',
                field: 'faq',
                message: 'FAQ section exists but structured FAQ items are missing.',
                recommendation:
                    'Generate or add at least three structured FAQ items before publishing.',
            });
        } else {
            const faqReport = validateProcedureFaqModule(faqSection.faqModule);

            const failedChecks = faqReport.checks.filter((check) => !check.passed);
            for (const check of failedChecks) {
                if (check.id === 'faq-count' || check.id === 'faq-uniqueness') {
                    issues.push({
                        code: 'faq_count_invalid',
                        severity: 'critical',
                        field: 'faq',
                        message: check.details,
                        recommendation:
                            check.suggestedFix || 'Generate at least three unique FAQ items.',
                    });
                }

                if (check.id === 'faq-answer-length') {
                    issues.push({
                        code: 'faq_answer_too_short',
                        severity: 'critical',
                        field: 'faq',
                        message: check.details,
                        recommendation:
                            check.suggestedFix ||
                            'Expand answers so each FAQ gives enough preparation, recovery, or consultation detail.',
                    });
                }

                if (check.id === 'faq-internal-links') {
                    issues.push({
                        code: 'faq_internal_links_invalid',
                        severity: 'critical',
                        field: 'faq',
                        message: check.details,
                        recommendation:
                            check.suggestedFix ||
                            'Use valid relative internal links such as the procedure page, contact page, or doctor page.',
                    });
                }

                if (check.id === 'faq-json-ld') {
                    issues.push({
                        code: 'faq_json_ld_invalid',
                        severity: 'critical',
                        field: 'faq',
                        message: check.details,
                        recommendation:
                            check.suggestedFix ||
                            'Rebuild the FAQPage JSON-LD so every item maps to Question and acceptedAnswer.text.',
                    });
                }
            }
        }
    }

    if (detectKeywordStuffing(metaTitle, metaDescription, seoKeywords)) {
        issues.push({
            code: 'keyword_stuffing',
            severity: 'warning',
            field: 'seo_keywords',
            message: 'Potential keyword stuffing detected in metadata.',
            recommendation: 'Reduce repetition and keep copy natural.',
        });
    }

    const seoAnalysis = analyzeSeo({
        name: input.name,
        seoTitle: metaTitle,
        seoDescription: metaDescription,
        seoKeywords,
        slug,
        canonicalUrl: toText(input.canonicalUrl),
        ogTitle: toText(input.ogTitle),
        ogDescription: toText(input.ogDescription),
        imageAlt: toText(input.imageAlt),
        hasImage: Boolean(input.hasImage),
        description: fullText,
    });

    if (seoAnalysis.readability.score < 50) {
        issues.push({
            code: 'low_readability',
            severity: 'warning',
            field: 'content',
            message: 'Readability is low for patient-facing content.',
            recommendation: 'Use shorter sentences, bullets, and clear section headings.',
        });
    }

    const hasInternalLink = /\/(zabiegi|zespol|dla-pacjentow|aktualnosci)\//i.test(fullText);
    if (!hasInternalLink) {
        issues.push({
            code: 'weak_internal_linking',
            severity: 'warning',
            field: 'content',
            message: 'No internal links detected in the content body.',
            recommendation: 'Add contextual links to related procedures, doctors, or guides.',
        });
    }

    const issuePenalty = issues.reduce((sum, issue) => {
        if (issue.severity === 'critical') return sum + 12;
        if (issue.severity === 'warning') return sum + 5;
        return sum + 1;
    }, 0);

    const breakdown: ValidationScoreBreakdown = {
        foundation: Math.max(
            0,
            30 - issues.filter((i) => i.field === 'slug' || i.field === 'h1').length * 10
        ),
        metadata: Math.max(
            0,
            25 -
                issues.filter((i) => i.field === 'seo_title' || i.field === 'seo_description')
                    .length *
                    6
        ),
        contentDepth: Math.max(0, Math.min(20, Math.round((Math.min(wordCount, 900) / 900) * 20))),
        readability: Math.round((seoAnalysis.readability.score / 100) * 10),
        linking: hasInternalLink ? 5 : 0,
        keywordUse: Math.round((seoAnalysis.keywordDensity.score / 100) * 10),
    };

    const rawScore =
        breakdown.foundation +
        breakdown.metadata +
        breakdown.contentDepth +
        breakdown.readability +
        breakdown.linking +
        breakdown.keywordUse;
    const score = Math.max(0, Math.min(100, rawScore - issuePenalty));

    const criticalBlockers = issues.filter((issue) => issue.severity === 'critical');
    const recommendations = Array.from(new Set(issues.map((issue) => issue.recommendation)));

    return {
        score,
        breakdown,
        issues,
        criticalBlockers,
        recommendations,
        wordCount,
        canPublish:
            criticalBlockers.length === 0 &&
            (!requiresPublishGate || score >= PROCEDURE_SEO_RULES.publishMinScore),
    };
}

export function buildSlugAlternatives(baseSlug: string): string[] {
    const normalized = normalizeSlug(baseSlug, baseSlug);
    if (!normalized) {
        return [];
    }

    return [
        normalized,
        `${normalized}-zabieg`,
        `${normalized}-klinika`,
        `${normalized}-szczecin`,
        `${normalized}-art-medical-center`,
    ].slice(0, 5);
}
