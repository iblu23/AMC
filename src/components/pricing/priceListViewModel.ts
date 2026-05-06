/**
 * Price List — Shared View Model
 * ---------------------------------------------------------------
 * Unified data contract consumed by **both** the Card View
 * (`CategoryList` + `ProcedureRow`) and the high-density List View
 * (`ListView`).
 *
 * Keeping both views on one model guarantees:
 *   • Type-safe props flow between views with no translation layer.
 *   • Card and list both consume per-category `sortPriceListRows` output;
 *     the flat list is a `flattenCategoriesToRows` of that (category order
 *     preserved, no second global sort).
 *   • A single source of truth for the "popularity" heuristic — easy
 *     to replace with real analytics later (view_count, bookings…).
 *
 * The canonical row type is `UnifiedProcedureRow` from
 * `@/lib/pricing/unifiedProcedureGrouping`. This module layers:
 *   • `PriceListRow` — a superset that tags a row with its owning
 *     category for flat views.
 *   • `PriceListSortMode` — the sort axes exposed to users.
 *   • `sortPriceListRows` — pure, deterministic comparator pipeline.
 *   • `computePopularityScore` — the swappable heuristic.
 *   • `flattenCategoriesToRows` — collapses `UnifiedCategory[]` →
 *     `PriceListRow[]`, preserving category provenance.
 */

import type { UnifiedProcedureRow } from '@/lib/pricing/unifiedProcedureGrouping';
import type { UnifiedCategory } from './categoryGrouping';

/* ── Types ─────────────────────────────────────────────────────────── */

/**
 * A procedure row tagged with its owning category + an index that
 * preserves its original (category-curated) position so callers can
 * resolve ties deterministically.
 */
export interface PriceListRow extends UnifiedProcedureRow {
    readonly category: string;
    readonly categoryIndex: number;
    readonly procedureIndex: number;
}

export type PriceListSortMode = 'price-asc' | 'price-desc' | 'popularity';

// Card view removed - list view only
export type PriceListView = 'list';

export const DEFAULT_PRICE_LIST_VIEW: PriceListView = 'list';
export const DEFAULT_PRICE_LIST_SORT: PriceListSortMode = 'popularity';

export const PRICE_LIST_SORT_MODES: readonly PriceListSortMode[] = [
    'popularity',
    'price-asc',
    'price-desc',
] as const;

export const PRICE_LIST_VIEWS: readonly PriceListView[] = ['list'] as const;

/* ── Popularity heuristic ─────────────────────────────────────────── */

/**
 * Popularity is derived from **available metadata** until dedicated
 * analytics (view counts, booking counts) are plumbed through:
 *
 *   score = 10 × doctorPrices.length         // offering breadth
 *         + duplicateCount                    // collapse-weight
 *         + Math.min(rawRanking, 25)          // curated order bonus
 *
 * The function is pure and stable — safe to memoise and test.
 */
export function computePopularityScore(row: UnifiedProcedureRow, rawRanking = 0): number {
    const doctorWeight = row.doctorPrices.length * 10;
    const duplicateWeight = row.duplicateCount;
    const rankingBonus = Math.max(0, Math.min(rawRanking, 25));
    return doctorWeight + duplicateWeight + rankingBonus;
}

/* ── Price resolver ────────────────────────────────────────────────── */

/**
 * Resolves the "starting price" (PLN, normalised) used for sorting.
 * Prefers the pre-computed `displayPricePln` (lowest physician price),
 * falls back to the exact price, then the range minimum, then 0.
 */
export function getStartingPricePln(row: UnifiedProcedureRow): number {
    if (row.displayPricePln > 0) return row.displayPricePln;
    if (typeof row.exactPrice === 'number' && row.exactPrice > 0) return row.exactPrice;
    if (typeof row.priceRangeMin === 'number' && row.priceRangeMin > 0) return row.priceRangeMin;
    return 0;
}

/* ── Sorting engine ────────────────────────────────────────────────── */

interface SortOptions {
    /** Tie-breaker index, defaults to `procedureIndex` when present. */
    tieBreakIndex?: (row: UnifiedProcedureRow) => number;
    /** Locale used for name tie-breakers. Defaults to `pl-PL`. */
    locale?: string;
}

/**
 * Pure comparator-based sort. Rows with unknown / zero prices are
 * pushed to the end in price-sort modes so they don't pollute the
 * top of the list.
 */
export function sortPriceListRows<T extends UnifiedProcedureRow>(
    rows: readonly T[],
    mode: PriceListSortMode,
    options: SortOptions = {}
): T[] {
    const locale = options.locale ?? 'pl-PL';
    const tieIndex = options.tieBreakIndex;
    const out = [...rows];

    const priceOf = (row: T) => getStartingPricePln(row);
    const byName = (a: T, b: T) => a.name.localeCompare(b.name, locale, { sensitivity: 'base' });
    const byTie = (a: T, b: T) => (tieIndex ? tieIndex(a) - tieIndex(b) : 0);

    switch (mode) {
        case 'price-asc':
            out.sort((a, b) => {
                const pa = priceOf(a);
                const pb = priceOf(b);
                // Push unknown / zero prices to the end.
                if (pa === 0 && pb !== 0) return 1;
                if (pb === 0 && pa !== 0) return -1;
                if (pa !== pb) return pa - pb;
                const t = byTie(a, b);
                return t !== 0 ? t : byName(a, b);
            });
            break;

        case 'price-desc':
            out.sort((a, b) => {
                const pa = priceOf(a);
                const pb = priceOf(b);
                if (pa === 0 && pb !== 0) return 1;
                if (pb === 0 && pa !== 0) return -1;
                if (pa !== pb) return pb - pa;
                const t = byTie(a, b);
                return t !== 0 ? t : byName(a, b);
            });
            break;

        case 'popularity':
        default: {
            // We pass the tie-break index as the curated ranking bonus
            // so categories that came from the backend already sorted
            // by curation receive a small head-start over alphabetical
            // noise.
            out.sort((a, b) => {
                const scoreA = computePopularityScore(a, tieIndex ? tieIndex(a) : 0);
                const scoreB = computePopularityScore(b, tieIndex ? tieIndex(b) : 0);
                if (scoreA !== scoreB) return scoreB - scoreA;
                return byName(a, b);
            });
            break;
        }
    }

    return out;
}

/* ── Flattening helpers ────────────────────────────────────────────── */

/**
 * Collapses `UnifiedCategory[]` → flat `PriceListRow[]` while preserving
 * each row's original position (used for stable tie-breaks + popularity
 * ranking bonus).
 */
export function flattenCategoriesToRows(categories: readonly UnifiedCategory[]): PriceListRow[] {
    const out: PriceListRow[] = [];
    categories.forEach((category, categoryIndex) => {
        category.procedures.forEach((procedure, procedureIndex) => {
            out.push({
                ...procedure,
                category: category.category,
                categoryIndex,
                procedureIndex,
            });
        });
    });
    return out;
}

/* ── Guards ───────────────────────────────────────────────────────── */

export function isPriceListSortMode(value: unknown): value is PriceListSortMode {
    return (
        typeof value === 'string' && (PRICE_LIST_SORT_MODES as readonly string[]).includes(value)
    );
}

export function isPriceListView(value: unknown): value is PriceListView {
    return typeof value === 'string' && (PRICE_LIST_VIEWS as readonly string[]).includes(value);
}

/* ── Sort mode i18n metadata ───────────────────────────────────────── */

export interface SortModeMetadata {
    mode: PriceListSortMode;
    labelKey: string;
    defaultLabel: string;
    shortLabelKey?: string;
    defaultShortLabel?: string;
}

export const SORT_MODE_METADATA: readonly SortModeMetadata[] = [
    {
        mode: 'popularity',
        labelKey: 'pricing.sortPopularity',
        defaultLabel: 'Popularność',
        shortLabelKey: 'pricing.sortPopularityShort',
        defaultShortLabel: 'Popularność',
    },
    {
        mode: 'price-asc',
        labelKey: 'pricing.sortPriceAsc',
        defaultLabel: 'Cena: od najniższej',
        shortLabelKey: 'pricing.sortPriceAscShort',
        defaultShortLabel: 'Cena ↑',
    },
    {
        mode: 'price-desc',
        labelKey: 'pricing.sortPriceDesc',
        defaultLabel: 'Cena: od najwyższej',
        shortLabelKey: 'pricing.sortPriceDescShort',
        defaultShortLabel: 'Cena ↓',
    },
] as const;

/* ── Re-exports ───────────────────────────────────────────────────── */

export type { UnifiedProcedureRow } from '@/lib/pricing/unifiedProcedureGrouping';
