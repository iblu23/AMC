/**
 * Decision Helper Configuration
 * ---------------------------------------------------------------
 * Maps *patient-expressed problems* (plain-language symptoms /
 * concerns) to the clinical procedures that address them.
 *
 * The DecisionHelper UI is intentionally shallow — a single click
 * should send the user directly from "I have this concern" to a
 * filtered procedure list. That narrow contract means the config
 * needs three things per problem:
 *
 *   1. `searchQuery` — the canonical string piped into the price
 *      list's existing search pipeline. Chosen to be the shortest
 *      medically-correct keyword that pre-filters the catalog to
 *      the relevant procedures.
 *   2. `keywords`    — additional hints used by the row-highlighter
 *      in the List view (see `priceScopeHeuristics` integration
 *      point) and by downstream analytics / QA tooling.
 *   3. `procedureSlugs` / `procedureIds` — deterministic anchors
 *      that survive DB-label drift, so if marketing renames
 *      "Korekta nosa" to "Rinoplastyka" the mapping still holds.
 *
 * Keep this file flat + declarative; **no runtime logic here**.
 * All resolvers live at the bottom of the module and operate on
 * the exported constant.
 */

import { Activity, Wind, MoveDiagonal, type LucideIcon } from 'lucide-react';
import {
    NOSE_DECISION_PROBLEM_SEARCH_ENTRIES,
    isProcedureMatchForDecisionProblem,
} from './decisionHelperSearch';

/* ── Types ─────────────────────────────────────────────────────────── */

export interface DecisionProblem {
    /** Stable identifier — used in URLs, analytics, chip keys. */
    id: string;
    /** Localised primary label ("Krzywa przegroda"). */
    label: string;
    /** Optional secondary hint shown under the label on the card. */
    hint?: string;
    /** Icon rendered inside the card. */
    icon: LucideIcon;
    /** Canonical search string piped into the existing filter pipeline. */
    searchQuery: string;
    /** Additional match keywords (case-insensitive, accent-insensitive). */
    keywords: readonly string[];
    /** Known procedure slugs for deterministic mapping. */
    procedureSlugs?: readonly string[];
    /** Known procedure ids for deterministic mapping (rare). */
    procedureIds?: readonly number[];
    /** Optional category scope (e.g. "Laryngologia") — purely advisory. */
    categoryHints?: readonly string[];
}

export type DecisionProblemGroupId = 'nose' | 'face' | 'breasts' | 'body';

export interface DecisionProblemGroup {
    id: DecisionProblemGroupId;
    /** Localised heading, defaults to "Nie wiesz co wybrać?". */
    headingKey: string;
    headingDefault: string;
    subheadingKey?: string;
    subheadingDefault?: string;
    problems: readonly DecisionProblem[];
}

/* ── Nose problem set (the brief) ─────────────────────────────────── */

const NOSE_DECISION_PROBLEM_ICONS: Record<
    (typeof NOSE_DECISION_PROBLEM_SEARCH_ENTRIES)[number]['id'],
    LucideIcon
> = {
    'deviated-septum': MoveDiagonal,
    'oversized-nose': Activity,
    'breathing-issues': Wind,
};

export const NOSE_DECISION_PROBLEMS: readonly DecisionProblem[] =
    NOSE_DECISION_PROBLEM_SEARCH_ENTRIES.map((problem) => ({
        ...problem,
        icon: NOSE_DECISION_PROBLEM_ICONS[problem.id],
    }));

/* ── Group registry ───────────────────────────────────────────────── */

export const DECISION_PROBLEM_GROUPS: readonly DecisionProblemGroup[] = [
    {
        id: 'nose',
        headingKey: 'pricing.decisionHelper.nose.heading',
        headingDefault: 'Nie wiesz co wybrać?',
        subheadingKey: 'pricing.decisionHelper.nose.subheading',
        subheadingDefault:
            'Zacznij od tego, co Ci doskwiera — dopasujemy odpowiedni zabieg.',
        problems: NOSE_DECISION_PROBLEMS,
    },
] as const;

/* ── Resolvers ────────────────────────────────────────────────────── */

/**
 * Returns the `DecisionProblem` matching `id` across every group,
 * or `null` when unknown.
 */
export function resolveDecisionProblem(
    id: string | null | undefined,
    groups: readonly DecisionProblemGroup[] = DECISION_PROBLEM_GROUPS
): DecisionProblem | null {
    if (!id) return null;
    for (const group of groups) {
        const match = group.problems.find((problem) => problem.id === id);
        if (match) return match;
    }
    return null;
}

/**
 * Returns `true` when the supplied `name` (procedure name) or
 * `slug` matches any of the problem's keywords / slugs / ids.
 * Useful for the list-view highlight pass.
 */
export function isProcedureMatchForProblem(
    problem: DecisionProblem,
    candidate: { id: number; name: string; slug: string | null }
): boolean {
    return isProcedureMatchForDecisionProblem(problem, candidate);
}

/**
 * Flat list of every registered problem (convenience for analytics
 * dashboards / test fixtures).
 */
export function getAllDecisionProblems(
    groups: readonly DecisionProblemGroup[] = DECISION_PROBLEM_GROUPS
): readonly DecisionProblem[] {
    return groups.flatMap((group) => group.problems);
}
