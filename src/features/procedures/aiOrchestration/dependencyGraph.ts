import type { ProcedureOrchestrationFieldId } from './types';

/**
 * Explicit dependency edges: source → targets that may need refresh when source changes.
 * Used for selective invalidation hints (not automatic server regeneration).
 */
const EDGES: ReadonlyArray<readonly [ProcedureOrchestrationFieldId, ProcedureOrchestrationFieldId]> =
    [
        ['procedure_name', 'h1'],
        ['procedure_name', 'slug'],
        ['procedure_name', 'seo_title'],
        ['procedure_name', 'seo_description'],
        ['procedure_name', 'seo_keywords'],
        ['procedure_name', 'structured_sections'],
        ['procedure_name', 'faq_modules'],
        ['h1', 'seo_title'],
        ['h1', 'structured_sections'],
        ['slug', 'seo_keywords'],
        ['structured_sections', 'treatment_body_mirror'],
        ['structured_sections', 'faq_modules'],
        ['structured_sections', 'schema_markup'],
        ['faq_modules', 'schema_markup'],
    ];

const memoDependents = new Map<ProcedureOrchestrationFieldId, ProcedureOrchestrationFieldId[]>();

export function getDependentsOf(field: ProcedureOrchestrationFieldId): ProcedureOrchestrationFieldId[] {
    const cached = memoDependents.get(field);
    if (cached) return cached;

    const set = new Set<ProcedureOrchestrationFieldId>();
    for (const [src, tgt] of EDGES) {
        if (src === field) set.add(tgt);
    }
    const list = [...set];
    memoDependents.set(field, list);
    return list;
}

/** All fields reachable from `field` (excluding `field`), BFS order. */
export function getTransitiveDependents(
    field: ProcedureOrchestrationFieldId
): ProcedureOrchestrationFieldId[] {
    const out: ProcedureOrchestrationFieldId[] = [];
    const seen = new Set<ProcedureOrchestrationFieldId>([field]);
    const queue: ProcedureOrchestrationFieldId[] = [...getDependentsOf(field)];

    while (queue.length > 0) {
        const next = queue.shift()!;
        if (seen.has(next)) continue;
        seen.add(next);
        out.push(next);
        for (const d of getDependentsOf(next)) {
            if (!seen.has(d)) queue.push(d);
        }
    }

    return out;
}

export function describeDependencyGraph(): string {
    return EDGES.map(([a, b]) => `${a} → ${b}`).join('\n');
}
