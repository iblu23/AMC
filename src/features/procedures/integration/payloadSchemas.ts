import { z } from 'zod';
import type { ProcedureSeoValidationInput } from '@/features/procedures/validation/seoValidation';

const editorialStatusSchema = z.enum([
    'draft',
    'in_review',
    'approved',
    'scheduled',
    'published',
    'archived',
]);

/** REST body for POST /api/admin/procedures/integration-readiness */
export const integrationReadinessRequestSchema = z.object({
    correlationId: z.string().uuid().optional(),
    seoOverrideJustification: z.string().max(8000).optional().nullable(),
    lastOrchestrationTopicFingerprint: z.string().min(1).max(64).nullable(),
    currentTopicFingerprint: z.string().min(1).max(64),
    validation: z.object({
        name: z.string().min(1).max(500),
        slug: z.string().max(120).nullable().optional(),
        seoTitle: z.string().max(220).nullable().optional(),
        seoDescription: z.string().max(400).nullable().optional(),
        seoKeywords: z.string().max(2000).nullable().optional(),
        description: z.string().max(50000).nullable().optional(),
        canonicalUrl: z.string().max(800).nullable().optional(),
        ogTitle: z.string().max(220).nullable().optional(),
        ogDescription: z.string().max(400).nullable().optional(),
        imageAlt: z.string().max(500).nullable().optional(),
        hasImage: z.boolean().optional(),
        duplicateMetaTitle: z.boolean().optional(),
        duplicateMetaDescription: z.boolean().optional(),
        targetStatus: editorialStatusSchema.optional(),
        treatment: z.unknown().optional(),
    }),
});

export type IntegrationReadinessRequest = z.infer<typeof integrationReadinessRequestSchema>;

export function toProcedureSeoValidationInput(
    parsed: IntegrationReadinessRequest['validation']
): ProcedureSeoValidationInput {
    return {
        name: parsed.name,
        slug: parsed.slug,
        seoTitle: parsed.seoTitle,
        seoDescription: parsed.seoDescription,
        seoKeywords: parsed.seoKeywords,
        description: parsed.description,
        canonicalUrl: parsed.canonicalUrl,
        ogTitle: parsed.ogTitle,
        ogDescription: parsed.ogDescription,
        imageAlt: parsed.imageAlt,
        hasImage: parsed.hasImage,
        duplicateMetaTitle: parsed.duplicateMetaTitle,
        duplicateMetaDescription: parsed.duplicateMetaDescription,
        targetStatus: parsed.targetStatus,
        treatment: parsed.treatment as ProcedureSeoValidationInput['treatment'],
    };
}
