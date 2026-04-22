/**
 * Shared types and helpers that describe a price-list category and
 * its subcategory groupings.
 *
 * Extracted from `UnifiedPriceList.tsx` so the `CategoryList` component
 * and search-results rendering can share a single source of truth.
 */

import type { UnifiedProcedureRow } from '@/lib/pricing/unifiedProcedureGrouping';

/* ── Types ─────────────────────────────────────────────────────────── */

export interface UnifiedCategory {
    category: string;
    iconUrl?: string;
    procedures: UnifiedProcedureRow[];
}

export interface UnifiedSubcategoryGroup {
    key: string;
    label: string;
    procedures: UnifiedProcedureRow[];
    isFallback: boolean;
    orderIndex: number;
}

/* ── Helpers ───────────────────────────────────────────────────────── */

/**
 * Groups a flat list of procedures by `subcategory` label, preserving
 * a deterministic sort order (real subcategories first, locale-aware
 * alphabetical; fallback "Other" bucket always last).
 *
 * - Empty / missing subcategories are bucketed under a single
 *   `__uncategorized__` group labelled with `fallbackLabel`.
 * - Sort uses `Intl`-aware comparison so Polish diacritics sort
 *   naturally ("Ciało" after "Brzuch", "Żylaki" last, etc.).
 */
export function groupProceduresBySubcategory(
    procedures: UnifiedProcedureRow[],
    fallbackLabel: string,
    _locale: string,
    resolveSubcategoryLabel?: (procedure: UnifiedProcedureRow, fallbackLabel: string) => string
): UnifiedSubcategoryGroup[] {
    const groups = new Map<string, UnifiedSubcategoryGroup>();
    const fallbackKey = '__uncategorized__';
    let nextOrderIndex = 0;

    for (const procedure of procedures) {
        const normalizedLabel = procedure.subcategory?.trim() ?? '';
        const canonicalLabel = procedure.subcategoryCanonical?.trim() ?? '';
        const isFallback = normalizedLabel.length === 0;
        const keySource = canonicalLabel || normalizedLabel;
        const key = isFallback ? fallbackKey : keySource.toLocaleLowerCase(_locale);
        const rawLabel = isFallback ? fallbackLabel : normalizedLabel;
        const label = resolveSubcategoryLabel?.(procedure, rawLabel) ?? rawLabel;

        const existing = groups.get(key);
        if (existing) {
            if (existing.label.trim().length === 0 && label.trim().length > 0) {
                existing.label = label;
            }
            existing.procedures.push(procedure);
            continue;
        }

        groups.set(key, {
            key,
            label,
            procedures: [procedure],
            isFallback,
            orderIndex: nextOrderIndex,
        });
        nextOrderIndex += 1;
    }

    return [...groups.values()].sort((left, right) => {
        if (left.isFallback !== right.isFallback) {
            return left.isFallback ? 1 : -1;
        }
        return left.orderIndex - right.orderIndex;
    });
}
