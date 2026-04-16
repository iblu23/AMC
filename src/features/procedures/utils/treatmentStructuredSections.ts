import type { ProcedureStructuredSection } from '@/services/adminApi/types';
import { resolveMediaUrl } from '@/utils/mediaUrl';

export type TreatmentStructuredSectionType = ProcedureStructuredSection['type'];

export interface TreatmentStructuredSection {
    id: string;
    type: TreatmentStructuredSectionType;
    title: string;
    summary: string;
    body: string;
    bullets: string[];
    cta: string;
    order: number;
    isCollapsed: boolean;
    media: Array<{ url: string; alt: string }>;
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
              : top ?? fromRuntime ?? [];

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
            media: (s.media || [])
                .map((m) => ({
                    url: resolveMediaUrl(typeof m?.url === 'string' ? m.url : ''),
                    alt: typeof m?.alt === 'string' ? m.alt.trim() : '',
                }))
                .filter((m) => m.url.length > 0),
        };

        if (!hasRenderableContent(section)) {
            continue;
        }

        rows.push(section);
    }

    return rows.sort((a, b) => a.order - b.order);
}
