/**
 * Search-only decision helper metadata.
 *
 * Keep this module free of icon/UI imports so the main price-list search path
 * does not pull lucide-react into the critical client chunk.
 */

export interface DecisionProblemSearchEntry {
    /** Stable identifier — used in URLs, analytics, chip keys. */
    id: string;
    /** Localised primary label ("Krzywa przegroda"). */
    label: string;
    /** Optional secondary hint shown under the label on the card. */
    hint?: string;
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

export const NOSE_DECISION_PROBLEM_SEARCH_ENTRIES: readonly DecisionProblemSearchEntry[] = [
    {
        id: 'deviated-septum',
        label: 'Krzywa przegroda',
        hint: 'Trudności z oddychaniem, chrapanie',
        searchQuery: 'septoplastyka',
        keywords: [
            'septoplastyka',
            'plastyka przegrody nosa',
            'przegroda nosa',
            'septoplasty',
            'septorinoplastyka',
        ],
        procedureSlugs: ['septoplastyka', 'plastyka-przegrody-nosa', 'septoplasty'],
        categoryHints: ['Laryngologia', 'Chirurgia Plastyczna'],
    },
    {
        id: 'oversized-nose',
        label: 'Za duży nos',
        hint: 'Estetyczna korekta kształtu i wielkości',
        searchQuery: 'korekta nosa',
        keywords: [
            'rinoplastyka',
            'korekta nosa',
            'plastyka nosa',
            'rhinoplasty',
            'septorinoplastyka',
            'nos',
        ],
        procedureSlugs: ['rinoplastyka', 'korekta-nosa', 'plastyka-nosa', 'rhinoplasty'],
        categoryHints: ['Chirurgia Plastyczna'],
    },
    {
        id: 'breathing-issues',
        label: 'Problemy z oddychaniem',
        hint: 'Niedrożność nosa, zatoki, chrapanie',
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
        procedureSlugs: ['septoplastyka', 'zatoki', 'polipy-nosa', 'niedroznosc-nosa'],
        categoryHints: ['Laryngologia', 'Chirurgia Plastyczna'],
    },
] as const;

function normaliseForMatch(value: string): string {
    return value
        .toLocaleLowerCase('pl-PL')
        .normalize('NFKD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/\s+/g, ' ')
        .trim();
}

export function isProcedureMatchForDecisionProblem(
    problem: DecisionProblemSearchEntry,
    candidate: { id: number; name: string; slug: string | null }
): boolean {
    if (problem.procedureIds?.includes(candidate.id)) return true;
    if (candidate.slug && problem.procedureSlugs?.some((s) => s === candidate.slug)) {
        return true;
    }
    const haystack = normaliseForMatch(`${candidate.name} ${candidate.slug ?? ''}`);
    return problem.keywords.some((keyword) => haystack.includes(normaliseForMatch(keyword)));
}

export function getAllDecisionProblemSearchEntries(): readonly DecisionProblemSearchEntry[] {
    return NOSE_DECISION_PROBLEM_SEARCH_ENTRIES;
}
