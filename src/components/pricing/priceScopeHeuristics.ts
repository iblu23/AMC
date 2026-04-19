/**
 * Price Scope Heuristics
 * ---------------------------------------------------------------
 * Infers which `ScopeBadge` (if any) best represents a procedure,
 * based purely on data already available on `UnifiedProcedureRow`:
 *
 *   • `doctorPrices.length` — physician breadth
 *   • `duplicateCount`      — collapse weight (how many backend rows
 *                             mapped to this procedure)
 *   • Range spread           — `(max − min) / min` relative to the
 *                             procedure's own pricing
 *   • Curated ranking        — position within a category can be
 *                             used as a small "popularity" bonus
 *
 * The function returns **at most one primary badge** (because
 * showing two conflicting tiers — e.g. "Full scope" + "Minimum
 * scope" — would confuse users). Callers who want multiple badges
 * can stitch their own list by combining this with editorial data.
 *
 * Tuning constants live at the top of the file so product can
 * iterate without hunting through logic.
 */

import type { UnifiedProcedureRow } from '@/lib/pricing/unifiedProcedureGrouping';
import {
    computePopularityScore,
    getStartingPricePln,
    type PriceListRow,
} from './priceListViewModel';
import type { ScopeBadgeVariant } from './ScopeBadge';

/* ── Thresholds ────────────────────────────────────────────────────── */

/** Popularity score above which we tag a procedure "Najczęściej wybierany". */
const POPULARITY_THRESHOLD = 35;

/** Range spread above which the row earns "Pełny zakres". */
const FULL_SCOPE_SPREAD_RATIO = 0.6;

/** Range spread below which we consider the row entry-level. */
const MINIMUM_SCOPE_SPREAD_RATIO = 0.15;

/** Minimum doctor count to consider "Pełny zakres" based on breadth. */
const FULL_SCOPE_DOCTOR_COUNT = 3;

/* ── Types ─────────────────────────────────────────────────────────── */

export interface DeriveScopeBadgeOptions {
    /** Override the popularity threshold. */
    popularityThreshold?: number;
    /** Override the full-scope spread ratio. */
    fullScopeSpreadRatio?: number;
    /** Override the minimum-scope spread ratio. */
    minimumScopeSpreadRatio?: number;
    /** Supply a curated ranking for the popularity bonus (see viewModel). */
    rankingBonus?: number;
}

export interface DeriveScopeBadgeResult {
    variant: ScopeBadgeVariant | null;
    /** Signals driving the decision — useful for analytics / QA tooling. */
    signals: {
        popularityScore: number;
        spreadRatio: number;
        doctorCount: number;
    };
}

/* ── Helpers ──────────────────────────────────────────────────────── */

function computeSpreadRatio(row: UnifiedProcedureRow): number {
    const min =
        row.priceRangeMin ??
        row.doctorPrices.reduce<number | null>(
            (acc, dp) => (acc == null ? dp.priceRangeMinPln : Math.min(acc, dp.priceRangeMinPln)),
            null
        );
    const max =
        row.priceRangeMax ??
        row.doctorPrices.reduce<number | null>(
            (acc, dp) => (acc == null ? dp.priceRangeMaxPln : Math.max(acc, dp.priceRangeMaxPln)),
            null
        );

    if (min == null || max == null || min <= 0) return 0;
    if (max <= min) return 0;
    return (max - min) / min;
}

/* ── Public API ───────────────────────────────────────────────────── */

/**
 * Derives at most one primary scope badge. Returns `null` when the
 * signals are too weak to justify tagging the row.
 */
export function deriveScopeBadge(
    row: UnifiedProcedureRow,
    options: DeriveScopeBadgeOptions = {}
): DeriveScopeBadgeResult {
    const popularityThreshold = options.popularityThreshold ?? POPULARITY_THRESHOLD;
    const fullScopeSpreadRatio = options.fullScopeSpreadRatio ?? FULL_SCOPE_SPREAD_RATIO;
    const minimumScopeSpreadRatio =
        options.minimumScopeSpreadRatio ?? MINIMUM_SCOPE_SPREAD_RATIO;

    const popularityScore = computePopularityScore(row, options.rankingBonus ?? 0);
    const spreadRatio = computeSpreadRatio(row);
    const doctorCount = row.doctorPrices.length;
    const signals = { popularityScore, spreadRatio, doctorCount };

    // Priority 1 — popular: highest conversion signal wins.
    if (popularityScore >= popularityThreshold) {
        return { variant: 'popular', signals };
    }

    // Priority 2 — full scope: either wide price spread *or* offered
    // across many physicians (breadth implies comprehensive option).
    if (spreadRatio >= fullScopeSpreadRatio || doctorCount >= FULL_SCOPE_DOCTOR_COUNT) {
        return { variant: 'full-scope', signals };
    }

    // Priority 3 — minimum scope: very tight/zero price spread +
    // starting price below median of the surrounding rows. We don't
    // have access to the median here, so we rely solely on the
    // spread ratio being very small — this badge should be treated
    // as advisory and overridden by editorial data when precise.
    if (spreadRatio > 0 && spreadRatio <= minimumScopeSpreadRatio) {
        return { variant: 'minimum-scope', signals };
    }

    return { variant: null, signals };
}

/**
 * Category-aware variant of `deriveScopeBadge`: when called for the
 * flat List View, each row already knows its `categoryIndex` /
 * `procedureIndex`. We bias the ranking bonus by position so the
 * first few curated rows in a category get a popularity nudge.
 */
export function deriveScopeBadgeForRow(
    row: PriceListRow,
    options: DeriveScopeBadgeOptions = {}
): DeriveScopeBadgeResult {
    const rankingBonus =
        options.rankingBonus ?? Math.max(0, 25 - row.procedureIndex * 3);
    return deriveScopeBadge(row, { ...options, rankingBonus });
}

/**
 * Convenience: scans a flat list of rows and returns a stable map
 * of `rowId → variant`. Useful when Card view and List view need
 * to display the *same* badge for a given procedure regardless of
 * which surface surfaced it.
 */
export function buildScopeBadgeMap(
    rows: readonly PriceListRow[],
    options: DeriveScopeBadgeOptions = {}
): Map<number, ScopeBadgeVariant> {
    const map = new Map<number, ScopeBadgeVariant>();
    for (const row of rows) {
        const { variant } = deriveScopeBadgeForRow(row, options);
        if (variant) map.set(row.id, variant);
    }
    return map;
}

/**
 * Resolver that combines **explicit overrides** (editorial data,
 * e.g. a column on `procedures.scope_badge`) with the automatic
 * heuristic. Overrides always win; `null` suppresses the badge
 * entirely.
 */
export function resolveScopeBadge(
    row: UnifiedProcedureRow,
    explicitOverride?: ScopeBadgeVariant | null,
    options: DeriveScopeBadgeOptions = {}
): ScopeBadgeVariant | null {
    if (explicitOverride !== undefined) return explicitOverride;
    return deriveScopeBadge(row, options).variant;
}

export {
    POPULARITY_THRESHOLD,
    FULL_SCOPE_SPREAD_RATIO,
    MINIMUM_SCOPE_SPREAD_RATIO,
    FULL_SCOPE_DOCTOR_COUNT,
    getStartingPricePln,
};
