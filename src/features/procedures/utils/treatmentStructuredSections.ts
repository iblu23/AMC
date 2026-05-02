import type {
    ProcedureStructuredSection,
    TreatmentStructuredSection,
    TreatmentStructuredSectionMediaItem,
} from '@/services/adminApi/types';
import { resolveMediaUrl } from '@/utils/mediaUrl';

export type { TreatmentStructuredSection, TreatmentStructuredSectionMediaItem };
export type TreatmentStructuredSectionType = ProcedureStructuredSection['type'];

export function extractFaqsFromTreatment(
    structuredSections?: ProcedureStructuredSection[],
    runtimeFieldValues?: Record<string, unknown> | null
): Array<{ question: string; answer: string }> {
    const sectionsFromRuntime = Array.isArray(runtimeFieldValues?.structured_sections)
        ? (runtimeFieldValues!.structured_sections as ProcedureStructuredSection[])
        : undefined;
    const mergedSections =
        Array.isArray(structuredSections) && structuredSections.length > 0
            ? structuredSections
            : Array.isArray(sectionsFromRuntime) && sectionsFromRuntime.length > 0
              ? sectionsFromRuntime
              : (structuredSections ?? sectionsFromRuntime ?? []);

    const fromStructured = mergedSections
        .filter((section) => section.type === 'faq' && section.faqModule?.items?.length)
        .flatMap((section) => section.faqModule?.items || [])
        .map((item) => ({
            question: (item.question || '').trim(),
            answer: (item.answer || '').trim(),
        }));

    const deduped = new Map<string, { question: string; answer: string }>();
    for (const faq of fromStructured) {
        if (!faq.question || !faq.answer) continue;
        const key = `${faq.question.toLowerCase()}::${faq.answer.toLowerCase()}`;
        if (!deduped.has(key)) {
            deduped.set(key, faq);
        }
    }

    return Array.from(deduped.values());
}

/**
 * When the SEO modular editor has structured sections, avoid duplicating the same
 * clinical copy in legacy procedure fields that the panel already renders by type.
 */
export function stripLegacyProcedureFieldsOverlappingStructuredSections<
    T extends {
        requirements?: string;
        adverseEvents?: string;
        longDescription?: string;
        preparations?: string;
    },
>(structured: TreatmentStructuredSection[], legacy: T): T {
    if (!structured.length) {
        return legacy;
    }
    const types = new Set(structured.map((s) => s.type));
    const next = { ...legacy };
    if (types.has('indications')) {
        next.requirements = '';
    }
    if (types.has('effects')) {
        next.adverseEvents = '';
    }
    if (
        types.has('about') ||
        types.has('preparation') ||
        types.has('recovery') ||
        types.has('course')
    ) {
        next.longDescription = '';
        next.preparations = '';
    }
    return next;
}

export function mergeProcedureStructuredSectionsFromTreatment(treatment?: {
    structured_sections?: unknown;
    runtime_field_values?: Record<string, unknown> | null;
}): ProcedureStructuredSection[] {
    const top = treatment?.structured_sections;
    const fromRuntime = treatment?.runtime_field_values?.structured_sections;
    const merged =
        Array.isArray(top) && top.length > 0
            ? top
            : Array.isArray(fromRuntime) && fromRuntime.length > 0
              ? fromRuntime
              : (top ?? fromRuntime ?? []);

    if (!Array.isArray(merged)) {
        return [];
    }

    return merged as ProcedureStructuredSection[];
}

function hasRenderableContent(section: TreatmentStructuredSection): boolean {
    if (section.summary.trim().length > 0) return true;
    if (section.body.trim().length > 0) return true;
    if (section.bullets.length > 0) return true;
    if (section.cta.trim().length > 0) return true;
    if (section.media.length > 0) return true;
    if (section.trustStatement && section.trustStatement.trim().length > 0) return true;
    return false;
}

/**
 * Maps API/editor sections to modal display rows: skips FAQ (handled separately) and empty blocks.
 */
export function normalizeStructuredSectionsForModal(
    raw: ProcedureStructuredSection[]
): TreatmentStructuredSection[] {
    const rows: TreatmentStructuredSection[] = [];

    for (let index = 0; index < raw.length; index += 1) {
        const s = raw[index];
        if (!s || s.type === 'faq') {
            continue;
        }

        const summaryField = s.summary;

        const section: TreatmentStructuredSection = {
            id: String(s.id ?? `section-${index}`),
            type: s.type,
            title: (s.title || '').trim() || 'Section',
            summary: typeof summaryField === 'string' ? summaryField.trim() : '',
            body: (s.body || '').trim(),
            bullets: Array.isArray(s.bullets)
                ? s.bullets.map((b) => String(b).trim()).filter((b) => b.length > 0)
                : [],
            cta: (s.cta || '').trim(),
            order: typeof s.order === 'number' ? s.order : index,
            isCollapsed: Boolean(s.isCollapsed),
            emoji: s.emoji ?? undefined,
            trustStatement:
                typeof s.trustStatement === 'string' ? s.trustStatement.trim() : undefined,
            openBulletStyle: s.openBulletStyle ?? undefined,
            seoKeywords: Array.isArray(s.seoKeywords)
                ? s.seoKeywords.map((k) => String(k).trim()).filter((k) => k.length > 0)
                : undefined,
            media: (s.media || [])
                .map((m) => {
                    const rawUrl = typeof m?.url === 'string' ? m.url : '';
                    const resolvedUrl = resolveMediaUrl(rawUrl);
                    const mimeType = typeof m?.mimeType === 'string' ? m.mimeType : undefined;
                    const declaredType =
                        m?.type === 'video' || m?.type === 'image' ? m.type : undefined;
                    const inferredType: 'image' | 'video' =
                        declaredType ??
                        (mimeType?.startsWith('video/')
                            ? 'video'
                            : /\.(mp4|webm|mov|m4v|ogv|m3u8|mpd)(?:$|\?)/i.test(rawUrl)
                              ? 'video'
                              : 'image');
                    return {
                        url: resolvedUrl,
                        alt: typeof m?.alt === 'string' ? m.alt.trim() : '',
                        type: inferredType,
                        mimeType,
                        posterUrl:
                            typeof m?.posterUrl === 'string' && m.posterUrl.trim()
                                ? resolveMediaUrl(m.posterUrl)
                                : undefined,
                        captions: Array.isArray(m?.captions)
                            ? (m.captions as Array<{
                                  src: string;
                                  srclang: string;
                                  label: string;
                                  default?: boolean;
                              }>)
                            : undefined,
                    };
                })
                .filter((m) => m.url.length > 0),
        };

        if (!hasRenderableContent(section)) {
            continue;
        }

        rows.push(section);
    }

    return rows.sort((a, b) => a.order - b.order);
}
