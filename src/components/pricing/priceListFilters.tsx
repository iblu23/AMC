'use client';

/**
 * Price List Filters — State Architecture
 * ---------------------------------------------------------------
 * Exposes three complementary surfaces so callers can adopt the
 * filter system at whatever depth suits them:
 *
 *   1. `PriceListFilterProvider` + `usePriceListFilters()`
 *      Full "global state" context. Owns the filter values,
 *      derived selectors, `clearAll`, and URL bidirectional sync.
 *
 *   2. `usePriceListFilterUrlSync(...)`
 *      Standalone hook that takes an already-existing local state
 *      (plus setters) and bidirectionally syncs it with `?q=` /
 *      `?doctor=` URL params. Used by `UnifiedPriceList` so the
 *      feature is additive with zero refactor of the existing
 *      state tree.
 *
 *   3. `buildPriceListFilterChips()`
 *      Pure helper that turns a `PriceListFilters` value into an ordered
 *      list of removable chips for `FilterSummary` (including the active
 *      doctor — the compact `DoctorFilter` trigger no longer duplicates it).
 *
 * URL contract:
 *   • `q`       — search query (trimmed, empty suppressed)
 *   • `doctor`  — pricing-doctor id (integer, only emitted when set)
 *
 * Sync is implemented with a hydration ref so the first URL read
 * never triggers an echo write, and `router.replace` keeps history
 * entries clean while still scoping per-locale via `usePathname()`.
 */

import {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useMemo,
    useRef,
    useState,
    type ReactNode,
} from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import type { PricingDoctor } from '@/services/api';
import { resolveDecisionProblem, type DecisionProblem } from './decisionHelperConfig';

/* ── Constants ─────────────────────────────────────────────────────── */

export const PRICE_LIST_FILTER_URL_PARAMS = {
    search: 'q',
    doctor: 'doctor',
    problem: 'problem',
} as const;

/* ── Types ─────────────────────────────────────────────────────────── */

export interface PriceListFilters {
    searchQuery: string;
    selectedDoctorId: number | null;
    /** Currently-selected DecisionHelper problem (if any). */
    decisionProblemId: string | null;
}

export interface PriceListFilterChip {
    /** Stable id used for `React.key` and for programmatic removal. */
    id: string;
    /** Localised category label, e.g. "Wyszukiwanie" / "Lekarz". */
    category: string;
    /** Localised displayed value, e.g. the search text or doctor name. */
    value: string;
    /** Secondary line (e.g. doctor specialization / title). */
    detail?: string;
    /** Optional doctor profile for avatar rendering. */
    doctor?: PricingDoctor;
    /** Accessible label for the remove button. */
    removeAriaLabel: string;
    /** Handler wired by the consumer. */
    onRemove: () => void;
}

export interface PriceListFilterDerived {
    activeFilterCount: number;
    hasActiveFilters: boolean;
    /** Stable signature used as `key` for motion-shells to trigger
     *  a controlled fade/slide when the filter set changes. */
    signature: string;
}

export interface PriceListFiltersContextValue
    extends PriceListFilters,
        PriceListFilterDerived {
    setSearchQuery: (next: string) => void;
    setSelectedDoctorId: (next: number | null) => void;
    setDecisionProblemId: (next: string | null) => void;
    /** Atomic "apply problem" action: sets both the problem id and
     *  mirrors its canonical search query into `searchQuery`. */
    applyDecisionProblem: (problem: DecisionProblem | null) => void;
    clearAll: () => void;
    /** Remove exactly one parameter by key. */
    clearFilter: (key: keyof PriceListFilters) => void;
}

/* ── Derivations ──────────────────────────────────────────────────── */

export function derivePriceListFilterState(
    filters: PriceListFilters
): PriceListFilterDerived {
    const trimmedSearch = filters.searchQuery.trim();
    let active = 0;
    if (trimmedSearch.length > 0) active += 1;
    if (filters.selectedDoctorId != null) active += 1;
    if (filters.decisionProblemId) active += 1;
    return {
        activeFilterCount: active,
        hasActiveFilters: active > 0,
        signature: `q=${trimmedSearch}|doctor=${filters.selectedDoctorId ?? 'all'}|problem=${filters.decisionProblemId ?? 'none'}`,
    };
}

/* ── Chip builder ─────────────────────────────────────────────────── */

export interface BuildPriceListFilterChipsOptions {
    filters: PriceListFilters;
    doctors: readonly PricingDoctor[];
    t: (key: string, defaultOrOpts?: string | Record<string, unknown>) => string;
    onRemoveSearch: () => void;
    onRemoveDoctor: () => void;
    onRemoveProblem?: () => void;
    /** Resolver for the DecisionHelper problem label. Defaults to the
     *  built-in registry. Tests may inject a stub. */
    resolveProblem?: (id: string) => DecisionProblem | null;
}

export function buildPriceListFilterChips({
    filters,
    doctors,
    t,
    onRemoveSearch,
    onRemoveDoctor,
    onRemoveProblem,
    resolveProblem = resolveDecisionProblem,
}: BuildPriceListFilterChipsOptions): PriceListFilterChip[] {
    const chips: PriceListFilterChip[] = [];

    /* Problem chip ranks first because it is the highest-intent
       signal — users who pick "Krzywa przegroda" should see that
       context before the raw search string. */
    if (filters.decisionProblemId && onRemoveProblem) {
        const problem = resolveProblem(filters.decisionProblemId);
        if (problem) {
            const categoryLabel = t('pricing.filterChip.problemCategory', 'Problem');
            chips.push({
                id: `problem-${filters.decisionProblemId}`,
                category: categoryLabel,
                value: problem.label,
                removeAriaLabel: t('pricing.filterChip.removeAria', {
                    defaultValue: 'Usuń filtr: {label}',
                    label: `${categoryLabel}: ${problem.label}`,
                }),
                onRemove: onRemoveProblem,
            });
        }
    }

    if (filters.selectedDoctorId != null) {
        const doctor = doctors.find((d) => d.id === filters.selectedDoctorId) ?? undefined;
        const categoryLabel = t('pricing.filterChip.doctorCategory', 'Lekarz');
        const value = doctor?.name ?? `#${filters.selectedDoctorId}`;
        const detailRaw = (doctor?.specialization ?? doctor?.title ?? '').trim();
        chips.push({
            id: `doctor-${filters.selectedDoctorId}`,
            category: categoryLabel,
            value,
            detail: detailRaw.length > 0 ? detailRaw : undefined,
            doctor,
            removeAriaLabel: t('pricing.filterChip.removeAria', {
                defaultValue: 'Usuń filtr: {label}',
                label: `${categoryLabel}: ${value}`,
            }),
            onRemove: onRemoveDoctor,
        });
    }

    const trimmedSearch = filters.searchQuery.trim();
    if (trimmedSearch.length > 0) {
        const categoryLabel = t('pricing.filterChip.searchCategory', 'Wyszukiwanie');
        chips.push({
            id: 'search',
            category: categoryLabel,
            value: trimmedSearch,
            removeAriaLabel: t('pricing.filterChip.removeAria', {
                defaultValue: 'Usuń filtr: {label}',
                label: `${categoryLabel}: ${trimmedSearch}`,
            }),
            onRemove: onRemoveSearch,
        });
    }

    return chips;
}

/* ── URL sync hook ────────────────────────────────────────────────── */

export interface UsePriceListFilterUrlSyncArgs {
    searchQuery: string;
    selectedDoctorId: number | null;
    /** Optional — omit when the caller doesn't use decision helper. */
    decisionProblemId?: string | null;
    setSearchQuery: (next: string) => void;
    setSelectedDoctorId: (next: number | null) => void;
    /** Optional setter — only required when `decisionProblemId` is provided. */
    setDecisionProblemId?: (next: string | null) => void;
    /**
     * Skip the initial URL → state hydration. Useful when the caller
     * already seeded state from a source of higher priority
     * (e.g. server data / local storage).
     */
    skipInitialHydration?: boolean;
    /** Override param names (defaults to `q` / `doctor` / `problem`). */
    searchParam?: string;
    doctorParam?: string;
    problemParam?: string;
    /** Disable URL writes (tests / embedded contexts). */
    disabled?: boolean;
}

/**
 * Bidirectionally syncs the filter state with the URL.
 * Safe to call from any client component inside the App Router.
 */
export function usePriceListFilterUrlSync({
    searchQuery,
    selectedDoctorId,
    decisionProblemId,
    setSearchQuery,
    setSelectedDoctorId,
    setDecisionProblemId,
    skipInitialHydration = false,
    searchParam = PRICE_LIST_FILTER_URL_PARAMS.search,
    doctorParam = PRICE_LIST_FILTER_URL_PARAMS.doctor,
    problemParam = PRICE_LIST_FILTER_URL_PARAMS.problem,
    disabled = false,
}: UsePriceListFilterUrlSyncArgs): void {
    const router = useRouter();
    const pathname = usePathname();
    const searchParams = useSearchParams();
    const hydratedRef = useRef(false);

    /* URL → state (run once). */
    useEffect(() => {
        if (disabled || hydratedRef.current) return;
        hydratedRef.current = true;
        if (skipInitialHydration) return;
        if (!searchParams) return;

        const urlSearch = searchParams.get(searchParam) ?? '';
        const urlDoctorRaw = searchParams.get(doctorParam);
        const urlDoctor = urlDoctorRaw != null ? Number(urlDoctorRaw) : null;
        const urlProblem = searchParams.get(problemParam);

        if (urlSearch !== searchQuery) {
            setSearchQuery(urlSearch);
        }
        if (urlDoctor != null && Number.isFinite(urlDoctor) && urlDoctor !== selectedDoctorId) {
            setSelectedDoctorId(urlDoctor);
        }
        if (
            setDecisionProblemId &&
            urlProblem &&
            urlProblem !== (decisionProblemId ?? null)
        ) {
            setDecisionProblemId(urlProblem);
        }
        // `searchQuery` / `selectedDoctorId` / `decisionProblemId` are
        // intentionally omitted from the dep array — this effect must
        // run once on mount only.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    /* state → URL (on every change after hydration). */
    useEffect(() => {
        if (disabled || !hydratedRef.current || typeof window === 'undefined') return;

        const params = new URLSearchParams(searchParams?.toString() ?? '');
        const trimmed = searchQuery.trim();
        if (trimmed) params.set(searchParam, trimmed);
        else params.delete(searchParam);

        if (selectedDoctorId != null) params.set(doctorParam, String(selectedDoctorId));
        else params.delete(doctorParam);

        if (decisionProblemId) params.set(problemParam, decisionProblemId);
        else params.delete(problemParam);

        const nextQs = params.toString();
        const nextHref = nextQs ? `${pathname}?${nextQs}` : pathname;

        // Only write when something actually changed — avoids
        // spamming router history with identical states.
        const currentQs = searchParams?.toString() ?? '';
        if (nextQs === currentQs) return;

        router.replace(nextHref, { scroll: false });
    }, [
        disabled,
        searchQuery,
        selectedDoctorId,
        decisionProblemId,
        pathname,
        router,
        searchParams,
        searchParam,
        doctorParam,
        problemParam,
    ]);
}

/* ── Context / Provider ───────────────────────────────────────────── */

const PriceListFiltersContext = createContext<PriceListFiltersContextValue | null>(null);

export interface PriceListFilterProviderProps {
    children: ReactNode;
    /** Seed search value (will be overridden by URL when hydration fires). */
    initialSearchQuery?: string;
    /** Seed doctor id (same override semantics as above). */
    initialSelectedDoctorId?: number | null;
    /** Seed DecisionHelper problem id. */
    initialDecisionProblemId?: string | null;
    /** Optional callback fired after every state change. */
    onChange?: (filters: PriceListFilters) => void;
    /** Disable URL sync (tests / embedded previews). */
    disableUrlSync?: boolean;
}

export function PriceListFilterProvider({
    children,
    initialSearchQuery = '',
    initialSelectedDoctorId = null,
    initialDecisionProblemId = null,
    onChange,
    disableUrlSync = false,
}: PriceListFilterProviderProps) {
    const [searchQuery, setSearchQueryState] = useState(initialSearchQuery);
    const [selectedDoctorId, setSelectedDoctorIdState] = useState<number | null>(
        initialSelectedDoctorId
    );
    const [decisionProblemId, setDecisionProblemIdState] = useState<string | null>(
        initialDecisionProblemId
    );

    /* Setting the search manually breaks the problem coupling —
       otherwise the chip would still claim "Problem: Krzywa przegroda"
       after the user has typed something unrelated. */
    const setSearchQuery = useCallback(
        (next: string) => {
            setSearchQueryState(next);
            if (decisionProblemId) {
                const problem = resolveDecisionProblem(decisionProblemId);
                if (!problem || problem.searchQuery !== next) {
                    setDecisionProblemIdState(null);
                }
            }
        },
        [decisionProblemId]
    );

    const setSelectedDoctorId = useCallback((next: number | null) => {
        setSelectedDoctorIdState(next);
    }, []);

    const setDecisionProblemId = useCallback((next: string | null) => {
        setDecisionProblemIdState(next);
    }, []);

    const applyDecisionProblem = useCallback((problem: DecisionProblem | null) => {
        if (!problem) {
            setDecisionProblemIdState(null);
            setSearchQueryState('');
            return;
        }
        setDecisionProblemIdState(problem.id);
        setSearchQueryState(problem.searchQuery);
    }, []);

    const clearAll = useCallback(() => {
        setSearchQueryState('');
        setSelectedDoctorIdState(null);
        setDecisionProblemIdState(null);
    }, []);

    const clearFilter = useCallback((key: keyof PriceListFilters) => {
        if (key === 'searchQuery') setSearchQueryState('');
        if (key === 'selectedDoctorId') setSelectedDoctorIdState(null);
        if (key === 'decisionProblemId') {
            setDecisionProblemIdState(null);
            setSearchQueryState('');
        }
    }, []);

    usePriceListFilterUrlSync({
        searchQuery,
        selectedDoctorId,
        decisionProblemId,
        setSearchQuery: setSearchQueryState,
        setSelectedDoctorId: setSelectedDoctorIdState,
        setDecisionProblemId: setDecisionProblemIdState,
        disabled: disableUrlSync,
    });

    const filters = useMemo<PriceListFilters>(
        () => ({ searchQuery, selectedDoctorId, decisionProblemId }),
        [searchQuery, selectedDoctorId, decisionProblemId]
    );

    /* Fire onChange notifications outside the render phase. */
    useEffect(() => {
        if (!onChange) return;
        onChange(filters);
    }, [filters, onChange]);

    const derived = useMemo(() => derivePriceListFilterState(filters), [filters]);

    const value = useMemo<PriceListFiltersContextValue>(
        () => ({
            ...filters,
            ...derived,
            setSearchQuery,
            setSelectedDoctorId,
            setDecisionProblemId,
            applyDecisionProblem,
            clearAll,
            clearFilter,
        }),
        [
            filters,
            derived,
            setSearchQuery,
            setSelectedDoctorId,
            setDecisionProblemId,
            applyDecisionProblem,
            clearAll,
            clearFilter,
        ]
    );

    return (
        <PriceListFiltersContext.Provider value={value}>
            {children}
        </PriceListFiltersContext.Provider>
    );
}

export function usePriceListFilters(): PriceListFiltersContextValue {
    const ctx = useContext(PriceListFiltersContext);
    if (!ctx) {
        throw new Error(
            'usePriceListFilters() must be called inside <PriceListFilterProvider>.'
        );
    }
    return ctx;
}

/** Non-throwing variant for optional integration points. */
export function usePriceListFiltersOptional(): PriceListFiltersContextValue | null {
    return useContext(PriceListFiltersContext);
}
