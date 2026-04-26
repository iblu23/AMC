'use client';

/**
 * Price List Filters — State Architecture
 * ---------------------------------------------------------------
 * Exposes two complementary surfaces so callers can adopt the
 * filter system at whatever depth suits them:
 *
 *   1. `usePriceListFilterUrlSync(...)`
 *      Standalone hook that takes an already-existing local state
 *      (plus setters) and bidirectionally syncs it with `?q=` /
 *      `?doctor=` URL params. Used by `UnifiedPriceList` so the
 *      feature is additive with zero refactor of the existing
 *      state tree.
 *
 *   2. `buildPriceListFilterChips()`
 *      Pure helper that turns a `PriceListFilters` value into an ordered
 *      list of removable chips for `FilterSummary` (embedded UIs, not the
 *      main price-list header).
 *
 * URL contract:
 *   • `q`       — search query (trimmed, empty suppressed)
 *   • `doctor`  — pricing-doctor id (integer, only emitted when set)
 *
 * Sync is implemented with a hydration ref so the first URL read
 * never triggers an echo write, and `router.replace` keeps history
 * entries clean while still scoping per-locale via `usePathname()`.
 */

import { useEffect, useRef } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import type { PricingDoctor } from '@/services/api';
import { resolveDecisionProblem, type DecisionProblem } from './decisionHelperConfig';

/* ── Constants ─────────────────────────────────────────────────────── */

export const PRICE_LIST_FILTER_URL_PARAMS = {
    search: 'q',
    legacySearch: 'search',
    doctor: 'doctor',
    problem: 'problem',
    currency: 'currency',
} as const;

const SEARCH_URL_WRITE_DEBOUNCE_MS = 300;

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

/* ── Derivations ──────────────────────────────────────────────────── */

export function derivePriceListFilterState(filters: PriceListFilters): PriceListFilterDerived {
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
    selectedCurrency?: string;
    /** Optional — omit when the caller doesn't use decision helper. */
    decisionProblemId?: string | null;
    setSearchQuery: (next: string) => void;
    setSelectedDoctorId: (next: number | null) => void;
    setSelectedCurrency?: (next: string) => void;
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
    currencyParam?: string;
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
    selectedCurrency,
    decisionProblemId,
    setSearchQuery,
    setSelectedDoctorId,
    setSelectedCurrency,
    setDecisionProblemId,
    skipInitialHydration = false,
    searchParam = PRICE_LIST_FILTER_URL_PARAMS.search,
    doctorParam = PRICE_LIST_FILTER_URL_PARAMS.doctor,
    problemParam = PRICE_LIST_FILTER_URL_PARAMS.problem,
    currencyParam = PRICE_LIST_FILTER_URL_PARAMS.currency,
    disabled = false,
}: UsePriceListFilterUrlSyncArgs): void {
    const router = useRouter();
    const pathname = usePathname();
    const searchParams = useSearchParams();
    const hydratedRef = useRef(false);
    const lastNonSearchSignatureRef = useRef<string | null>(null);
    const urlWriteTimeoutRef = useRef<number | null>(null);

    /* URL → state (run once). */
    useEffect(() => {
        if (disabled || hydratedRef.current) return;
        hydratedRef.current = true;
        if (skipInitialHydration) return;
        if (!searchParams) return;

        const urlSearch =
            searchParams.get(searchParam) ??
            searchParams.get(PRICE_LIST_FILTER_URL_PARAMS.legacySearch) ??
            '';
        const urlDoctorRaw = searchParams.get(doctorParam);
        const urlDoctor = urlDoctorRaw != null ? Number(urlDoctorRaw) : null;
        const urlProblem = searchParams.get(problemParam);
        const urlCurrency = searchParams.get(currencyParam);

        if (urlSearch !== searchQuery) {
            setSearchQuery(urlSearch);
        }
        if (urlDoctor != null && Number.isFinite(urlDoctor) && urlDoctor !== selectedDoctorId) {
            setSelectedDoctorId(urlDoctor);
        }
        if (setDecisionProblemId && urlProblem && urlProblem !== (decisionProblemId ?? null)) {
            setDecisionProblemId(urlProblem);
        }
        if (setSelectedCurrency && urlCurrency && urlCurrency !== selectedCurrency) {
            setSelectedCurrency(urlCurrency);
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
        params.delete(PRICE_LIST_FILTER_URL_PARAMS.legacySearch);

        if (selectedDoctorId != null) params.set(doctorParam, String(selectedDoctorId));
        else params.delete(doctorParam);

        if (decisionProblemId) params.set(problemParam, decisionProblemId);
        else params.delete(problemParam);

        if (selectedCurrency) params.set(currencyParam, selectedCurrency);
        else params.delete(currencyParam);

        const nextQs = params.toString();
        const nextHref = nextQs ? `${pathname}?${nextQs}` : pathname;

        // Only write when something actually changed — avoids
        // spamming router history with identical states.
        const currentQs = searchParams?.toString() ?? '';
        const nonSearchSignature = [
            pathname,
            selectedDoctorId ?? '',
            selectedCurrency ?? '',
            decisionProblemId ?? '',
        ].join('|');
        const previousNonSearchSignature = lastNonSearchSignatureRef.current;
        lastNonSearchSignatureRef.current = nonSearchSignature;

        if (nextQs === currentQs) return;

        if (urlWriteTimeoutRef.current !== null) {
            window.clearTimeout(urlWriteTimeoutRef.current);
            urlWriteTimeoutRef.current = null;
        }

        const searchOnlyChange =
            previousNonSearchSignature !== null &&
            previousNonSearchSignature === nonSearchSignature;

        if (!searchOnlyChange) {
            router.replace(nextHref, { scroll: false });
            return;
        }

        urlWriteTimeoutRef.current = window.setTimeout(() => {
            router.replace(nextHref, { scroll: false });
            urlWriteTimeoutRef.current = null;
        }, SEARCH_URL_WRITE_DEBOUNCE_MS);

        return () => {
            if (urlWriteTimeoutRef.current !== null) {
                window.clearTimeout(urlWriteTimeoutRef.current);
                urlWriteTimeoutRef.current = null;
            }
        };
    }, [
        disabled,
        searchQuery,
        selectedDoctorId,
        selectedCurrency,
        decisionProblemId,
        pathname,
        router,
        searchParams,
        searchParam,
        doctorParam,
        problemParam,
        currencyParam,
    ]);
}

/* Context provider was removed after migrating /cennik filter state
   to dedicated Zustand stores with selector subscriptions. */
