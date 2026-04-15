import {
    createDefaultProcedureFaqModule,
    normalizeProcedureFaqItems,
    type ProcedureFaqItem,
    type ProcedureFaqModuleData,
} from '@/features/procedures/faqModule';
import type { ProcedureAiGenerationResponse } from '@/services/adminApi/types';
import type { ProcedureAiStructuredDataInput } from '@/services/adminApi/types';
import type { ProcedureAiPhase3Result } from '@/services/adminApi/types';
import { generateSeoSlug } from '@/lib/procedureSeo';
import type { PipelineStepId, PipelineStepResult } from './types';

/** Mirrors `ProcedureStructuredSection` shape needed for orchestration (avoids importing admin UI). */
export interface OrchestrationStructuredSection {
    id: string;
    key: string;
    type: string;
    title: string;
    summary?: string;
    body: string;
    bullets: string[];
    cta: string;
    faqModule?: ProcedureFaqModuleData | null;
}

export interface GenerateProcedureAiContentFn {
    (payload: {
        mode:
            | 'phase3-fields'
            | 'phase4-outline'
            | 'phase4-section'
            | 'phase4-all'
            | 'phase5-faqs'
            | 'phase6-structured-data'
            | 'phase7-internal-linking'
            | 'phase8-eeat-module';
        locale: 'pl' | 'en' | 'de';
        pageTopic: string;
        prompts: Record<string, string>;
        metadata?: {
            h1?: string;
            slug?: string;
            metaTitle?: string;
            metaDescription?: string;
        };
        sections?: Array<{
            id: string;
            key: string;
            type: string;
            title: string;
            summary?: string | null;
            targetKeywords?: string[];
        }>;
        faqInput?: {
            topic: string;
            locale?: string | null;
            tone: string;
            seedKeywords: string[];
            existingQuestions: string[];
            targetPagePath: string;
            constraints?: string;
        };
        structuredDataInput?: ProcedureAiStructuredDataInput;
    }): Promise<{ success: boolean; data?: ProcedureAiGenerationResponse; error?: string }>;
}

function buildFaqSectionBody(items: ProcedureFaqItem[]): string {
    return items
        .map((item) => `### ${item.question}\n\n${item.answer}`)
        .join('\n\n')
        .trim();
}

function buildSectionsPayload(sections: OrchestrationStructuredSection[]) {
    return sections.map((section) => ({
        id: section.id,
        key: section.key,
        type: section.type,
        title: section.title,
        summary: section.summary || '',
        targetKeywords: section.bullets ?? [],
    }));
}

function buildStructuredDataInput(args: {
    locale: 'pl' | 'en' | 'de';
    slug: string;
    pageTopic: string;
    metaTitle: string;
    metaDescription: string;
    sections: OrchestrationStructuredSection[];
}): ProcedureAiStructuredDataInput {
    const faqs: Array<{ question: string; answer: string }> = [];
    for (const s of args.sections) {
        if (s.type === 'faq' && s.faqModule?.items?.length) {
            for (const it of s.faqModule.items) {
                faqs.push({ question: it.question, answer: it.answer });
                if (faqs.length >= 20) break;
            }
        }
    }

    const pagePath = `/${args.locale}/zabiegi/${args.slug}`;

    return {
        pageType: 'procedure',
        pageUrl: pagePath,
        pageTitle: args.metaTitle || args.pageTopic,
        pageDescription: args.metaDescription,
        breadcrumbs: ['Home', 'Procedures', args.pageTopic],
        procedures: [args.pageTopic],
        physicians: [],
        faqs,
        existingSchema: null,
    };
}

export interface OrchestrationPipelineResult {
    ok: boolean;
    failedStep?: PipelineStepId;
    errorMessage?: string;
    steps: PipelineStepResult[];
    /** Phase 3 output text for preview panel */
    phase3Text?: string;
    outlinePreview?: Array<{ id: string; title: string; summary: string }>;
    phase4FullDocument?: string;
    /** SEO metadata after Phase 3+ (for deterministic fingerprinting). */
    finalMetadata?: { h1: string; slug: string; metaTitle: string; metaDescription: string };
}

export interface RunOrchestrationPipelineArgs {
    abortSignal: AbortSignal;
    generate: GenerateProcedureAiContentFn;
    locale: 'pl' | 'en' | 'de';
    pageTopic: string;
    prompts: Record<string, string>;
    /** Initial sections before run — may be mutated in callbacks for FAQ bodies */
    structuredSections: OrchestrationStructuredSection[];
    /** Initial metadata (slug can be empty). */
    metadata: { h1: string; slug: string; metaTitle: string; metaDescription: string };
    includePhase6: boolean;
    onPhase3: (result: ProcedureAiPhase3Result) => void;
    onPhase4All: (args: {
        sections: NonNullable<ProcedureAiGenerationResponse['sections']>;
        fullDocument?: string;
        outline: ProcedureAiGenerationResponse['outline'];
    }) => void;
    /** Called after each FAQ section — ctx uses server-updated slug/topic. */
    onFaqSection: (
        sectionId: string,
        faqs: ProcedureFaqItem[],
        ctx: { pageTopic: string; slug: string; locale: 'pl' | 'en' | 'de' }
    ) => void;
    onPhase6?: (graphJson: string) => void;
}

function assertNotAborted(signal: AbortSignal) {
    if (signal.aborted) {
        const err = new Error('Aborted');
        err.name = 'AbortError';
        throw err;
    }
}

/**
 * Sequential orchestration: Phase 3 → Phase 4 all sections → Phase 5 per FAQ section → optional Phase 6.
 * Partial failure: stops at first error; caller can restore snapshot.
 */
export async function runOrchestrationPipeline(
    args: RunOrchestrationPipelineArgs
): Promise<OrchestrationPipelineResult> {
    const steps: PipelineStepResult[] = [];
    let phase3Text: string | undefined;
    let outlinePreview: Array<{ id: string; title: string; summary: string }> | undefined;
    let phase4FullDocument: string | undefined;

    let meta = { ...args.metadata };
    let workingSections = args.structuredSections;

    const runStep = async (id: PipelineStepId, fn: () => Promise<void>): Promise<boolean> => {
        assertNotAborted(args.abortSignal);
        const t0 = performance.now();
        try {
            await fn();
            steps.push({ id, ok: true, durationMs: Math.round(performance.now() - t0) });
            return true;
        } catch (e) {
            const message = e instanceof Error ? e.message : String(e);
            steps.push({
                id,
                ok: false,
                durationMs: Math.round(performance.now() - t0),
                errorMessage: message,
            });
            return false;
        }
    };

    const ok1 = await runStep('phase3-fields', async () => {
        const response = await args.generate({
            mode: 'phase3-fields',
            locale: args.locale,
            pageTopic: args.pageTopic,
            prompts: args.prompts,
            metadata: {
                h1: meta.h1,
                slug: meta.slug || generateSeoSlug(args.pageTopic),
                metaTitle: meta.metaTitle,
                metaDescription: meta.metaDescription,
            },
            sections: buildSectionsPayload(workingSections),
        });

        if (!response.success || !response.data?.phase3) {
            throw new Error(response.error || 'Phase 3 did not return fields.');
        }

        const phase3 = response.data.phase3;
        meta = {
            h1: phase3.fields.h1,
            slug: phase3.fields.slug,
            metaTitle: phase3.fields.metaTitle,
            metaDescription: phase3.fields.metaDescription,
        };
        phase3Text = phase3.text;
        args.onPhase3(phase3);
    });

    if (!ok1) {
        return {
            ok: false,
            failedStep: 'phase3-fields',
            errorMessage: steps.find((s) => !s.ok)?.errorMessage,
            steps,
            phase3Text,
            finalMetadata: meta,
        };
    }

    const ok2 = await runStep('phase4-all', async () => {
        const response = await args.generate({
            mode: 'phase4-all',
            locale: args.locale,
            pageTopic: args.pageTopic,
            prompts: args.prompts,
            metadata: {
                h1: meta.h1,
                slug: meta.slug,
                metaTitle: meta.metaTitle,
                metaDescription: meta.metaDescription,
            },
            sections: buildSectionsPayload(workingSections),
        });

        if (!response.success || !response.data?.sections?.length) {
            throw new Error(response.error || 'Phase 4 did not return sections.');
        }

        const outline = response.data.outline;
        if (outline?.sections) {
            outlinePreview = outline.sections.map((s) => ({
                id: s.id,
                title: s.title,
                summary: s.summary || '',
            }));
        }

        phase4FullDocument = response.data.fullDocument;
        args.onPhase4All({
            sections: response.data.sections,
            fullDocument: response.data.fullDocument,
            outline: response.data.outline,
        });

        workingSections = workingSections.map((section) => {
            const generated = response.data!.sections!.find((item) => item.id === section.id);
            return generated
                ? {
                      ...section,
                      body: generated.content,
                      summary: generated.summary || section.summary || '',
                      cta:
                          generated.ctaPlacements?.length > 0
                              ? generated.ctaPlacements.join(' | ')
                              : section.cta,
                  }
                : section;
        });
    });

    if (!ok2) {
        return {
            ok: false,
            failedStep: 'phase4-all',
            errorMessage: steps.find((s) => !s.ok)?.errorMessage,
            steps,
            phase3Text,
            outlinePreview,
            finalMetadata: meta,
        };
    }

    const faqSectionIds = workingSections.filter((s) => s.type === 'faq').map((s) => s.id);

    for (const sectionId of faqSectionIds) {
        assertNotAborted(args.abortSignal);
        const t0 = performance.now();
        const section = workingSections.find((s) => s.id === sectionId);
        if (!section) continue;

        try {
            const fallbackModule = createDefaultProcedureFaqModule({
                topic: args.pageTopic.trim() || section.title,
                locale: args.locale,
                targetPagePath: `/${args.locale}/zabiegi/${meta.slug || generateSeoSlug(args.pageTopic)}`,
            });
            const faqModule = {
                ...fallbackModule,
                ...section.faqModule,
                generatorInput: {
                    ...fallbackModule.generatorInput,
                    ...section.faqModule?.generatorInput,
                },
            };

            const response = await args.generate({
                mode: 'phase5-faqs',
                locale: args.locale,
                pageTopic: args.pageTopic,
                prompts: { prompt10008: faqModule.prompt10008 || '' },
                faqInput: faqModule.generatorInput,
            });

            if (!response.success) {
                throw new Error(response.error || 'Phase 5 FAQ request failed.');
            }

            const generatedFaqs = normalizeProcedureFaqItems(
                response.data?.faqs ?? [],
                faqModule.generatorInput
            );

            if (generatedFaqs.length < 3) {
                throw new Error('FAQ generation returned fewer than three items.');
            }

            workingSections = workingSections.map((item) =>
                item.id === sectionId
                    ? {
                          ...item,
                          summary: `${generatedFaqs.length} FAQ items generated`,
                          body: buildFaqSectionBody(generatedFaqs),
                          bullets: generatedFaqs.flatMap((faq) => faq.keywords).slice(0, 12),
                          faqModule: {
                              ...faqModule,
                              items: generatedFaqs,
                          },
                      }
                    : item
            );

            args.onFaqSection(sectionId, generatedFaqs, {
                pageTopic: args.pageTopic,
                slug: meta.slug,
                locale: args.locale,
            });
            steps.push({
                id: 'phase5-faq-section',
                ok: true,
                durationMs: Math.round(performance.now() - t0),
                detail: `section=${sectionId}`,
            });
        } catch (e) {
            const message = e instanceof Error ? e.message : String(e);
            steps.push({
                id: 'phase5-faq-section',
                ok: false,
                durationMs: Math.round(performance.now() - t0),
                errorMessage: message,
                detail: `section=${sectionId}`,
            });
            return {
                ok: false,
                failedStep: 'phase5-faq-section',
                errorMessage: message,
                steps,
                phase3Text,
                outlinePreview,
                phase4FullDocument,
                finalMetadata: meta,
            };
        }
    }

    if (args.includePhase6 && args.onPhase6) {
        const emitPhase6 = args.onPhase6;
        const ok6 = await runStep('phase6-structured-data', async () => {
            const structuredDataInput = buildStructuredDataInput({
                locale: args.locale,
                slug: meta.slug,
                pageTopic: args.pageTopic,
                metaTitle: meta.metaTitle,
                metaDescription: meta.metaDescription,
                sections: workingSections,
            });

            const response = await args.generate({
                mode: 'phase6-structured-data',
                locale: args.locale,
                pageTopic: args.pageTopic,
                prompts: args.prompts,
                structuredDataInput,
            });

            if (!response.success || !response.data?.structuredDataReport) {
                throw new Error(response.error || 'Phase 6 did not return structured data.');
            }

            emitPhase6(JSON.stringify(response.data.structuredDataReport.graph, null, 2));
        });

        if (!ok6) {
            return {
                ok: false,
                failedStep: 'phase6-structured-data',
                errorMessage: steps.find((s) => !s.ok)?.errorMessage,
                steps,
                phase3Text,
                outlinePreview,
                phase4FullDocument,
                finalMetadata: meta,
            };
        }
    }

    return {
        ok: true,
        steps,
        phase3Text,
        outlinePreview,
        phase4FullDocument,
        finalMetadata: meta,
    };
}
