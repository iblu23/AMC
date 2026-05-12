'use client';

import {
    useCallback,
    useDeferredValue,
    useEffect,
    useMemo,
    useRef,
    useState,
    useTransition,
    startTransition,
} from 'react';
import { usePriceWorker } from '@/hooks/usePriceWorker';
import type { WorkerCategory, IndexBuildEntry } from '@/workers/priceCalculation.worker';
import { useRouter, useSearchParams } from 'next/navigation';
import { useTranslation } from '@/lib/i18n-compat';
import dynamic from 'next/dynamic';
import type { PricingDoctor, PriceCategory, PriceListMeta } from '@/services/api';
import { updateCurrencyPreferenceAction } from '@/app/[locale]/(marketing)/cennik/actions';
import type { ProcedureCategory as DbProcedureCategory } from '@/services/adminApi';
import { logger } from '@/lib/client-logger';
import { PriceListHydrationSkeleton } from './pricing/PriceListHydrationSkeleton';
import { PriceListIntroSection } from './pricing/PriceListIntroSection';
import { groupProceduresBySubcategory, type UnifiedCategory } from './pricing/categoryGrouping';
import { flattenCategoriesToRows, type PriceListRow } from './pricing/priceListViewModel';
import {
    derivePriceListFilterState,
    usePriceListFilterUrlSync,
    type PriceListFilterChip,
} from './pricing/priceListFilters';
import { resolveManagedTaxonomyLabel } from '@/lib/pricing/taxonomyTranslation';
import {
    detectPreferredCurrencyFromBrowser,
    normalizeDisplayCurrency,
    type DisplayCurrency,
    type ExchangeRatesMap,
} from '@/lib/currency';
import { useExchangeRates } from '@/hooks/useExchangeRatesPhase5';
import {
    groupDuplicateProcedures,
    type UnifiedProcedureRow,
} from '@/lib/pricing/unifiedProcedureGrouping';
import {
    usePricelistAnimations,
    type PricelistAnimationConfig,
} from '@/hooks/usePricelistAnimations';
import { findProcedureCategoryVisual } from '@/lib/procedureCategoryVisuals';
import { markComponentReveal, markComponentSkeleton } from '@/lib/performance/perceivedTimingMarks';
import { usePriceListSSE } from '@/hooks/usePriceListSSE';
import {
    getAllDecisionProblemSearchEntries,
    isProcedureMatchForDecisionProblem,
} from './pricing/decisionHelperSearch';
import {
    shouldRscRefreshOnCurrencyParamSnapshotChange,
    snapshotCurrencySearchParam,
} from '@/lib/cennikCurrencySync';
import { useCennikFiltersStore, cennikFiltersSelectors } from '@/stores/cennikFiltersStore';
import { useCennikLiveStore, cennikLiveSelectors } from '@/stores/cennikLiveStore';
import { useCennikUiStore, cennikUiSelectors } from '@/stores/cennikUiStore';
import { runChunked, scheduleBackgroundTask } from '@/lib/performance/mainThreadScheduler';

const PriceListFootnotes = dynamic(() => import('./pricing/PriceListFootnotes'), {
    ssr: false,
    loading: () => null,
});

const PriceListInteractivePanel = dynamic(
    () =>
        import('./pricing/PriceListInteractivePanel').then((mod) => mod.PriceListInteractivePanel),
    {
        ssr: false,
        loading: () => (
            <div className="space-y-3" aria-busy="true" aria-label="Loading price list panel">
                <div className="h-16 w-full animate-pulse rounded-2xl bg-[rgba(174,145,157,0.12)]" />
                <div className="h-16 w-full animate-pulse rounded-2xl bg-[rgba(174,145,157,0.12)]" />
                <div className="h-16 w-full animate-pulse rounded-2xl bg-[rgba(174,145,157,0.12)]" />
            </div>
        ),
    }
);

function DeferredPriceListFootnotes(props: {
    isLoading: boolean;
    totalProcedures: number;
    t: (key: string, defaultOrOpts?: string | Record<string, unknown>) => string;
    animConfig: PricelistAnimationConfig;
    procedureAndCategoryNameFontFamily: string;
    procedureDisplayFontFamily: string;
}) {
    const triggerRef = useRef<HTMLDivElement | null>(null);
    const [shouldRender, setShouldRender] = useState(false);

    useEffect(() => {
        if (shouldRender || typeof window === 'undefined') {
            return;
        }

        const target = triggerRef.current;
        if (!target || typeof IntersectionObserver === 'undefined') {
            return;
        }

        const observer = new IntersectionObserver(
            (entries) => {
                if (entries.some((entry) => entry.isIntersecting)) {
                    setShouldRender(true);
                    observer.disconnect();
                }
            },
            { rootMargin: '240px 0px' }
        );

        observer.observe(target);

        return () => observer.disconnect();
    }, [shouldRender]);

    return <div ref={triggerRef}>{shouldRender ? <PriceListFootnotes {...props} /> : null}</div>;
}

// ─────────────────────────────────────────────
// Design tokens (project palette)
// ─────────────────────────────────────────────
// (174,145,157) #AE919D — light muted pink
// (134,104,119) #866877 — dusty mauve
// (119, 82, 98) #775262 — darker mauve
// (174,145,159) #AE919F — very similar light pink
// ( 63, 33, 46) #3F212E — deep plum
// ( 91, 59, 74) #5B3B4A — medium plum
// (151,124,137) #977C89 — soft rose
// (143,116,129) #8F7481 — grayish pink
// Neutrals: #FAF8F5 off-white warm · #F5EDE4 warm beige · #F0E8DF deeper beige

const PRICELIST_CONTENT_SHELL_CLASS = 'mx-auto w-full max-w-[1120px]';
const PREFERRED_CURRENCY_KEY = 'amc-preferred-currency';

type PriceListTrackingModule = typeof import('@/lib/analytics/priceListTracking');

let priceListTrackingModulePromise: Promise<PriceListTrackingModule> | null = null;

function loadPriceListTracking(): Promise<PriceListTrackingModule> {
    priceListTrackingModulePromise ??= import('@/lib/analytics/priceListTracking');
    return priceListTrackingModulePromise;
}

function trackPriceListSearchDeferred(query: string, totalProcedures: number): void {
    void loadPriceListTracking()
        .then(({ trackPriceListSearch }) => trackPriceListSearch(query, totalProcedures))
        .catch(() => {
            // Analytics must never block the price-list interaction path.
        });
}

function trackPriceListFilterChangeDeferred(
    filterType: 'doctor' | 'currency',
    value: string
): void {
    void loadPriceListTracking()
        .then(({ trackPriceListFilterChange }) => trackPriceListFilterChange(filterType, value))
        .catch(() => {
            // Analytics must never block the price-list interaction path.
        });
}

function trackPriceListConsultationCtaDeferred(placement: string): void {
    void loadPriceListTracking()
        .then(({ trackPriceListConsultationCta }) => trackPriceListConsultationCta(placement))
        .catch(() => {
            // Analytics must never block the price-list interaction path.
        });
}

const procedureAndCategoryNameFontFamily =
    "var(--font-josefin-sans), 'Josefin Sans', 'Proxima Nova', var(--font-body), sans-serif";
const procedureDisplayFontFamily = procedureAndCategoryNameFontFamily;

function toValidCurrency(currency: DisplayCurrency | null | undefined): DisplayCurrency {
    if (currency && typeof currency === 'string' && currency.length === 3) return currency;
    return 'PLN';
}

function normalizeSearchText(value: string | null | undefined): string {
    if (!value) return '';
    return value
        .toLocaleLowerCase('pl-PL')
        .normalize('NFKD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^\p{L}\p{N}]+/gu, ' ')
        .replace(/\s+/g, ' ')
        .trim();
}

function buildSearchTokens(query: string): string[] {
    const normalized = normalizeSearchText(query);
    return normalized.length > 0 ? normalized.split(' ') : [];
}

function buildNormalizedSearchText(
    candidates: Iterable<string | number | null | undefined>
): string {
    return Array.from(candidates)
        .map((candidate) => normalizeSearchText(candidate == null ? '' : String(candidate)))
        .filter((candidate) => candidate.length > 0)
        .join(' ');
}

function matchesNormalizedSearchText(tokens: string[], haystack: string): boolean {
    if (tokens.length === 0) return true;
    if (haystack.length === 0) return false;
    return tokens.every((token) => haystack.includes(token));
}

function toSubcategoryTranslationKey(value: string): string {
    return value
        .trim()
        .toLocaleLowerCase('pl-PL')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]+/g, '_')
        .replace(/^_+|_+$/g, '')
        .replace(/_+/g, '_');
}

function toCategoryTranslationKey(value: string): string {
    return value
        .trim()
        .toLocaleLowerCase('pl-PL')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]+/g, '_')
        .replace(/^_+|_+$/g, '')
        .replace(/_+/g, '_');
}

function toProcedureTranslationKey(
    procedure: Pick<UnifiedProcedureRow, 'slug' | 'name'>
): string | null {
    const fromSlug = procedure.slug?.trim().toLocaleLowerCase('pl-PL') ?? '';
    if (fromSlug.length > 0) {
        return fromSlug
            .replace(/[^a-z0-9]+/g, '_')
            .replace(/^_+|_+$/g, '')
            .replace(/_+/g, '_');
    }

    const fromName = procedure.name?.trim().toLocaleLowerCase('pl-PL') ?? '';
    if (fromName.length === 0) return null;
    return fromName
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]+/g, '_')
        .replace(/^_+|_+$/g, '')
        .replace(/_+/g, '_');
}

/* ------------------------------------------------------------------ */
/*  Shared types (`UnifiedCategory` etc.) and `groupProceduresBy-       */
/*  Subcategory` live in `./pricing/categoryGrouping`.                  */
/* ------------------------------------------------------------------ */

/* ------------------------------------------------------------------ */
/*  Main component                                                      */
/* ------------------------------------------------------------------ */

interface UnifiedPriceListProps {
    initialPriceListData?: PriceCategory[];
    initialPriceListMeta?: PriceListMeta | null;
    initialPricingDoctors?: PricingDoctor[];
    initialSectionBackgroundUrl?: string | null;
    initialProcedureCategories?: DbProcedureCategory[];
}
export type { UnifiedPriceListProps };

export function UnifiedPriceListClientIsland({
    initialPriceListData,
    initialPriceListMeta = null,
    initialPricingDoctors,
    initialSectionBackgroundUrl = null,
    initialProcedureCategories = [],
}: UnifiedPriceListProps = {}) {
    const router = useRouter();
    const searchParams = useSearchParams();
    const { t, i18n } = useTranslation();
    const hasHydrated = useCennikUiStore(cennikUiSelectors.hasHydrated);
    const setHasHydrated = useCennikUiStore(cennikUiSelectors.setHasHydrated);
    const currencySwitchInFlight = useCennikUiStore(cennikUiSelectors.currencySwitchInFlight);
    const setCurrencySwitchInFlight = useCennikUiStore(cennikUiSelectors.setCurrencySwitchInFlight);
    const listReady = useCennikUiStore(cennikUiSelectors.listReady);
    const setListReady = useCennikUiStore(cennikUiSelectors.setListReady);

    const [selectedCurrency, setSelectedCurrency] = useState<DisplayCurrency>('PLN');

    const searchQuery = useCennikFiltersStore(cennikFiltersSelectors.searchQuery);
    const setSearchQuery = useCennikFiltersStore(cennikFiltersSelectors.setSearchQuery);
    const selectedDoctorId = useCennikFiltersStore(cennikFiltersSelectors.selectedDoctorId);
    const setSelectedDoctorId = useCennikFiltersStore(cennikFiltersSelectors.setSelectedDoctorId);
    const clearFilters = useCennikFiltersStore(cennikFiltersSelectors.clearFilters);

    const liveUpdateNoticeVisible = useCennikLiveStore(cennikLiveSelectors.liveUpdateNoticeVisible);
    const showLiveUpdateNotice = useCennikLiveStore(cennikLiveSelectors.showLiveUpdateNotice);
    const hideLiveUpdateNotice = useCennikLiveStore(cennikLiveSelectors.hideLiveUpdateNotice);

    const [, startListTransition] = useTransition();
    const [isRefreshing, startRefreshTransition] = useTransition();
    const deferredSearchQuery = useDeferredValue(searchQuery);
    const currencySearchParam = useMemo(
        () => searchParams?.get('currency') ?? null,
        [searchParams]
    );
    const didInitialCurrencySeedRef = useRef(false);
    const didTrackInitialCurrencyRef = useRef(false);
    const didTrackInitialDoctorRef = useRef(false);
    const currencyParamSnapshotForRefreshRef = useRef<string | undefined>(undefined);
    const liveRefreshTimerRef = useRef<number | null>(null);
    const latestLiveRevisionRef = useRef<number | null>(null);
    const lastAppliedLiveRevisionRef = useRef<number | null>(null);
    const activeLang = (i18n.resolvedLanguage || i18n.language || 'pl').split('-')[0];
    const procedureCategories: DbProcedureCategory[] = initialProcedureCategories;

    /* URL bidirectional sync — keeps ?q= / ?doctor= in step with filters. */
    usePriceListFilterUrlSync({
        searchQuery,
        selectedDoctorId,
        selectedCurrency,
        setSearchQuery,
        setSelectedDoctorId,
        setSelectedCurrency: (next) =>
            setSelectedCurrency(toValidCurrency(normalizeDisplayCurrency(next))),
    });

    const animConfig = usePricelistAnimations();

    // Load exchange rates for instant client-side price conversion on currency change.
    // This makes displayed prices update synchronously without waiting for RSC refresh.
    const { rates: exchangeRatesData } = useExchangeRates();
    const exchangeRates = useMemo<ExchangeRatesMap>(() => {
        const map: ExchangeRatesMap = { PLN: 1, EUR: null, USD: null };
        for (const r of exchangeRatesData.rates) {
            map[r.code] = r.multiplier;
        }
        return map;
    }, [exchangeRatesData.rates]);

    // Fetch prices per selected currency while keeping prior data visible during refetch
    // Fetch prices from server-rendered data (no TanStack Query)
    // Currency conversion is applied at render time, not in query keys
    const prices = useMemo<PriceCategory[]>(
        () => initialPriceListData ?? [],
        [initialPriceListData]
    );
    const priceListMeta = initialPriceListMeta ?? null;
    const priceListFetching = isRefreshing;
    const isBootstrappingInitialLoad = false;
    const priceListError: Error | null = null;

    // Doctors are resolved server-side and hydrated via props.
    // TanStack Query is not needed here — the list is stable across client sessions.
    const pricingDoctors: PricingDoctor[] = initialPricingDoctors ?? [];
    const doctorsFetching = false;
    const pricingDoctorById = useMemo(
        () => new Map(pricingDoctors.map((doctor) => [doctor.id, doctor])),
        [pricingDoctors]
    );
    const decisionProblemSearchEntries = useMemo(
        () =>
            getAllDecisionProblemSearchEntries().map((problem) => ({
                problem,
                searchText: buildNormalizedSearchText([
                    problem.id,
                    problem.label,
                    problem.hint ?? '',
                    problem.searchQuery,
                    ...(problem.keywords ?? []),
                    ...(problem.procedureSlugs ?? []),
                    ...(problem.categoryHints ?? []),
                ]),
            })),
        []
    );

    /**
     * One-time client seed: URL > localStorage > browser locale.
     * Intentionally not tied to `searchParams` in the dependency array — re-running
     * on every query change re-merged `url|localStorage|browser` and reverted
     * in-flight currency changes (race with `router.refresh()` + RSC).
     */
    useEffect(() => {
        if (didInitialCurrencySeedRef.current) return;
        didInitialCurrencySeedRef.current = true;

        setHasHydrated(true);
        const urlCurrency = normalizeDisplayCurrency(searchParams.get('currency'));
        const storedCurrency = normalizeDisplayCurrency(
            typeof window !== 'undefined'
                ? window.localStorage.getItem(PREFERRED_CURRENCY_KEY)
                : null
        );
        const nextCurrency = toValidCurrency(
            urlCurrency ?? storedCurrency ?? detectPreferredCurrencyFromBrowser()
        );
        setSelectedCurrency(nextCurrency);
        try {
            window.localStorage.setItem(PREFERRED_CURRENCY_KEY, nextCurrency);
        } catch {
            /* ignore quota / private mode */
        }
        startListTransition(() => setListReady(true));
        // Mount-only: use `searchParams` from first client render; dep array `[]` avoids
        // re-seeding on `q` / `doctor` changes. (StrictMode: `didInitialCurrencySeedRef` prevents double work.)
        // eslint-disable-next-line react-hooks/exhaustive-deps -- one-time /cennik client seed
    }, []);

    /**
     * When the URL `currency` param changes after load (back/forward, manual URL edit),
     * keep React state and localStorage aligned. URL wins over any stale client state.
     */
    useEffect(() => {
        if (!hasHydrated) return;
        const fromUrl = normalizeDisplayCurrency(currencySearchParam);
        if (fromUrl == null) return;
        setSelectedCurrency((prev) => (fromUrl !== prev ? toValidCurrency(fromUrl) : prev));
        try {
            window.localStorage.setItem(PREFERRED_CURRENCY_KEY, fromUrl);
        } catch {
            /* ignore */
        }
    }, [currencySearchParam, hasHydrated]);

    /**
     * RSC payload for /cennik is built from `searchParams.currency` on the server.
     * Refresh only when the currency *search param* snapshot changes — not on every
     * filter tweak — and never on the first client read (bootstrap).
     * `usePriceListFilterUrlSync` is the single writer for `?currency=`; avoid a
     * second `router.replace`+`router.refresh` in the currency handler (race + stale RSC).
     */
    useEffect(() => {
        if (!hasHydrated) return;
        const nextSnapshot = snapshotCurrencySearchParam(currencySearchParam);
        const previous = currencyParamSnapshotForRefreshRef.current;
        const shouldRefresh =
            shouldRscRefreshOnCurrencyParamSnapshotChange(previous, nextSnapshot) &&
            !currencySwitchInFlight;
        if (shouldRefresh) {
            startRefreshTransition(() => {
                router.refresh();
            });
        }
        currencyParamSnapshotForRefreshRef.current = nextSnapshot;
    }, [currencySearchParam, hasHydrated, router, startRefreshTransition, currencySwitchInFlight]);

    useEffect(() => {
        if (!hasHydrated || !currencySwitchInFlight) return;
        const fromUrl = normalizeDisplayCurrency(currencySearchParam);
        if (fromUrl != null && fromUrl === selectedCurrency) {
            setCurrencySwitchInFlight(false);
        }
    }, [
        currencySearchParam,
        hasHydrated,
        currencySwitchInFlight,
        selectedCurrency,
        setCurrencySwitchInFlight,
    ]);

    useEffect(() => {
        if (!currencySwitchInFlight) return;
        const id = window.setTimeout(() => {
            setCurrencySwitchInFlight(false);
        }, 4000);
        return () => {
            clearTimeout(id);
        };
    }, [currencySwitchInFlight, setCurrencySwitchInFlight]);

    const handleLivePriceListUpdate = useCallback(async () => {
        showLiveUpdateNotice();
        try {
            startRefreshTransition(() => {
                router.refresh();
            });
            if (latestLiveRevisionRef.current != null) {
                lastAppliedLiveRevisionRef.current = latestLiveRevisionRef.current;
            }
        } catch (error) {
            logger.warn('Live price-list refetch failed', { error });
        } finally {
            window.setTimeout(() => {
                hideLiveUpdateNotice();
            }, 3000);
        }
    }, [hideLiveUpdateNotice, router, showLiveUpdateNotice, startRefreshTransition]);

    const onPriceListUpdated = useCallback(
        (payload: { revision: number }) => {
            latestLiveRevisionRef.current = payload.revision;
            const lastApplied = lastAppliedLiveRevisionRef.current;
            if (lastApplied != null && payload.revision <= lastApplied) {
                return;
            }

            if (liveRefreshTimerRef.current !== null) {
                window.clearTimeout(liveRefreshTimerRef.current);
            }

            // Coalesce bursty update events (e.g. rapid admin edits) into one refresh.
            liveRefreshTimerRef.current = window.setTimeout(() => {
                liveRefreshTimerRef.current = null;
                void handleLivePriceListUpdate();
            }, 900);
        },
        [handleLivePriceListUpdate]
    );

    const { status: liveStatus, lastRevision } = usePriceListSSE({
        enabled: hasHydrated,
        onPriceListUpdated,
    });
    const setLiveStatus = useCennikLiveStore(cennikLiveSelectors.setStatus);
    const setLastRevision = useCennikLiveStore(cennikLiveSelectors.setLastRevision);

    useEffect(() => {
        setLiveStatus(liveStatus);
    }, [liveStatus, setLiveStatus]);

    useEffect(() => {
        setLastRevision(lastRevision);
    }, [lastRevision, setLastRevision]);

    useEffect(
        () => () => {
            if (liveRefreshTimerRef.current !== null) {
                window.clearTimeout(liveRefreshTimerRef.current);
                liveRefreshTimerRef.current = null;
            }
        },
        []
    );

    const handleCurrencyChange = useCallback(
        (currency: DisplayCurrency) => {
            const normalized = toValidCurrency(currency);
            setCurrencySwitchInFlight(true);
            if (typeof window !== 'undefined') {
                try {
                    window.localStorage.setItem(PREFERRED_CURRENCY_KEY, normalized);
                } catch {
                    /* ignore */
                }
            }
            updateCurrencyPreferenceAction(normalized).catch((err) => {
                logger.warn('Failed to persist currency preference via server action', {
                    error: err,
                    selectedCurrency: normalized,
                });
            });
            setSelectedCurrency(normalized);
        },
        [setCurrencySwitchInFlight, setSelectedCurrency]
    );

    // ── Off-thread groupDuplicateProcedures via Web Worker ──────────────────────
    const priceWorker = usePriceWorker();
    const [workerUnified, setWorkerUnified] = useState<WorkerCategory[] | null>(null);
    const progressiveWorkerUnifiedRef = useRef<WorkerCategory[]>([]);

    useEffect(() => {
        if (!prices || prices.length === 0) return;
        let cancelled = false;
        progressiveWorkerUnifiedRef.current = [];
        const cancelScheduledWork = scheduleBackgroundTask(() => {
            priceWorker
                .buildUnified(prices, pricingDoctors, {
                    onChunk: (chunk) => {
                        if (cancelled || chunk.length === 0) return;
                        progressiveWorkerUnifiedRef.current = [
                            ...progressiveWorkerUnifiedRef.current,
                            ...chunk,
                        ];
                        startTransition(() => {
                            setWorkerUnified([...progressiveWorkerUnifiedRef.current]);
                        });
                    },
                })
                .then((categories) => {
                    if (cancelled || categories.length === 0) {
                        return;
                    }
                    startTransition(() => setWorkerUnified(categories));
                });
        });
        return () => {
            cancelled = true;
            cancelScheduledWork();
        };
        // prices and pricingDoctors come from server props — stable between renders
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [prices, pricingDoctors]);

    const unifiedCategories = useMemo<UnifiedCategory[]>(() => {
        // Prefer worker result on subsequent renders (avoids main-thread groupDuplicateProcedures)
        if (workerUnified && workerUnified.length > 0) {
            return workerUnified.map((cat) => ({
                category: cat.category,
                iconUrl: findProcedureCategoryVisual(
                    cat.categoryCanonical ?? cat.category,
                    procedureCategories
                )?.iconUrl,
                procedures: cat.procedures,
            }));
        }
        // Synchronous fallback for first render (before worker responds)
        if (!prices || prices.length === 0) return [];
        return prices.map((cat) => ({
            category: cat.category,
            iconUrl: findProcedureCategoryVisual(
                cat.categoryCanonical ?? cat.category,
                procedureCategories
            )?.iconUrl,
            procedures: groupDuplicateProcedures(cat.items, pricingDoctors),
        }));
    }, [prices, pricingDoctors, procedureCategories, workerUnified]);

    const doctorFilteredCategories = useMemo<UnifiedCategory[]>(() => {
        if (selectedDoctorId === null) return unifiedCategories;
        return unifiedCategories
            .map((cat) => ({
                ...cat,
                procedures: cat.procedures.filter((proc) =>
                    proc.doctorPrices.some((dp) => dp.staffId === selectedDoctorId)
                ),
            }))
            .filter((cat) => cat.procedures.length > 0);
    }, [unifiedCategories, selectedDoctorId]);

    const resolveSubcategoryLabel = useCallback(
        (procedure: UnifiedProcedureRow, fallbackLabel: string) => {
            const locale = activeLang === 'en' || activeLang === 'de' ? activeLang : 'pl';
            const managedLabel = resolveManagedTaxonomyLabel(
                procedure.subcategoryLabels,
                locale,
                fallbackLabel
            );
            if (managedLabel !== fallbackLabel) {
                return managedLabel;
            }

            const sourceLabel =
                procedure.subcategoryCanonical?.trim() || procedure.subcategory?.trim() || '';
            if (!sourceLabel) return fallbackLabel;

            const translationKey = toSubcategoryTranslationKey(sourceLabel);
            if (!translationKey) return fallbackLabel;

            return t(`pricing.subcategoryLabels.${translationKey}`, fallbackLabel);
        },
        [activeLang, t]
    );
    const resolveCategoryLabel = useCallback(
        (categoryLabel: string) => {
            const translationKey = toCategoryTranslationKey(categoryLabel);
            return t(`pricing.categoryLabels.${translationKey}`, categoryLabel);
        },
        [t]
    );
    const resolveProcedureLabel = useCallback(
        (procedure: Pick<UnifiedProcedureRow, 'slug' | 'name'>) => {
            const translationKey = toProcedureTranslationKey(procedure);
            if (!translationKey) return procedure.name;
            return t(`pricing.procedureLabels.${translationKey}`, procedure.name);
        },
        [t]
    );

    const deferredSearchTokens = useMemo(
        () => buildSearchTokens(deferredSearchQuery),
        [deferredSearchQuery]
    );

    const filteredCategories = doctorFilteredCategories;

    // Normalized search text per procedure id — built off the main thread via the price worker.
    // Shows all procedures while the index is building (empty Map) to avoid a flash of empty results.
    const [procedureSearchTextById, setProcedureSearchTextById] = useState<Map<number, string>>(
        new Map()
    );
    const searchIndexRevisionRef = useRef(0);
    const progressiveSearchIndexRef = useRef<Map<number, string>>(new Map());

    useEffect(() => {
        if (filteredCategories.length === 0) {
            setProcedureSearchTextById(new Map());
            return;
        }

        const revision = ++searchIndexRevisionRef.current;
        const fallbackSubcategoryLabel = t('pricing.otherProcedures', 'Other procedures');
        const entries: IndexBuildEntry[] = [];
        let cancelled = false;
        const flatProcedures = filteredCategories.flatMap((category) =>
            category.procedures.map((procedure) => ({ category, procedure }))
        );

        const cancelScheduledWork = scheduleBackgroundTask(() => {
            void (async () => {
                await runChunked({
                    items: flatProcedures,
                    shouldCancel: () => cancelled || searchIndexRevisionRef.current !== revision,
                    processItem: ({ category, procedure }) => {
                        const localizedCategoryLabel = resolveCategoryLabel(category.category);
                        const localizedProcedureLabel = resolveProcedureLabel(procedure);
                        const rawSubcategoryLabel =
                            procedure.subcategoryCanonical?.trim() ||
                            procedure.subcategory?.trim() ||
                            fallbackSubcategoryLabel;
                        const localizedSubcategoryLabel = resolveSubcategoryLabel(
                            procedure,
                            fallbackSubcategoryLabel
                        );
                        const matchedDoctors = procedure.doctorPrices
                            .map((dp) =>
                                dp.staffId != null
                                    ? (pricingDoctorById.get(dp.staffId) ?? null)
                                    : null
                            )
                            .filter((d): d is PricingDoctor => d != null);

                        entries.push({
                            id: procedure.id,
                            textCandidates: [
                                procedure.name,
                                localizedProcedureLabel,
                                procedure.slug ?? '',
                                category.category,
                                localizedCategoryLabel,
                                rawSubcategoryLabel,
                                localizedSubcategoryLabel,
                                procedure.description ?? '',
                                procedure.shortDescription ?? '',
                                ...matchedDoctors.flatMap((d) => [
                                    d.name,
                                    d.title ?? '',
                                    d.specialization ?? '',
                                ]),
                                ...procedure.doctorPrices.flatMap((dp) => [
                                    dp.staffName,
                                    dp.description ?? '',
                                ]),
                            ],
                        });
                    },
                });

                if (cancelled || searchIndexRevisionRef.current !== revision) {
                    return;
                }

                progressiveSearchIndexRef.current = new Map();
                let chunksSinceRender = 0;
                priceWorker
                    .buildSearchIndex(entries, {
                        onChunk: (chunk) => {
                            if (cancelled || searchIndexRevisionRef.current !== revision) return;
                            for (const [id, normalized] of chunk) {
                                progressiveSearchIndexRef.current.set(id, normalized);
                            }
                            chunksSinceRender += 1;
                            if (chunksSinceRender % 3 === 0) {
                                startTransition(() => {
                                    setProcedureSearchTextById(
                                        new Map(progressiveSearchIndexRef.current)
                                    );
                                });
                            }
                        },
                    })
                    .then((indexEntries) => {
                        if (cancelled || searchIndexRevisionRef.current !== revision) return;
                        startTransition(() => setProcedureSearchTextById(new Map(indexEntries)));
                    });
            })();
        });

        return () => {
            cancelled = true;
            cancelScheduledWork();
        };
    }, [
        filteredCategories,
        pricingDoctorById,
        resolveCategoryLabel,
        resolveProcedureLabel,
        resolveSubcategoryLabel,
        t,
        priceWorker,
    ]);

    const searchFilteredCategories = useMemo<UnifiedCategory[]>(() => {
        if (deferredSearchTokens.length === 0) return filteredCategories;
        // Worker index not yet ready — show all results rather than an empty list.
        if (procedureSearchTextById.size === 0) return filteredCategories;

        return filteredCategories
            .map((category) => ({
                ...category,
                procedures: category.procedures.filter((procedure) => {
                    if (
                        matchesNormalizedSearchText(
                            deferredSearchTokens,
                            procedureSearchTextById.get(procedure.id) ?? ''
                        )
                    ) {
                        return true;
                    }

                    return decisionProblemSearchEntries.some(
                        ({ problem, searchText }) =>
                            isProcedureMatchForDecisionProblem(problem, {
                                id: procedure.id,
                                name: procedure.name,
                                slug: procedure.slug,
                            }) && matchesNormalizedSearchText(deferredSearchTokens, searchText)
                    );
                }),
            }))
            .filter((category) => category.procedures.length > 0);
    }, [
        decisionProblemSearchEntries,
        deferredSearchTokens,
        filteredCategories,
        procedureSearchTextById,
    ]);

    /*
     * Preserve backend curation order from price manager drag-and-drop.
     * Backend already returns categories + entries sorted by managed order_index/display_order.
     */
    const sortedFilteredCategories = searchFilteredCategories;

    /**
     * Preserve category + subcategory ordering (groups first, then procedures in each group).
     */
    const flatPriceListRows = useMemo<PriceListRow[]>(() => {
        const fallbackLabel = t('pricing.otherProcedures', 'Other procedures');

        const categoriesWithSubcategoryOrdering = sortedFilteredCategories.map((category) => {
            const grouped = groupProceduresBySubcategory(
                category.procedures,
                fallbackLabel,
                activeLang,
                resolveSubcategoryLabel
            );

            return {
                ...category,
                procedures: grouped.flatMap((group) => group.procedures),
            };
        });

        return flattenCategoriesToRows(categoriesWithSubcategoryOrdering);
    }, [sortedFilteredCategories, t, activeLang, resolveSubcategoryLabel]);
    const localizedFlatPriceListRows = useMemo<PriceListRow[]>(
        () =>
            flatPriceListRows.map((row) => ({
                ...row,
                name: resolveProcedureLabel(row),
                subcategory: row.subcategory
                    ? resolveSubcategoryLabel(row, row.subcategory)
                    : row.subcategory,
            })),
        [flatPriceListRows, resolveProcedureLabel, resolveSubcategoryLabel]
    );

    const selectedDoctor = useMemo(
        () => pricingDoctors.find((doctor) => doctor.id === selectedDoctorId) ?? null,
        [pricingDoctors, selectedDoctorId]
    );

    const filterChips = useMemo<PriceListFilterChip[]>(() => {
        const chips: PriceListFilterChip[] = [];

        if (selectedDoctor) {
            chips.push({
                id: `doctor-${selectedDoctor.id}`,
                category: t('pricing.filterChip.doctorCategory', 'Doctor'),
                value: selectedDoctor.name,
                detail: selectedDoctor.specialization ?? selectedDoctor.title ?? undefined,
                doctor: selectedDoctor,
                removeAriaLabel: t('pricing.filterChip.removeAria', {
                    defaultValue: 'Remove filter: {label}',
                    label: selectedDoctor.name,
                }),
                onRemove: () => setSelectedDoctorId(null),
            });
        }

        const trimmedSearch = searchQuery.trim();
        if (trimmedSearch.length > 0) {
            chips.push({
                id: 'search',
                category: t('pricing.filterChip.searchCategory', 'Search'),
                value: trimmedSearch,
                removeAriaLabel: t('pricing.filterChip.removeAria', {
                    defaultValue: 'Remove filter: {label}',
                    label: trimmedSearch,
                }),
                onRemove: () => setSearchQuery(''),
            });
        }

        return chips;
    }, [selectedDoctor, searchQuery, t]);

    const totalProcedures = useMemo(
        () => sortedFilteredCategories.reduce((sum, c) => sum + c.procedures.length, 0),
        [sortedFilteredCategories]
    );

    const usingFallbackCurrency =
        selectedCurrency !== 'PLN' && (priceListMeta?.fallbackApplied ?? false);

    const rateSourceLabel = useMemo(() => {
        if (selectedCurrency === 'PLN') return null;
        if (!priceListMeta) {
            return t('pricing.rateSourceUnavailable');
        }
        if (
            priceListMeta.effectiveCurrency &&
            priceListMeta.effectiveCurrency !== selectedCurrency
        ) {
            return t('pricing.servedInCurrency', {
                defaultValue:
                    'Indicative prices in {{currency}}; conversion unavailable for selection.',
                currency: priceListMeta.effectiveCurrency,
            });
        }
        if (priceListMeta.ratesStale) {
            return t('pricing.ratesMayBeStale', {
                defaultValue: 'Exchange rates may be from a previous business day.',
            });
        }
        if (!priceListMeta.rateSource) {
            return t('pricing.rateSourceUnavailable');
        }
        const dateSuffix = priceListMeta.ratesFetchedAt
            ? ` ${priceListMeta.ratesFetchedAt.slice(0, 10)}`
            : '';
        return `${priceListMeta.rateSource}${dateSuffix}`;
    }, [selectedCurrency, priceListMeta, t]);

    useEffect(() => {
        if (!hasHydrated || !priceListMeta) return;
        if (
            selectedCurrency !== 'PLN' &&
            priceListMeta.effectiveCurrency &&
            priceListMeta.effectiveCurrency !== selectedCurrency
        ) {
            logger.warn('Price list RSC data uses different currency than requested', {
                requestedCurrency: selectedCurrency,
                effectiveCurrency: priceListMeta.effectiveCurrency,
            });
        }
    }, [hasHydrated, priceListMeta, selectedCurrency]);
    const effectiveDisplayCurrency = selectedCurrency;

    const error = priceListError
        ? t('pricing.loadError', 'Nie udalo sie zaladowac cennika. Sprobuj ponownie za chwile.')
        : null;

    useEffect(() => {
        if (error)
            logger.error('Unified price list request failed', {
                error: new Error(error),
                selectedCurrency,
                activeLang,
            });
    }, [error, selectedCurrency, activeLang]);
    const isLoading =
        isBootstrappingInitialLoad ||
        (prices.length === 0 && (priceListFetching || doctorsFetching));

    useEffect(() => {
        if (isLoading) {
            markComponentSkeleton('unified-price-list');
            return;
        }

        markComponentReveal('unified-price-list');
    }, [isLoading]);
    const clearInteractiveFilters = useCallback(() => {
        clearFilters();
    }, [clearFilters]);

    useEffect(() => {
        const trimmed = deferredSearchQuery.trim();
        if (!trimmed || !hasHydrated) {
            return;
        }
        trackPriceListSearchDeferred(trimmed, totalProcedures);
    }, [deferredSearchQuery, totalProcedures, hasHydrated]);

    useEffect(() => {
        if (!hasHydrated) {
            return;
        }
        if (!didTrackInitialCurrencyRef.current) {
            didTrackInitialCurrencyRef.current = true;
            return;
        }
        trackPriceListFilterChangeDeferred('currency', selectedCurrency);
    }, [selectedCurrency, hasHydrated]);

    useEffect(() => {
        if (!hasHydrated) {
            return;
        }
        if (!didTrackInitialDoctorRef.current) {
            didTrackInitialDoctorRef.current = true;
            return;
        }
        trackPriceListFilterChangeDeferred(
            'doctor',
            selectedDoctorId == null ? 'all' : String(selectedDoctorId)
        );
    }, [selectedDoctorId, hasHydrated]);

    const handleConsultationCtaClick = useCallback(() => {
        trackPriceListConsultationCtaDeferred('pricing-header');
    }, []);

    /* ------------------------------------------------------------------ */
    /*  Render                                                              */
    /* ------------------------------------------------------------------ */

    /* Hydration skeleton */
    if (!hasHydrated) {
        return <PriceListHydrationSkeleton />;
    }

    return (
        <section id="unified-price-list" className="py-6 bg-transparent relative">
            <div className="max-w-[1120px] mx-auto px-4 sm:px-6 lg:px-10">
                {/* ─── Intro Section ─── */}
                <PriceListIntroSection
                    t={t}
                    initialSectionBackgroundUrl={initialSectionBackgroundUrl}
                />

                <div
                    className={PRICELIST_CONTENT_SHELL_CLASS}
                    style={{ fontFamily: procedureDisplayFontFamily }}
                >
                    <PriceListInteractivePanel
                        pricingDoctors={pricingDoctors}
                        selectedCurrency={selectedCurrency}
                        displayCurrency={effectiveDisplayCurrency}
                        selectedDoctorId={selectedDoctorId}
                        rateSourceLabel={rateSourceLabel}
                        usingFallbackCurrency={usingFallbackCurrency}
                        searchQuery={searchQuery}
                        priceListFetching={priceListFetching}
                        totalProcedures={totalProcedures}
                        activeLang={activeLang}
                        filterChips={filterChips}
                        t={t}
                        onSearchChange={setSearchQuery}
                        onCurrencyChange={handleCurrencyChange}
                        onDoctorSelect={setSelectedDoctorId}
                        onClearFilters={clearInteractiveFilters}
                        onConsultationCtaClick={handleConsultationCtaClick}
                        isLoading={isLoading}
                        error={error}
                        liveUpdateNoticeVisible={liveUpdateNoticeVisible}
                        prices={prices}
                        currencySwitchInFlight={currencySwitchInFlight}
                        exchangeRates={exchangeRates}
                        listReady={listReady}
                        selectedDoctorName={selectedDoctor?.name}
                        flatPriceListRows={localizedFlatPriceListRows}
                        resultsMotionKey={
                            derivePriceListFilterState({
                                searchQuery,
                                selectedDoctorId,
                                decisionProblemId: null,
                            }).signature
                        }
                        resolveCategoryLabel={resolveCategoryLabel}
                    />

                    <DeferredPriceListFootnotes
                        isLoading={isLoading}
                        totalProcedures={totalProcedures}
                        t={t}
                        animConfig={animConfig}
                        procedureAndCategoryNameFontFamily={procedureAndCategoryNameFontFamily}
                        procedureDisplayFontFamily={procedureDisplayFontFamily}
                    />
                </div>
            </div>
        </section>
    );
}

export default function UnifiedPriceList(props: UnifiedPriceListProps) {
    return <UnifiedPriceListClientIsland {...props} />;
}
