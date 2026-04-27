'use client';

import {
    memo,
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
import Image from 'next/image';
import dynamic from 'next/dynamic';
import type { PricingDoctor, PriceCategory, PriceListMeta } from '@/services/api';
import { updateCurrencyPreferenceAction } from '@/app/[locale]/(marketing)/cennik/actions';
import type { ProcedureCategory as DbProcedureCategory } from '@/services/adminApi';
import { logger } from '@/lib/client-logger';
import PriceOverview from './pricing/PriceOverview';
import { PriceListHydrationSkeleton } from './pricing/PriceListHydrationSkeleton';
import { PriceListIntroSection } from './pricing/PriceListIntroSection';
import { groupProceduresBySubcategory, type UnifiedCategory } from './pricing/categoryGrouping';
import { flattenCategoriesToRows, type PriceListRow } from './pricing/priceListViewModel';
import { deriveScopeBadge } from './pricing/priceScopeHeuristics';
import { dedupeDoctorsForDisplay, sortDoctorsForDisplay } from './pricing/doctorDisplayOrdering';
import type { PriceTagScopeBadge } from './pricing/PriceTag';
import {
    derivePriceListFilterState,
    usePriceListFilterUrlSync,
    type PriceListFilterChip,
} from './pricing/priceListFilters';
import {
    detectPreferredCurrencyFromBrowser,
    normalizeDisplayCurrency,
    formatCurrencyValue,
    type DisplayCurrency,
} from '@/lib/currency';
import { ChevronRightIcon, UserIcon } from './pricing/PriceListIcons';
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
    ProcedureAdditionalFields,
    extractProcedureSupplementaryFields,
} from './pricing/ProcedureAdditionalFields';
import {
    getAllDecisionProblemSearchEntries,
    isProcedureMatchForDecisionProblem,
} from './pricing/decisionHelperSearch';
import { localizeSupplementaryContent } from './pricing/supplementaryLocalization';
import {
    shouldRscRefreshOnCurrencyParamSnapshotChange,
    snapshotCurrencySearchParam,
} from '@/lib/cennikCurrencySync';
import { useCennikFiltersStore, cennikFiltersSelectors } from '@/stores/cennikFiltersStore';
import {
    useCennikViewPreferencesStore,
    useCennikSearchExpansionStore,
    cennikViewPreferencesSelectors,
    cennikSearchExpansionSelectors,
} from '@/stores/cennikViewPreferencesStore';
import { useCennikLiveStore, cennikLiveSelectors } from '@/stores/cennikLiveStore';
import { useCennikUiStore, cennikUiSelectors } from '@/stores/cennikUiStore';
import { shallow } from 'zustand/shallow';
import {
    runChunked,
    scheduleBackgroundTask,
} from '@/lib/performance/mainThreadScheduler';

const PhysicianComparison = dynamic(() => import('./pricing/PhysicianComparison'), {
    ssr: false,
    loading: () => null,
});

const PriceListFootnotes = dynamic(() => import('./pricing/PriceListFootnotes'), {
    ssr: false,
    loading: () => null,
});

const PriceListInteractivePanel = dynamic(
    () => import('./pricing/PriceListInteractivePanel').then((mod) => mod.PriceListInteractivePanel),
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

function trackPriceListFilterChangeDeferred(filterType: 'doctor' | 'currency', value: string): void {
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

function buildNormalizedSearchText(candidates: Iterable<string | number | null | undefined>): string {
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

function stripFromPrefix(
    value: string,
    t: (key: string, defaultOrOpts?: string | Record<string, unknown>) => string
): string {
    const candidates = new Set<string>([
        (t('pricing.fromPrefix', 'od') || 'od').toLowerCase(),
        'od',
        'from',
    ]);
    const trimmed = value.trim();
    const firstToken = trimmed.split(/\s+/)[0]?.toLowerCase() ?? '';
    if (candidates.has(firstToken)) {
        return trimmed.slice(firstToken.length).trimStart();
    }
    return trimmed;
}

function hasFromPriceFlag(additionalFields: Record<string, string> | null | undefined): boolean {
    if (!additionalFields) return false;
    const raw = additionalFields.show_from_price ?? additionalFields.showFromPrice;
    if (typeof raw !== 'string') return false;
    const normalized = raw.trim().toLocaleLowerCase('pl-PL');
    return ['1', 'true', 'yes', 'on', 'from'].includes(normalized);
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
/*  Sub-components                                                      */
/* ------------------------------------------------------------------ */

function DoctorAvatar({
    name,
    imageUrl,
    size = 28,
}: {
    name: string;
    imageUrl?: string | null;
    size?: number;
}) {
    if (imageUrl) {
        return (
            <div
                className="rounded-full overflow-hidden shrink-0"
                style={{
                    width: size,
                    height: size,
                    boxShadow: '0 0 0 2px rgba(174,145,157,0.35), 0 0 0 1px rgba(119,82,98,0.15)',
                }}
            >
                <Image
                    src={imageUrl}
                    alt={name}
                    width={size}
                    height={size}
                    className="object-cover w-full h-full"
                />
            </div>
        );
    }
    return (
        <div
            className="rounded-full flex items-center justify-center shrink-0"
            style={{
                width: size,
                height: size,
                background: 'linear-gradient(135deg,#f5ede4 0%,#efe4da 100%)',
                boxShadow: '0 0 0 1.5px rgba(119,82,98,0.18)',
            }}
        >
            <UserIcon
                className="text-[#775262]"
                style={{ width: size * 0.48, height: size * 0.48 }}
            />
        </div>
    );
}

function DoctorMiniature({ name, imageUrl }: { name: string; imageUrl?: string | null }) {
    return (
        <div
            className="inline-flex min-w-0 max-w-full items-center gap-2 rounded-[1.15rem] px-2.5 py-2 sm:px-3"
            style={{
                background:
                    'linear-gradient(145deg,rgba(255,253,250,0.88) 0%,rgba(245,237,228,0.72) 100%)',
                border: '1px solid rgba(174,145,157,0.22)',
                boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.72)',
            }}
        >
            <DoctorAvatar name={name} imageUrl={imageUrl} size={28} />
            <span
                className="min-w-0 text-[14px] font-semibold leading-[1.2rem] text-[#3F212E] sm:text-[15px] sm:leading-snug"
                style={{
                    fontFamily: procedureDisplayFontFamily,
                    overflowWrap: 'anywhere',
                }}
            >
                {name}
            </span>
        </div>
    );
}

/* ------------------------------------------------------------------ */
/*  Procedure Row                                                       */
/* ------------------------------------------------------------------ */

interface ProcedureRowProps {
    procedure: UnifiedProcedureRow;
    allDoctors: PricingDoctor[];
    t: (key: string, defaultOrOpts?: string | Record<string, unknown>) => string;
    resolveProcedureLabel: (procedure: Pick<UnifiedProcedureRow, 'slug' | 'name'>) => string;
    procIndex: number;
    selectedCurrency: DisplayCurrency;
    animConfig: PricelistAnimationConfig;
}

const ProcedureRow = memo(function ProcedureRow({
    procedure,
    allDoctors,
    t,
    resolveProcedureLabel,
    procIndex,
    selectedCurrency,
    animConfig,
}: ProcedureRowProps) {
    const [expanded, setExpanded] = useState(false);
    const supplementaryFields = extractProcedureSupplementaryFields(procedure.additionalFields);
    const hasSupplementaryFields =
        Boolean(supplementaryFields.priceIncludes) ||
        Boolean(supplementaryFields.additionalCostNote);
    const namedDoctors = sortDoctorsForDisplay(
        dedupeDoctorsForDisplay(procedure.doctorPrices.filter((d) => d.staffName.length > 0))
    );
    const doctorProfiles = namedDoctors.map((doctorPrice, index) => ({
        doctorPrice,
        profile: allDoctors.find((doctor) => doctor.id === doctorPrice.staffId),
        key: `${procedure.id}-${doctorPrice.staffId ?? 'no-staff-id'}-${doctorPrice.staffName}-${index}`,
    }));
    const hasExpandableContent = namedDoctors.length > 0 || hasSupplementaryFields;
    const hasMultipleDoctors = namedDoctors.length > 1;
    const forceFromIndicator = hasFromPriceFlag(procedure.additionalFields);
    const procedureDisplayName = resolveProcedureLabel(procedure);

    /* ── Pricing psychology: derive From + Range ──────────────── */
    // Keep "From" tied to the lowest physician price, independent from avatar ordering.
    const fromPrice = (() => {
        if (namedDoctors.length > 0) {
            const lowestDoctor = namedDoctors.reduce((lowest, current) =>
                current.pricePln < lowest.pricePln ? current : lowest
            );
            return stripFromPrefix(
                formatCurrencyValue(lowestDoctor.priceRangeMin, selectedCurrency),
                t
            );
        }
        if (procedure.priceRangeMin != null)
            return stripFromPrefix(
                formatCurrencyValue(procedure.priceRangeMin, selectedCurrency),
                t
            );
        return stripFromPrefix(procedure.displayPrice, t);
    })();

    const priceLabel = forceFromIndicator
        ? (t('pricing.fromPrefix', 'od') || 'od').toLocaleUpperCase('pl-PL')
        : '';

    /* Derive an auto scope badge unless the backend explicitly set one.
       The heuristic stays in sync with the List view via the shared
       `priceScopeHeuristics.ts` module so both surfaces surface the
       same tier for a given procedure. */
    const scopeBadges: PriceTagScopeBadge[] = (() => {
        const { variant } = deriveScopeBadge(procedure, {
            rankingBonus: Math.max(0, 25 - procIndex * 3),
        });
        return variant ? [{ variant }] : [];
    })();

    const toggleExpand = () => setExpanded((p) => !p);

    return (
        <div className="group/proc relative" style={animConfig.gpuStyle}>
            {/* Row container */}
            <div className="relative flex items-start gap-2 sm:gap-3">
                {/* Expand chevron */}
                {hasExpandableContent ? (
                    <button
                        type="button"
                        onClick={toggleExpand}
                        className="shrink-0 mt-4 flex h-9 w-9 items-center justify-center rounded-xl transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#775262]/30 sm:h-8 sm:w-8"
                        style={{ color: expanded ? '#775262' : '#AE919D' }}
                        aria-label={
                            expanded
                                ? t('unifiedPricing.collapse', 'Collapse')
                                : t('unifiedPricing.expand', 'Expand')
                        }
                        aria-expanded={expanded}
                    >
                        <span
                            style={{
                                transform: expanded ? 'rotate(90deg)' : 'rotate(0deg)',
                                transition: 'transform 200ms ease-in-out',
                            }}
                        >
                            <ChevronRightIcon className="w-4 h-4" />
                        </span>
                    </button>
                ) : (
                    <div className="shrink-0 mt-4 w-9 sm:w-8" aria-hidden />
                )}

                {/* Procedure content card */}
                <div
                    className="relative min-w-0 flex-1 overflow-hidden rounded-[1.75rem] border px-3.5 py-4 text-left transition-all duration-300 sm:px-5 sm:py-5 lg:px-6"
                    style={{
                        background: expanded
                            ? 'linear-gradient(145deg,rgba(250,248,245,0.92) 0%,rgba(245,237,228,0.74) 100%)'
                            : 'linear-gradient(145deg,rgba(255,253,250,0.78) 0%,rgba(250,248,245,0.58) 100%)',
                        borderColor: expanded ? 'rgba(119,82,98,0.18)' : 'rgba(174,145,157,0.22)',
                        boxShadow: expanded
                            ? '0 8px 24px -12px rgba(63,33,46,0.14), inset 0 1px 0 rgba(255,255,255,0.74)'
                            : '0 4px 16px -12px rgba(63,33,46,0.10), inset 0 1px 0 rgba(255,255,255,0.62)',
                    }}
                    aria-label={`${procedureDisplayName} — ${fromPrice}`}
                >
                    {/* Hover wash */}
                    <div
                        className="absolute inset-0 rounded-[1.75rem] opacity-0 group-hover/proc:opacity-100 transition-opacity duration-300 pointer-events-none"
                        style={{
                            background:
                                'linear-gradient(110deg,rgba(250,248,245,0.7) 0%,rgba(240,232,223,0.45) 50%,rgba(245,237,228,0.3) 100%)',
                        }}
                    />

                    <div className="relative z-10 grid gap-3 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-start lg:gap-4">
                        {/* ── 1. Header section ──────────────────── */}
                        <div className="min-w-0">
                            <span
                                className="block text-[1.1rem] font-extrabold leading-snug tracking-[-0.02em] text-[#3F212E] min-[390px]:text-[1.18rem] sm:text-[1.3rem] lg:text-[1.44rem]"
                                style={{ fontFamily: procedureAndCategoryNameFontFamily }}
                            >
                                {procedureDisplayName}
                            </span>

                            {/* Doctor avatar stack */}
                            {namedDoctors.length > 0 && (
                                <div className="mt-4">
                                    <div
                                        className="flex flex-wrap gap-2.5"
                                        aria-label={t(
                                            'unifiedPricing.compareByPhysician',
                                            'Compare prices by physician'
                                        )}
                                    >
                                        {doctorProfiles.map(({ doctorPrice, profile, key }) => (
                                            <DoctorMiniature
                                                key={key}
                                                name={doctorPrice.staffName}
                                                imageUrl={profile?.image_url}
                                            />
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* ── 2. Price Overview (HIGH PRIORITY) ──── */}
                        <div className="relative z-10 w-full max-w-[176px] justify-self-end min-[390px]:max-w-[208px] sm:max-w-[248px] lg:w-[272px] lg:max-w-[272px]">
                            <PriceOverview
                                fromPrice={fromPrice}
                                priceLabel={priceLabel}
                                forceFromIndicator={forceFromIndicator}
                                hasMultipleDoctors={hasMultipleDoctors}
                                hasExpandableContent={hasExpandableContent}
                                expanded={expanded}
                                onToggle={toggleExpand}
                                t={t}
                                scopeBadges={scopeBadges}
                                tooltipCopy={null}
                            />
                        </div>
                    </div>
                </div>
            </div>

            {/* ── Expanded details panel ─────────────────────────── */}
            {expanded && hasExpandableContent ? (
                <div className="overflow-hidden">
                    <div
                        className="ml-1 sm:ml-8 mr-1 mb-4 mt-1 rounded-2xl overflow-hidden amc-glass relative"
                        style={{
                            background:
                                'linear-gradient(145deg,rgba(250,248,245,0.85) 0%,rgba(245,237,228,0.75) 100%)',
                            border: '1px solid rgba(174,145,157,0.28)',
                            boxShadow:
                                '0 4px 20px -6px rgba(63,33,46,0.10), inset 0 1px 0 rgba(255,255,255,0.65)',
                        }}
                    >
                        {/* 3. Physician comparison */}
                        {namedDoctors.length > 0 && (
                            <PhysicianComparison
                                namedDoctors={namedDoctors}
                                allDoctors={allDoctors}
                                procedureId={procedure.id}
                                selectedCurrency={selectedCurrency}
                                t={t}
                            />
                        )}
                        {hasSupplementaryFields && (
                            <div
                                className="px-3.5 pb-3.5 pt-2.5 sm:px-5 sm:pb-5 sm:pt-3"
                                style={{
                                    borderTop:
                                        namedDoctors.length > 0
                                            ? '1px solid rgba(174,145,157,0.16)'
                                            : 'none',
                                }}
                            >
                                <ProcedureAdditionalFields
                                    additionalFields={procedure.additionalFields}
                                    priceIncludesLabel={t(
                                        'unifiedPricing.priceIncludes',
                                        'Price includes'
                                    )}
                                    additionalCostNoteLabel={t(
                                        'pricing.additionalCostNoteLabel',
                                        'Additional costs'
                                    )}
                                    sectionAriaLabel={t(
                                        'pricing.procedurePricingDetailsAria',
                                        'Procedure pricing details'
                                    )}
                                    transformValue={(value) =>
                                        localizeSupplementaryContent(value, t)
                                    }
                                />
                            </div>
                        )}
                    </div>
                </div>
            ) : null}
        </div>
    );
}, (prev, next) =>
    prev.procedure === next.procedure &&
    prev.selectedCurrency === next.selectedCurrency &&
    prev.procIndex === next.procIndex &&
    prev.resolveProcedureLabel === next.resolveProcedureLabel &&
    prev.t === next.t &&
    prev.allDoctors === next.allDoctors
);

/* ------------------------------------------------------------------ */
/*  Category list — see `./pricing/CategoryList.tsx` (extracted)        */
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
    const {
        hasHydrated,
        setHasHydrated,
        currencySwitchInFlight,
        setCurrencySwitchInFlight,
        listReady,
        setListReady,
    } = useCennikUiStore(
        (state) => ({
            hasHydrated: cennikUiSelectors.hasHydrated(state),
            setHasHydrated: cennikUiSelectors.setHasHydrated(state),
            currencySwitchInFlight: cennikUiSelectors.currencySwitchInFlight(state),
            setCurrencySwitchInFlight: cennikUiSelectors.setCurrencySwitchInFlight(state),
            listReady: cennikUiSelectors.listReady(state),
            setListReady: cennikUiSelectors.setListReady(state),
        }),
        shallow
    );

    const [selectedCurrency, setSelectedCurrency] = useState<DisplayCurrency>('PLN');

    const { searchQuery, setSearchQuery } = useCennikFiltersStore(
        (state) => ({
            searchQuery: cennikFiltersSelectors.searchQuery(state),
            setSearchQuery: cennikFiltersSelectors.setSearchQuery(state),
        }),
        shallow
    );
    const [allExpanded] = useState(false);
    const {
        selectedDoctorId,
        setSelectedDoctorId,
        selectedCategoryKey,
        setSelectedCategoryKey,
        selectedSubcategoryKey,
        setSelectedSubcategoryKey,
        clearFilters,
    } = useCennikFiltersStore(
        (state) => ({
            selectedDoctorId: cennikFiltersSelectors.selectedDoctorId(state),
            setSelectedDoctorId: cennikFiltersSelectors.setSelectedDoctorId(state),
            selectedCategoryKey: cennikFiltersSelectors.selectedCategoryKey(state),
            setSelectedCategoryKey: cennikFiltersSelectors.setSelectedCategoryKey(state),
            selectedSubcategoryKey: cennikFiltersSelectors.selectedSubcategoryKey(state),
            setSelectedSubcategoryKey: cennikFiltersSelectors.setSelectedSubcategoryKey(state),
            clearFilters: cennikFiltersSelectors.clearFilters(state),
        }),
        shallow
    );

    const { priceListView, setPriceListView } = useCennikViewPreferencesStore(
        (state) => ({
            priceListView: cennikViewPreferencesSelectors.priceListView(state),
            setPriceListView: cennikViewPreferencesSelectors.setPriceListView(state),
        }),
        shallow
    );

    const { liveUpdateNoticeVisible, showLiveUpdateNotice, hideLiveUpdateNotice } =
        useCennikLiveStore(
            (state) => ({
                liveUpdateNoticeVisible: cennikLiveSelectors.liveUpdateNoticeVisible(state),
                showLiveUpdateNotice: cennikLiveSelectors.showLiveUpdateNotice(state),
                hideLiveUpdateNotice: cennikLiveSelectors.hideLiveUpdateNotice(state),
            }),
            shallow
        );

    const {
        expandedSearchSubcategoryKeys,
        setExpandedSearchSubcategoryKeys,
        toggleSearchSubcategoryKey,
        syncExpandedSearchSubcategoryKeys,
    } = useCennikSearchExpansionStore(
        (state) => ({
            expandedSearchSubcategoryKeys:
                cennikSearchExpansionSelectors.expandedSearchSubcategoryKeys(state),
            setExpandedSearchSubcategoryKeys:
                cennikSearchExpansionSelectors.setExpandedSearchSubcategoryKeys(state),
            toggleSearchSubcategoryKey:
                cennikSearchExpansionSelectors.toggleSearchSubcategoryKey(state),
            syncExpandedSearchSubcategoryKeys:
                cennikSearchExpansionSelectors.syncExpandedSearchSubcategoryKeys(state),
        }),
        shallow
    );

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
    }, [
        currencySearchParam,
        hasHydrated,
        router,
        startRefreshTransition,
        currencySwitchInFlight,
    ]);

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
        } catch (error) {
            logger.warn('Live price-list refetch failed', { error });
        } finally {
            window.setTimeout(() => {
                hideLiveUpdateNotice();
            }, 3000);
        }
    }, [hideLiveUpdateNotice, router, showLiveUpdateNotice, startRefreshTransition]);

    const onPriceListUpdated = useCallback(() => {
        void handleLivePriceListUpdate();
    }, [handleLivePriceListUpdate]);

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

    const categoryOptions = useMemo(() => {
        return doctorFilteredCategories.map((category) => ({
            key: category.category,
            label: t(
                `pricing.categoryLabels.${toCategoryTranslationKey(category.category)}`,
                category.category
            ),
        }));
    }, [doctorFilteredCategories, t]);

    const resolveSubcategoryLabel = useCallback(
        (procedure: UnifiedProcedureRow, fallbackLabel: string) => {
            const sourceLabel =
                procedure.subcategoryCanonical?.trim() || procedure.subcategory?.trim() || '';
            if (!sourceLabel) return fallbackLabel;

            const translationKey = toSubcategoryTranslationKey(sourceLabel);
            if (!translationKey) return fallbackLabel;

            return t(`pricing.subcategoryLabels.${translationKey}`, fallbackLabel);
        },
        [t]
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

    const subcategoryOptions = useMemo(() => {
        const visibleCategories = selectedCategoryKey
            ? doctorFilteredCategories.filter(
                  (category) => category.category === selectedCategoryKey
              )
            : doctorFilteredCategories;

        const fallbackLabel = t('pricing.otherProcedures', 'Other procedures');
        const optionsMap = new Map<string, string>();

        visibleCategories.forEach((category) => {
            groupProceduresBySubcategory(
                category.procedures,
                fallbackLabel,
                activeLang,
                resolveSubcategoryLabel
            ).forEach((group) => {
                optionsMap.set(group.key, group.label);
            });
        });

        return [...optionsMap.entries()].map(([key, label]) => ({ key, label }));
    }, [doctorFilteredCategories, selectedCategoryKey, t, activeLang, resolveSubcategoryLabel]);

    useEffect(() => {
        if (!selectedCategoryKey) return;
        const stillAvailable = categoryOptions.some(
            (category) => category.key === selectedCategoryKey
        );
        if (!stillAvailable) {
            setSelectedCategoryKey(null);
        }
    }, [categoryOptions, selectedCategoryKey]);

    useEffect(() => {
        if (!selectedSubcategoryKey) return;
        const stillAvailable = subcategoryOptions.some(
            (subcategory) => subcategory.key === selectedSubcategoryKey
        );
        if (!stillAvailable) {
            setSelectedSubcategoryKey(null);
        }
    }, [subcategoryOptions, selectedSubcategoryKey]);

    const categoryFilteredCategories = useMemo<UnifiedCategory[]>(() => {
        if (!selectedCategoryKey) return doctorFilteredCategories;
        return doctorFilteredCategories.filter(
            (category) => category.category === selectedCategoryKey
        );
    }, [doctorFilteredCategories, selectedCategoryKey]);

    const deferredSearchTokens = useMemo(
        () => buildSearchTokens(deferredSearchQuery),
        [deferredSearchQuery]
    );

    const filteredCategories = useMemo<UnifiedCategory[]>(() => {
        if (!selectedSubcategoryKey) return categoryFilteredCategories;
        const fallbackLabel = t('pricing.otherProcedures', 'Other procedures');

        return categoryFilteredCategories
            .map((category) => {
                const matchingProcedureIds = new Set(
                    groupProceduresBySubcategory(
                        category.procedures,
                        fallbackLabel,
                        activeLang,
                        resolveSubcategoryLabel
                    )
                        .find((group) => group.key === selectedSubcategoryKey)
                        ?.procedures.map((procedure) => procedure.id) ?? []
                );

                return {
                    ...category,
                    procedures: category.procedures.filter((procedure) =>
                        matchingProcedureIds.has(procedure.id)
                    ),
                };
            })
            .filter((category) => category.procedures.length > 0);
    }, [
        categoryFilteredCategories,
        selectedSubcategoryKey,
        t,
        activeLang,
        resolveSubcategoryLabel,
    ]);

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

                    return decisionProblemSearchEntries.some(({ problem, searchText }) =>
                        isProcedureMatchForDecisionProblem(problem, {
                            id: procedure.id,
                            name: procedure.name,
                            slug: procedure.slug,
                        }) &&
                        matchesNormalizedSearchText(deferredSearchTokens, searchText)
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
     * List view: preserve the same category + subcategory ordering pipeline
     * as the card view (subcategory groups first, then procedures inside each group).
     */
    const flatPriceListRows = useMemo<PriceListRow[]>(() => {
        const fallbackLabel = t('pricing.otherProcedures', 'Other procedures');

        const categoriesWithCardOrdering = sortedFilteredCategories.map((category) => {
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

        return flattenCategoriesToRows(categoriesWithCardOrdering);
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

        if (selectedCategoryKey) {
            const categoryLabel =
                categoryOptions.find((category) => category.key === selectedCategoryKey)?.label ??
                selectedCategoryKey;
            chips.push({
                id: `category-${selectedCategoryKey}`,
                category: t('pricing.categoryFilterLabel', 'Category'),
                value: categoryLabel,
                removeAriaLabel: t('pricing.filterChip.removeAria', {
                    defaultValue: 'Remove filter: {label}',
                    label: categoryLabel,
                }),
                onRemove: () => {
                    setSelectedCategoryKey(null);
                    setSelectedSubcategoryKey(null);
                },
            });
        }

        if (selectedSubcategoryKey) {
            const subcategoryLabel =
                subcategoryOptions.find((subcategory) => subcategory.key === selectedSubcategoryKey)
                    ?.label ?? selectedSubcategoryKey;
            chips.push({
                id: `subcategory-${selectedSubcategoryKey}`,
                category: t('pricing.subcategoryFilterLabel', 'Subcategory'),
                value: subcategoryLabel,
                removeAriaLabel: t('pricing.filterChip.removeAria', {
                    defaultValue: 'Remove filter: {label}',
                    label: subcategoryLabel,
                }),
                onRemove: () => setSelectedSubcategoryKey(null),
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
    }, [
        selectedDoctor,
        selectedCategoryKey,
        selectedSubcategoryKey,
        categoryOptions,
        subcategoryOptions,
        searchQuery,
        t,
    ]);

    const totalProcedures = useMemo(
        () => sortedFilteredCategories.reduce((sum, c) => sum + c.procedures.length, 0),
        [sortedFilteredCategories]
    );

    const isSearchActive = deferredSearchTokens.length > 0;

    const flatSearchResults = useMemo(() => {
        if (!isSearchActive) return [];
        return sortedFilteredCategories.flatMap((cat) => cat.procedures);
    }, [isSearchActive, sortedFilteredCategories]);
    const groupedSearchResults = useMemo(
        () =>
            groupProceduresBySubcategory(
                flatSearchResults,
                t('pricing.otherProcedures', 'Other procedures'),
                activeLang,
                resolveSubcategoryLabel
            ),
        [activeLang, flatSearchResults, t, resolveSubcategoryLabel]
    );
    const searchSubcategoryKeys = useMemo(
        () => groupedSearchResults.map((group) => group.key),
        [groupedSearchResults]
    );

    useEffect(() => {
        syncExpandedSearchSubcategoryKeys(searchSubcategoryKeys);
    }, [searchSubcategoryKeys, syncExpandedSearchSubcategoryKeys]);

    const toggleSearchSubcategory = useCallback(
        (groupKey: string) => {
            toggleSearchSubcategoryKey(groupKey);
        },
        [toggleSearchSubcategoryKey]
    );
    const areAllSearchSubcategoriesExpanded =
        groupedSearchResults.length > 0 &&
        groupedSearchResults.every((group) => expandedSearchSubcategoryKeys.includes(group.key));

    const toggleAllSearchSubcategories = useCallback(() => {
        setExpandedSearchSubcategoryKeys(
            areAllSearchSubcategoriesExpanded ? [] : groupedSearchResults.map((group) => group.key)
        );
    }, [areAllSearchSubcategoriesExpanded, groupedSearchResults, setExpandedSearchSubcategoryKeys]);

    const usingFallbackCurrency =
        selectedCurrency !== 'PLN' && (priceListMeta?.fallbackApplied ?? false);

    const rateSourceLabel = useMemo(() => {
        if (selectedCurrency === 'PLN') return null;
        if (!priceListMeta) {
            return t('pricing.rateSourceUnavailable');
        }
        if (priceListMeta.effectiveCurrency && priceListMeta.effectiveCurrency !== selectedCurrency) {
            return t('pricing.servedInCurrency', {
                defaultValue: 'Indicative prices in {{currency}}; conversion unavailable for selection.',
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

    const renderProcedureRow = useCallback(
        ({
            procedure,
            catIndex: _catIndex,
            procIndex,
        }: {
            procedure: UnifiedProcedureRow;
            catIndex: number;
            procIndex: number;
        }) => (
            <ProcedureRow
                procedure={procedure}
                allDoctors={pricingDoctors}
                t={t}
                resolveProcedureLabel={resolveProcedureLabel}
                procIndex={procIndex}
                selectedCurrency={effectiveDisplayCurrency}
                animConfig={animConfig}
            />
        ),
        [pricingDoctors, t, resolveProcedureLabel, effectiveDisplayCurrency, animConfig]
    );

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
                        selectedCategoryKey={selectedCategoryKey}
                        selectedSubcategoryKey={selectedSubcategoryKey}
                        categoryOptions={categoryOptions}
                        subcategoryOptions={subcategoryOptions}
                        searchQuery={searchQuery}
                        priceListFetching={priceListFetching}
                        totalProcedures={totalProcedures}
                        priceListView={priceListView}
                        activeLang={activeLang}
                        filterChips={filterChips}
                        t={t}
                        onSearchChange={setSearchQuery}
                        onCurrencyChange={handleCurrencyChange}
                        onDoctorSelect={setSelectedDoctorId}
                        onCategorySelect={setSelectedCategoryKey}
                        onSubcategorySelect={setSelectedSubcategoryKey}
                        onPriceListViewChange={setPriceListView}
                        onClearFilters={clearInteractiveFilters}
                        onConsultationCtaClick={handleConsultationCtaClick}
                        isLoading={isLoading}
                        error={error}
                        liveUpdateNoticeVisible={liveUpdateNoticeVisible}
                        prices={prices}
                        currencySwitchInFlight={currencySwitchInFlight}
                        listReady={listReady}
                        isSearchActive={isSearchActive}
                        groupedSearchResults={groupedSearchResults}
                        toggleAllSearchSubcategories={toggleAllSearchSubcategories}
                        areAllSearchSubcategoriesExpanded={areAllSearchSubcategoriesExpanded}
                        toggleSearchSubcategory={toggleSearchSubcategory}
                        expandedSearchSubcategoryKeys={expandedSearchSubcategoryKeys}
                        selectedDoctorName={selectedDoctor?.name}
                        animConfig={animConfig}
                        flatPriceListRows={localizedFlatPriceListRows}
                        sortedFilteredCategories={sortedFilteredCategories}
                        allExpanded={allExpanded}
                        procedureCategories={procedureCategories}
                        resultsMotionKey={`${priceListView}::${derivePriceListFilterState({ searchQuery, selectedDoctorId, decisionProblemId: null }).signature}|category=${selectedCategoryKey ?? 'all'}|subcategory=${selectedSubcategoryKey ?? 'all'}`}
                        renderProcedureRow={renderProcedureRow}
                        resolveCategoryLabel={resolveCategoryLabel}
                        resolveSubcategoryLabel={resolveSubcategoryLabel}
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
