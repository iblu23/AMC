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

export const NOSE_DECISION_PROBLEMS: readonly DecisionProblem[] = [
    {
        id: 'deviated-septum',
        label: 'Krzywa przegroda',
        hint: 'Trudności z oddychaniem, chrapanie',
        icon: MoveDiagonal,
        searchQuery: 'septoplastyka',
        keywords: [
            'septoplastyka',
            'plastyka przegrody nosa',
            'przegroda nosa',
            'septoplasty',
            'septorinoplastyka',
        ],
        procedureSlugs: [
            'septoplastyka',
            'plastyka-przegrody-nosa',
            'septoplasty',
        ],
        categoryHints: ['Laryngologia', 'Chirurgia Plastyczna'],
    },
    {
        id: 'oversized-nose',
        label: 'Za duży nos',
        hint: 'Estetyczna korekta kształtu i wielkości',
        icon: Activity,
        searchQuery: 'korekta nosa',
        keywords: [
            'rinoplastyka',
            'korekta nosa',
            'plastyka nosa',
            'rhinoplasty',
            'septorinoplastyka',
            'nos',
        ],
        procedureSlugs: [
            'rinoplastyka',
            'korekta-nosa',
            'plastyka-nosa',
            'rhinoplasty',
        ],
        categoryHints: ['Chirurgia Plastyczna'],
    },
    {
        id: 'breathing-issues',
        label: 'Problemy z oddychaniem',
        hint: 'Niedrożność nosa, zatoki, chrapanie',
        icon: Wind,
        searchQuery: 'nos',
        keywords: [
            'zatoki',
            'zapalenie zatok',
            'niedrożność nosa',
            'oddychanie',
            'przegroda nosa',
            'septoplastyka',
            'polipy nosa',
            'chrapanie',
        ],
        procedureSlugs: [
            'septoplastyka',
            'zatoki',
            'polipy-nosa',
            'niedroznosc-nosa',
        ],
        categoryHints: ['Laryngologia', 'Chirurgia Plastyczna'],
    },
] as const;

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

function normaliseForMatch(value: string): string {
    return value
        .toLocaleLowerCase('pl-PL')
        .normalize('NFKD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/\s+/g, ' ')
        .trim();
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
    if (problem.procedureIds?.includes(candidate.id)) return true;
    if (candidate.slug && problem.procedureSlugs?.some((s) => s === candidate.slug)) {
        return true;
    }
    const haystack = normaliseForMatch(
        `${candidate.name} ${candidate.slug ?? ''}`
    );
    return problem.keywords.some((keyword) =>
        haystack.includes(normaliseForMatch(keyword))
    );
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
