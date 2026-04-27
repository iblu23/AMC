import { z } from 'zod';
import { PROCEDURE_SEO_RULES } from '@/features/procedures/validation/seoValidation';

export const proceduresLangSchema = z.enum(['pl', 'en', 'de']);

const boolLike = z.union([z.boolean(), z.number(), z.string()]).optional();

const ALLOWED_SECTION_EMOJIS = ['🩺', '✨', '🔬', '🛡️'] as const;

function isHttpUrl(value: string): boolean {
    try {
        const parsed = new URL(value);
        return parsed.protocol === 'http:' || parsed.protocol === 'https:';
    } catch {
        return false;
    }
}

function isSiteRelativePath(value: string): boolean {
    return value.startsWith('/') && !value.startsWith('//') && !/\s/.test(value);
}

/** Editors often send `""` for unused link fields; coerce before `.url()` so validation matches UX */
const optionalUrlField = z.preprocess(
    (val: unknown) => {
        if (val === null || val === undefined) return val;
        if (typeof val === 'string' && val.trim() === '') return null;
        return val;
    },
    z
        .string()
        .trim()
        .refine(
            (value) => isHttpUrl(value) || isSiteRelativePath(value),
            'Expected an absolute URL or site-relative path'
        )
        .nullable()
        .optional()
);

const faqIntentSchema = z.preprocess(
    (value: unknown) => {
        if (typeof value !== 'string') return 'informational';
        const normalized = value.trim().toLowerCase();
        if (
            normalized === 'informational' ||
            normalized === 'navigational' ||
            normalized === 'transactional'
        ) {
            return normalized;
        }
        return 'informational';
    },
    z.enum(['informational', 'navigational', 'transactional'])
);

const sectionEmojiSchema = z.preprocess((value: unknown) => {
    if (value === null || value === undefined) return value;
    if (typeof value !== 'string') return undefined;
    const trimmed = value.trim();
    if ((ALLOWED_SECTION_EMOJIS as readonly string[]).includes(trimmed)) {
        return trimmed;
    }
    return undefined;
}, z.enum(ALLOWED_SECTION_EMOJIS).optional().nullable());

const treatmentStatusSchema = z.enum([
    'draft',
    'in_review',
    'approved',
    'scheduled',
    'published',
    'archived',
]);

const treatmentBlockSchema = z.object({
    id: z.string().trim().min(1),
    type: z.enum(['rich_text', 'image', 'diagram', 'link', 'document', 'embed', 'faq']),
    title: z.string().trim().max(200).optional().nullable(),
    content: z.string().trim().max(12000).optional().nullable(),
    url: optionalUrlField,
    imageId: z.coerce.number().int().optional().nullable(),
    alt: z.string().trim().max(300).optional().nullable(),
    orderIndex: z.coerce.number().int().min(0).optional(),
    metadata: z.record(z.string(), z.unknown()).optional(),
});

const faqGeneratorInputSchema = z.object({
    topic: z.string().trim().min(1).max(300),
    locale: z.enum(['pl', 'en', 'de']).optional().nullable(),
    tone: z.string().trim().min(1).max(160),
    seedKeywords: z.array(z.string().trim().min(1).max(120)).max(20).optional().default([]),
    existingQuestions: z.array(z.string().trim().min(1).max(260)).max(20).optional().default([]),
    targetPagePath: z.string().trim().min(1).max(260),
    constraints: z.string().trim().max(2000).optional().nullable(),
});

const faqItemSchema = z.object({
    question: z.string().trim().min(1).max(260),
    answer: z.string().trim().min(1).max(8000),
    keywords: z.array(z.string().trim().min(1).max(120)).max(10).optional().default([]),
    intent: faqIntentSchema,
    difficultyScore: z.coerce.number().int().min(1).max(100),
    internalLinks: z.array(z.string().trim().min(1).max(260)).max(10).optional().default([]),
    urlSlug: z.string().trim().min(1).max(100),
});

const faqModuleSchema = z.object({
    prompt10008: z.string().trim().max(6000).optional().nullable(),
    generatorInput: faqGeneratorInputSchema,
    items: z.array(faqItemSchema).max(12).optional().default([]),
});

const structuredSectionSchema = z.object({
    id: z.string().trim().min(1),
    key: z.string().trim().min(1).max(120),
    type: z
        .enum([
            'about',
            'indications',
            'effects',
            'course',
            'preparation',
            'recovery',
            'faq',
            'custom',
        ])
        .default('custom'),
    title: z.string().trim().min(1).max(200),
    /** Short lead-in (SEO modular editor); persisted in runtime JSON. */
    summary: z.string().trim().max(8000).optional().nullable(),
    body: z.string().trim().max(20000).optional().nullable(),
    bullets: z.array(z.string().trim().min(1).max(500)).max(20).optional().default([]),
    cta: z.string().trim().max(200).optional().nullable(),
    emoji: sectionEmojiSchema,
    trustStatement: z.string().trim().max(500).optional().nullable(),
    openBulletStyle: z.boolean().optional(),
    seoKeywords: z.array(z.string().trim().min(1).max(120)).max(20).optional().default([]),
    media: z
        .array(
            z.object({
                url: optionalUrlField,
                alt: z.string().trim().max(300).optional().nullable(),
                type: z.enum(['image', 'video']).optional(),
                mimeType: z.string().trim().max(120).optional().nullable(),
                posterUrl: optionalUrlField,
                captions: z
                    .array(
                        z.object({
                            src: z.string().trim().min(1).max(2048),
                            srclang: z.string().trim().min(1).max(16),
                            label: z.string().trim().min(1).max(120),
                            default: z.boolean().optional(),
                        })
                    )
                    .max(10)
                    .optional(),
            })
        )
        .max(10)
        .optional()
        .default([]),
    order: z.coerce.number().int().min(0).optional(),
    isCollapsed: z.boolean().optional().default(false),
    faqModule: faqModuleSchema.optional().nullable(),
});

const slugSchema = z
    .string()
    .trim()
    .min(PROCEDURE_SEO_RULES.slug.min)
    .max(PROCEDURE_SEO_RULES.slug.max)
    .regex(
        PROCEDURE_SEO_RULES.slug.pattern,
        'Slug can only contain lowercase letters, numbers and hyphens'
    );

const workflowInputSchema = z.object({
    id: z.string().trim().min(1),
    name: z.string().trim().min(1).max(200),
    type: z.string().trim().min(1).max(80),
    required: z.boolean().default(false),
    default: z.union([z.string(), z.number(), z.boolean(), z.null()]).optional(),
    description: z.string().trim().max(500).optional().nullable(),
});

const workflowOutputSchema = z.object({
    id: z.string().trim().min(1),
    name: z.string().trim().min(1).max(200),
    type: z.string().trim().min(1).max(80),
    required: z.boolean().optional().default(false),
    description: z.string().trim().max(500).optional().nullable(),
});

const workflowStepSchema = z.object({
    id: z.string().trim().min(1),
    order: z.coerce.number().int().min(0),
    title: z.string().trim().min(1).max(300),
    description: z.string().trim().max(2000).optional().nullable(),
    details: z.string().trim().max(12000).optional().nullable(),
    roleId: z.string().trim().max(120).optional().nullable(),
});

const workflowRoleSchema = z.object({
    id: z.string().trim().min(1),
    name: z.string().trim().min(1).max(200),
    responsibilities: z.array(z.string().trim().min(1).max(240)).optional().default([]),
});

const workflowResponsibilitySchema = z.object({
    id: z.string().trim().min(1),
    roleId: z.string().trim().min(1),
    summary: z.string().trim().min(1).max(400),
});

const workflowApprovalSchema = z.object({
    id: z.string().trim().min(1),
    roleId: z.string().trim().min(1),
    status: z.enum(['pending', 'approved', 'rejected', 'not_required']).default('pending'),
    note: z.string().trim().max(1000).optional().nullable(),
    approvedAt: z.string().datetime({ offset: true }).optional().nullable(),
    approvedBy: z.coerce.number().int().positive().optional().nullable(),
});

const workflowDependencySchema = z.object({
    id: z.string().trim().min(1),
    procedureId: z.coerce.number().int().positive(),
    relation: z.enum(['blocks', 'requires', 'related']).default('related'),
    note: z.string().trim().max(1000).optional().nullable(),
});

const workflowAttachmentSchema = z.object({
    id: z.string().trim().min(1),
    name: z.string().trim().min(1).max(300),
    url: z
        .string()
        .trim()
        .refine(
            (value) => isHttpUrl(value) || isSiteRelativePath(value),
            'Expected an absolute URL or site-relative path'
        ),
    mimeType: z.string().trim().max(120).optional().nullable(),
    sizeBytes: z.coerce.number().int().nonnegative().optional().nullable(),
    safe: z.boolean().default(true),
});

const customFieldDefinitionSchema: z.ZodType<{
    id: string;
    key: string;
    label: string;
    type: string;
    section?: string | null;
    required?: boolean;
    condition?: Record<string, unknown> | null;
    options?: Array<{ label: string; value: string }>;
    children?: unknown[];
}> = z.lazy(() =>
    z.object({
        id: z.string().trim().min(1),
        key: z.string().trim().min(1).max(120),
        label: z.string().trim().min(1).max(200),
        type: z.string().trim().min(1).max(80),
        section: z.string().trim().max(120).optional().nullable(),
        required: z.boolean().optional().default(false),
        condition: z.record(z.string(), z.unknown()).optional().nullable(),
        options: z
            .array(
                z.object({
                    label: z.string().trim().min(1).max(200),
                    value: z.string().trim().min(1).max(120),
                })
            )
            .optional()
            .default([]),
        children: z.array(customFieldDefinitionSchema).optional().default([]),
    })
);

export const procedureTreatmentSchema = z.object({
    locale: proceduresLangSchema.default('pl'),
    duration: z.string().trim().max(300).optional().nullable(),
    objective: z.string().trim().max(12000).optional().nullable(),
    scope: z.string().trim().max(12000).optional().nullable(),
    about_procedure: z.string().trim().max(20000).optional().nullable(),
    indications: z.string().trim().max(20000).optional().nullable(),
    effects: z.string().trim().max(20000).optional().nullable(),
    procedure_course: z.string().trim().max(20000).optional().nullable(),
    consultation_and_qualification: z.string().trim().max(20000).optional().nullable(),
    preparation_for_procedure: z.string().trim().max(20000).optional().nullable(),
    convalescence: z.string().trim().max(20000).optional().nullable(),
    contraindications: z.string().trim().max(20000).optional().nullable(),
    possible_complications: z.string().trim().max(20000).optional().nullable(),
    prerequisites: z.array(z.string().trim().min(1).max(300)).max(100).optional().default([]),
    workflow_inputs: z.array(workflowInputSchema).max(250).optional().default([]),
    workflow_outputs: z.array(workflowOutputSchema).max(250).optional().default([]),
    workflow_steps: z.array(workflowStepSchema).max(500).optional().default([]),
    workflow_roles: z.array(workflowRoleSchema).max(120).optional().default([]),
    workflow_responsibilities: z
        .array(workflowResponsibilitySchema)
        .max(400)
        .optional()
        .default([]),
    workflow_approvals: z.array(workflowApprovalSchema).max(250).optional().default([]),
    workflow_dependencies: z.array(workflowDependencySchema).max(250).optional().default([]),
    workflow_attachments: z.array(workflowAttachmentSchema).max(250).optional().default([]),
    custom_field_definitions: z.array(customFieldDefinitionSchema).max(300).optional().default([]),
    runtime_field_schema: z.record(z.string(), z.unknown()).optional().nullable(),
    runtime_field_values: z.record(z.string(), z.unknown()).optional().nullable(),
    structured_sections: z.array(structuredSectionSchema).max(40).optional().default([]),
    workflow_version: z.coerce.number().int().positive().optional().default(1),
    rich_content_blocks: z.array(treatmentBlockSchema).optional().default([]),
    editorial_status: treatmentStatusSchema.optional().default('draft'),
    editorial_notes: z.string().trim().max(5000).optional().nullable(),
    content_tags: z.array(z.string().trim().min(1).max(80)).max(30).optional().default([]),
    content_categories: z.array(z.string().trim().min(1).max(120)).max(20).optional().default([]),
    related_treatments: z.array(z.number().int().positive()).max(50).optional().default([]),
    scheduled_publish_at: z.string().datetime({ offset: true }).optional().nullable(),
    published_at: z.string().datetime({ offset: true }).optional().nullable(),
    unpublished_at: z.string().datetime({ offset: true }).optional().nullable(),
    change_summary: z.string().trim().max(500).optional().nullable(),
});

export const procedureUpdateSchema = z.object({
    slug: slugSchema.optional().nullable(),
    name: z.string().trim().min(1).optional(),
    h1: z.string().trim().min(1).max(200).optional().nullable(),
    category: z.string().trim().optional().nullable(),
    subcategory: z.string().trim().optional().nullable(),
    description: z.string().trim().optional().nullable(),
    detailed_description: z.string().trim().optional().nullable(),
    requirements: z.string().trim().optional().nullable(),
    preparations: z.string().trim().optional().nullable(),
    contraindications: z.string().trim().optional().nullable(),
    adverse_events: z.string().trim().optional().nullable(),
    duration_minutes: z.coerce.number().int().positive().optional(),
    image_url: z.string().trim().optional().nullable(),
    service_id: z.coerce.number().int().optional().nullable(),
    is_active: boolLike,
    is_featured: boolLike,
    staff_ids: z.array(z.number().int()).optional(),
    seo_title: z.string().trim().max(70).optional().nullable(),
    seo_description: z.string().trim().max(220).optional().nullable(),
    seo_keywords: z.string().trim().optional().nullable(),
    canonical_url: z.string().trim().optional().nullable(),
    og_title: z.string().trim().max(70).optional().nullable(),
    og_description: z.string().trim().max(200).optional().nullable(),
    og_image_url: z.string().trim().optional().nullable(),
    og_image_alt: z.string().trim().optional().nullable(),
    image_alt: z.string().trim().optional().nullable(),
    seo_score: z.coerce.number().int().min(0).max(100).optional(),
    slug_override_confirmed: z.coerce.boolean().optional().default(false),
    slug_override_reason: z.string().trim().max(500).optional().nullable(),
    seo_override_justification: z.string().trim().max(1000).optional().nullable(),
    schema_markup: z.string().trim().optional().nullable(),
    treatment: procedureTreatmentSchema.optional(),
});

export const procedureCreateSchema = z.object({
    name: z.string().trim().min(1),
    slug: slugSchema.optional().nullable(),
    h1: z.string().trim().min(1).max(200).optional().nullable(),
    category: z.string().trim().optional().nullable(),
    subcategory: z.string().trim().optional().nullable(),
    description: z.string().trim().optional().nullable(),
    detailed_description: z.string().trim().optional().nullable(),
    requirements: z.string().trim().optional().nullable(),
    preparations: z.string().trim().optional().nullable(),
    contraindications: z.string().trim().optional().nullable(),
    adverse_events: z.string().trim().optional().nullable(),
    duration_minutes: z.coerce.number().int().positive().optional().default(60),
    image_url: z.string().trim().optional().nullable(),
    service_id: z.coerce.number().int().optional().nullable(),
    is_active: boolLike.default(true),
    is_featured: boolLike.default(false),
    staff_ids: z.array(z.number().int()).optional(),
    seo_title: z.string().trim().max(70).optional().nullable(),
    seo_description: z.string().trim().max(220).optional().nullable(),
    seo_keywords: z.string().trim().optional().nullable(),
    canonical_url: z.string().trim().optional().nullable(),
    og_title: z.string().trim().max(70).optional().nullable(),
    og_description: z.string().trim().max(200).optional().nullable(),
    og_image_url: z.string().trim().optional().nullable(),
    og_image_alt: z.string().trim().optional().nullable(),
    image_alt: z.string().trim().optional().nullable(),
    seo_score: z.coerce.number().int().min(0).max(100).optional(),
    slug_override_confirmed: z.coerce.boolean().optional().default(false),
    slug_override_reason: z.string().trim().max(500).optional().nullable(),
    seo_override_justification: z.string().trim().max(1000).optional().nullable(),
    schema_markup: z.string().trim().optional().nullable(),
    treatment: procedureTreatmentSchema.optional(),
});

export const procedureTreatmentCommentSchema = z.object({
    locale: proceduresLangSchema.default('pl'),
    comment: z.string().trim().min(1).max(5000),
});

export const procedureTreatmentRevertSchema = z.object({
    locale: proceduresLangSchema.default('pl'),
    version_id: z.coerce.number().int().positive(),
});

export const procedureBulkDeleteSchema = z.object({
    ids: z.array(z.number().int()).min(1),
});

export const procedureBulkPriceUpdateSchema = z.object({
    updates: z
        .array(
            z.object({
                id: z.number().int(),
                price: z.coerce.number().finite(),
            })
        )
        .min(1),
});

export const assignStaffSchema = z.object({
    staff_ids: z.array(z.number().int()),
});

export const procedureStepSchema = z.object({
    title: z.string().trim().optional().nullable(),
    instructions: z.string().trim().optional().nullable(),
    order_index: z.coerce.number().int().optional(),
});

export const procedureStepUpdateSchema = procedureStepSchema.extend({
    remove_image: boolLike,
});

export const procedureStepsBulkSchema = z.object({
    steps: z.array(
        z.object({
            id: z.number().int().optional(),
            title: z.string().trim().optional().nullable(),
            instructions: z.string().trim().optional().nullable(),
        })
    ),
});

export const reorderStepsSchema = z.object({
    step_ids: z.array(z.number().int()).min(1),
});

export const reorderProceduresSchema = z.object({
    items: z
        .array(
            z.object({
                id: z.number().int().positive(),
                order_index: z.number().int().min(0),
            })
        )
        .min(1),
});
