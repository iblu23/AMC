'use client';

import { useCallback, useDeferredValue, useEffect, useMemo, useState, useTransition } from 'react';
import { useTranslation } from '@/lib/i18n-compat';
import { motion, AnimatePresence } from 'framer-motion';
import Image from 'next/image';
import dynamic from 'next/dynamic';
import { useSuspensePriceList } from '../hooks/useApi';
import { useSuspensePricingDoctors } from '../hooks/useDoctorPricing';
import { apiService, type PricingDoctor } from '@/services/api';
import { adminApi, type ProcedureCategory as DbProcedureCategory } from '@/services/adminApi';
import { logger } from '@/lib/client-logger';
import SectionIntroBackground from './SectionIntroBackground';
import SectionIntroPanel from './SectionIntroPanel';
import PricingHeaderPanel from './pricing/PricingHeaderPanel';
import PriceOverview from './pricing/PriceOverview';
import CategoryList from './pricing/CategoryList';
import ListView from './pricing/ListView';
import { groupProceduresBySubcategory, type UnifiedCategory } from './pricing/categoryGrouping';
import {
    DEFAULT_PRICE_LIST_SORT,
    flattenCategoriesToRows,
    sortPriceListRows,
    type PriceListRow,
    type PriceListView,
} from './pricing/priceListViewModel';
import { deriveScopeBadge } from './pricing/priceScopeHeuristics';
import { sortDoctorsForDisplay } from './pricing/doctorDisplayOrdering';
import type { PriceTagScopeBadge } from './pricing/PriceTag';
import { usePersistedPriceListView } from '@/hooks/usePersistedPriceListView';
import { ResultsEmptyState } from './pricing/ResultsCounter';
import {
    derivePriceListFilterState,
    usePriceListFilterUrlSync,
    type PriceListFilterChip,
} from './pricing/priceListFilters';
import RefreshIndicator from './pricing/RefreshIndicator';
import { color, glass, radius, shadow, typography } from './pricing/tokens';
import {
    detectPreferredCurrencyFromBrowser,
    normalizeDisplayCurrency,
    formatCurrencyValue,
    type DisplayCurrency,
} from '@/lib/currency';
import { User, ChevronRight, Search } from 'lucide-react';
import {
    groupDuplicateProcedures,
    type UnifiedProcedureRow,
} from '@/lib/pricing/unifiedProcedureGrouping';
import {
    usePricelistAnimations,
    type PricelistAnimationConfig,
} from '@/hooks/usePricelistAnimations';
import { usePersistedExpandedKeys } from '@/hooks/usePersistedExpandedKeys';
import { findProcedureCategoryVisual } from '@/lib/procedureCategoryVisuals';
import { SkeletonBox } from '@/components/SkeletonLoader';
import { markComponentReveal, markComponentSkeleton } from '@/lib/performance/perceivedTimingMarks';
import { usePriceListSSE } from '@/hooks/usePriceListSSE';
import {
    trackPriceListConsultationCta,
    trackPriceListFilterChange,
    trackPriceListSearch,
} from '@/lib/analytics/priceListTracking';

const PhysicianComparison = dynamic(() => import('./pricing/PhysicianComparison'), {
    ssr: false,
    loading: () => null,
});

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

const PREFERRED_CURRENCY_KEY = 'amc-preferred-currency';
const PRICELIST_CONTENT_SHELL_CLASS = 'mx-auto w-full max-w-[1120px]';
const SEARCH_SUBSECTIONS_STATE_KEY = 'amc-pricelist-search-subsections';

const procedureAndCategoryNameFontFamily =
    "var(--font-josefin-sans), 'Josefin Sans', 'Proxima Nova', var(--font-body), sans-serif";
const procedureDisplayFontFamily = procedureAndCategoryNameFontFamily;

function toValidCurrency(currency: DisplayCurrency | null | undefined): DisplayCurrency {
    if (currency && typeof currency === 'string' && currency.length === 3) return currency;
    return 'PLN';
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

/* ------------------------------------------------------------------ */
/*  Shared types (`UnifiedCategory` etc.) and `groupProceduresBy-       */
/*  Subcategory` live in `./pricing/categoryGrouping`.                  */
/* ------------------------------------------------------------------ */

/* ------------------------------------------------------------------ */
/*  Shared CSS injected once into <head>                               */
/* ------------------------------------------------------------------ */

const STYLE_TAG_ID = 'amc-pricelist-styles';

function injectStyles() {
    if (typeof document === 'undefined') return;
    if (document.getElementById(STYLE_TAG_ID)) return;
    const el = document.createElement('style');
    el.id = STYLE_TAG_ID;
    el.textContent = `
        /* Noise grain overlay ─ subtle luxury texture */
        @keyframes grain { 0%,100%{transform:translate(0,0)} 10%{transform:translate(-2%,-3%)} 30%{transform:translate(3%,2%)} 50%{transform:translate(-1%,4%)} 70%{transform:translate(2%,-2%)} 90%{transform:translate(-3%,1%)} }
        .amc-grain { transform: translateZ(0); }
        .amc-grain::after { content:''; position:absolute; inset:-50%; width:200%; height:200%; background-image:url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='0.04'/%3E%3C/svg%3E"); pointer-events:none; opacity:.5; animation:grain 8s steps(1) infinite; }
        /* Dotted price connector */
        .amc-connector { flex:1; min-width:24px; height:1px; background-image:repeating-linear-gradient(90deg,rgba(119,82,98,0.25) 0,rgba(119,82,98,0.25) 4px,transparent 4px,transparent 10px); }
        /* Price shimmer on hover */
        .amc-price-shimmer { background: linear-gradient(135deg,#3F212E 0%,#775262 50%,#3F212E 100%); background-size:200% auto; -webkit-background-clip:text; -webkit-text-fill-color:transparent; background-clip:text; transition:background-position .4s ease; }
        .group/proc:hover .amc-price-shimmer { background-position:right center; }
        /* Separator shimmer */
        .amc-sep { height:1px; background:linear-gradient(90deg,transparent 0%,rgba(119,82,98,0.22) 20%,rgba(174,145,157,0.35) 50%,rgba(119,82,98,0.22) 80%,transparent 100%); }
        /* Glass card */
        .amc-glass { backdrop-filter:blur(12px) saturate(160%); -webkit-backdrop-filter:blur(12px) saturate(160%); }
        /* Pill */
        .amc-pill { background:linear-gradient(135deg,rgba(240,232,223,0.9) 0%,rgba(245,237,228,0.7) 100%); border:1px solid rgba(119,82,98,0.18); }
        /* Category gradient header band */
        .amc-cat-band { background:linear-gradient(135deg,rgba(63,33,46,0.04) 0%,rgba(119,82,98,0.06) 40%,rgba(174,145,157,0.08) 100%); }
        /* Scrollbar */
        .amc-scroll::-webkit-scrollbar{width:4px} .amc-scroll::-webkit-scrollbar-track{background:transparent} .amc-scroll::-webkit-scrollbar-thumb{background:rgba(119,82,98,0.3);border-radius:99px}
    `;
    document.head.appendChild(el);
}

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
            <User className="text-[#775262]" style={{ width: size * 0.48, height: size * 0.48 }} />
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

function ProcedureRow({
    procedure,
    allDoctors,
    t,
    catIndex,
    procIndex,
    selectedCurrency,
    animConfig,
}: {
    procedure: UnifiedProcedureRow;
    allDoctors: PricingDoctor[];
    t: (key: string, defaultOrOpts?: string | Record<string, unknown>) => string;
    catIndex: number;
    procIndex: number;
    selectedCurrency: DisplayCurrency;
    animConfig: PricelistAnimationConfig;
}) {
    const [expanded, setExpanded] = useState(false);
    const namedDoctors = sortDoctorsForDisplay(
        procedure.doctorPrices.filter((d) => d.staffName.length > 0)
    );
    const doctorProfiles = namedDoctors.map((doctorPrice, index) => ({
        doctorPrice,
        profile: allDoctors.find((doctor) => doctor.id === doctorPrice.staffId),
        key: `${procedure.id}-${doctorPrice.staffId ?? 'no-staff-id'}-${doctorPrice.staffName}-${index}`,
    }));
    const hasExpandableContent = namedDoctors.length > 0;
    const hasMultipleDoctors = namedDoctors.length > 1;

    /* ── Pricing psychology: derive From + Range ──────────────── */
    // Keep "From" tied to the lowest physician price, independent from avatar ordering.
    const fromPrice = (() => {
        if (namedDoctors.length > 0) {
            const lowestDoctor = namedDoctors.reduce((lowest, current) =>
                current.pricePln < lowest.pricePln ? current : lowest
            );
            return stripFromPrefix(lowestDoctor.formattedPrice, t);
        }
        if (procedure.priceRangeMin != null)
            return stripFromPrefix(
                formatCurrencyValue(procedure.priceRangeMin, selectedCurrency),
                t
            );
        return stripFromPrefix(procedure.displayPrice, t);
    })();

    const priceLabel = t('unifiedPricing.from', 'From');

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

    const entrance = animConfig.procedureEntrance(catIndex, procIndex);
    const toggleExpand = () => setExpanded((p) => !p);

    return (
        <motion.div
            {...entrance}
            className="group/proc relative"
            style={animConfig.gpuStyle}
            whileHover={animConfig.procedureHover}
        >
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
                        <motion.div
                            animate={{ rotate: expanded ? 90 : 0 }}
                            transition={{ duration: 0.2 }}
                        >
                            <ChevronRight className="w-4 h-4" />
                        </motion.div>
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
                    aria-label={`${procedure.name} — ${fromPrice}`}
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
                                {procedure.name}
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
                        <div className="relative z-10 w-full max-w-[160px] justify-self-end min-[390px]:max-w-[188px] sm:max-w-[220px] lg:w-[220px] lg:max-w-[220px]">
                            <PriceOverview
                                fromPrice={fromPrice}
                                priceLabel={priceLabel}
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
            <AnimatePresence>
                {expanded && hasExpandableContent && (
                    <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={animConfig.expandTransition}
                        className="overflow-hidden"
                    >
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
                            <PhysicianComparison
                                namedDoctors={namedDoctors}
                                allDoctors={allDoctors}
                                procedureId={procedure.id}
                                t={t}
                            />
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </motion.div>
    );
}

/* ------------------------------------------------------------------ */
/*  Category list — see `./pricing/CategoryList.tsx` (extracted)        */
/* ------------------------------------------------------------------ */

/* ------------------------------------------------------------------ */
/*  Main component                                                      */
/* ------------------------------------------------------------------ */

export default function UnifiedPriceList() {
    const { t, i18n } = useTranslation();
    const [hasHydrated, setHasHydrated] = useState(false);
    const [selectedCurrency, setSelectedCurrency] = useState<DisplayCurrency>('PLN');
    const [procedureCategories, setProcedureCategories] = useState<DbProcedureCategory[]>([]);
    const [searchQuery, setSearchQuery] = useState('');
    const [allExpanded] = useState(false);
    const [selectedDoctorId, setSelectedDoctorId] = useState<number | null>(null);
    const [selectedCategoryKey, setSelectedCategoryKey] = useState<string | null>(null);
    const [selectedSubcategoryKey, setSelectedSubcategoryKey] = useState<string | null>(null);
    const [liveUpdateNoticeVisible, setLiveUpdateNoticeVisible] = useState(false);
    const [isPending, startTransition] = useTransition();
    const [listReady, setListReady] = useState(false);
    const [priceListView, setPriceListView] = usePersistedPriceListView() as [
        PriceListView,
        (next: PriceListView) => void,
    ];
    const deferredSearchQuery = useDeferredValue(searchQuery);
    const activeLang = (i18n.resolvedLanguage || i18n.language || 'pl').split('-')[0];

    /* URL bidirectional sync — keeps ?q= / ?doctor= in step with filters. */
    usePriceListFilterUrlSync({
        searchQuery,
        selectedDoctorId,
        setSearchQuery,
        setSelectedDoctorId,
    });

    const animConfig = usePricelistAnimations();

    // Fetch prices per selected currency while keeping prior data visible during refetch
    const {
        data: prices,
        meta: priceListMeta,
        isFetching: priceListFetching,
        refetch: refetchPriceList,
    } = useSuspensePriceList(selectedCurrency, undefined, deferredSearchQuery.trim() || undefined);
    const { doctors: pricingDoctors, isFetching: doctorsFetching } = useSuspensePricingDoctors();

    useEffect(() => {
        setHasHydrated(true);
        injectStyles();
        // Schedule the heavy below-fold list render as a low-priority transition so
        // the browser can paint the above-fold header and filters first, reducing TBT.
        startTransition(() => setListReady(true));
    }, []);

    const handleLivePriceListUpdate = useCallback(async () => {
        setLiveUpdateNoticeVisible(true);
        try {
            await refetchPriceList();
        } catch (error) {
            logger.warn('Live price-list refetch failed', { error });
        } finally {
            window.setTimeout(() => {
                setLiveUpdateNoticeVisible(false);
            }, 3000);
        }
    }, [refetchPriceList]);

    const onPriceListUpdated = useCallback(() => {
        void handleLivePriceListUpdate();
    }, [handleLivePriceListUpdate]);

    usePriceListSSE({
        enabled: hasHydrated,
        onPriceListUpdated,
    });

    /* currency preference */
    useEffect(() => {
        const loadPreference = async () => {
            const storedCurrency =
                typeof window !== 'undefined'
                    ? normalizeDisplayCurrency(window.localStorage.getItem(PREFERRED_CURRENCY_KEY))
                    : null;
            try {
                const response = await apiService.getCurrencyPreference();
                const apiCurrency = normalizeDisplayCurrency(response.data?.currency);
                setSelectedCurrency(
                    toValidCurrency(
                        apiCurrency ?? storedCurrency ?? detectPreferredCurrencyFromBrowser()
                    )
                );
            } catch (err) {
                logger.warn('Failed to load preferred currency', { error: err });
                setSelectedCurrency(
                    toValidCurrency(storedCurrency ?? detectPreferredCurrencyFromBrowser())
                );
            }
        };
        void loadPreference();
    }, []);

    useEffect(() => {
        let isCancelled = false;
        const loadProcedureCategories = async () => {
            try {
                const response = await adminApi.getProcedureCategories(true);
                if (!isCancelled) setProcedureCategories(response.data ?? []);
            } catch (err) {
                logger.warn('Failed to load procedure category visuals for price list', {
                    error: err,
                });
            }
        };
        void loadProcedureCategories();
        return () => {
            isCancelled = true;
        };
    }, []);

    const handleCurrencyChange = useCallback((currency: DisplayCurrency) => {
        const normalized = toValidCurrency(currency);
        // Persist immediately (fire-and-forget) without blocking the UI
        if (typeof window !== 'undefined')
            window.localStorage.setItem(PREFERRED_CURRENCY_KEY, normalized);
        apiService.updateCurrencyPreference(normalized).catch((err) => {
            logger.warn('Failed to persist currency preference', {
                error: err,
                selectedCurrency: normalized,
            });
        });
        // Update currency state INSTANTLY without React transition
        // Prices are already in PLN; currency conversion is applied on-the-fly in render
        setSelectedCurrency(normalized);
    }, []);

    const unifiedCategories = useMemo<UnifiedCategory[]>(() => {
        if (!prices || prices.length === 0) return [];
        return prices.map((cat) => ({
            category: cat.category,
            iconUrl: findProcedureCategoryVisual(
                cat.categoryCanonical ?? cat.category,
                procedureCategories
            )?.iconUrl,
            procedures: groupDuplicateProcedures(cat.items, pricingDoctors),
        }));
    }, [prices, pricingDoctors, procedureCategories]);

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
            label: category.category,
        }));
    }, [doctorFilteredCategories]);

    const subcategoryOptions = useMemo(() => {
        const visibleCategories = selectedCategoryKey
            ? doctorFilteredCategories.filter(
                  (category) => category.category === selectedCategoryKey
              )
            : doctorFilteredCategories;

        const fallbackLabel = t('pricing.otherProcedures', 'Other procedures');
        const optionsMap = new Map<string, string>();

        visibleCategories.forEach((category) => {
            groupProceduresBySubcategory(category.procedures, fallbackLabel, activeLang).forEach(
                (group) => {
                    optionsMap.set(group.key, group.label);
                }
            );
        });

        return [...optionsMap.entries()]
            .map(([key, label]) => ({ key, label }))
            .sort((left, right) =>
                left.label.localeCompare(right.label, activeLang, { sensitivity: 'base' })
            );
    }, [doctorFilteredCategories, selectedCategoryKey, t, activeLang]);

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

    const filteredCategories = useMemo<UnifiedCategory[]>(() => {
        if (!selectedSubcategoryKey) return categoryFilteredCategories;
        const fallbackLabel = t('pricing.otherProcedures', 'Other procedures');

        return categoryFilteredCategories
            .map((category) => {
                const matchingProcedureIds = new Set(
                    groupProceduresBySubcategory(category.procedures, fallbackLabel, activeLang)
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
    }, [categoryFilteredCategories, selectedSubcategoryKey, t, activeLang]);

    /* Default ordering (popularity heuristic) within each category — shared by card and list views. */
    const sortedFilteredCategories = useMemo<UnifiedCategory[]>(() => {
        return filteredCategories.map((cat) => ({
            ...cat,
            procedures: sortPriceListRows(cat.procedures, DEFAULT_PRICE_LIST_SORT, {
                tieBreakIndex: (row) =>
                    cat.procedures.findIndex((candidate) => candidate.id === row.id),
            }),
        }));
    }, [filteredCategories]);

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
                activeLang
            );

            return {
                ...category,
                procedures: grouped.flatMap((group) => group.procedures),
            };
        });

        return flattenCategoriesToRows(categoriesWithCardOrdering);
    }, [sortedFilteredCategories, t, activeLang]);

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

    const isSearchActive = deferredSearchQuery.trim().length > 0;

    const flatSearchResults = useMemo(() => {
        if (!isSearchActive) return [];
        return sortedFilteredCategories.flatMap((cat) => cat.procedures);
    }, [isSearchActive, sortedFilteredCategories]);
    const groupedSearchResults = useMemo(
        () =>
            groupProceduresBySubcategory(
                flatSearchResults,
                t('pricing.otherProcedures', 'Other procedures'),
                activeLang
            ),
        [activeLang, flatSearchResults, t]
    );
    const searchSubcategoryKeys = useMemo(
        () => groupedSearchResults.map((group) => group.key),
        [groupedSearchResults]
    );
    const [expandedSearchSubcategoryKeys, setExpandedSearchSubcategoryKeys] =
        usePersistedExpandedKeys(SEARCH_SUBSECTIONS_STATE_KEY, searchSubcategoryKeys, {
            defaultExpanded: 'none',
        });

    const toggleSearchSubcategory = useCallback((groupKey: string) => {
        setExpandedSearchSubcategoryKeys((current) =>
            current.includes(groupKey)
                ? current.filter((key) => key !== groupKey)
                : [...current, groupKey]
        );
    }, []);
    const areAllSearchSubcategoriesExpanded =
        groupedSearchResults.length > 0 &&
        groupedSearchResults.every((group) => expandedSearchSubcategoryKeys.includes(group.key));

    const toggleAllSearchSubcategories = useCallback(() => {
        setExpandedSearchSubcategoryKeys(
            areAllSearchSubcategoriesExpanded ? [] : groupedSearchResults.map((group) => group.key)
        );
    }, [areAllSearchSubcategoriesExpanded, groupedSearchResults]);

    const usingFallbackCurrency =
        selectedCurrency !== 'PLN' && (priceListMeta?.fallbackApplied ?? false);

    const rateSourceLabel = useMemo(() => {
        if (selectedCurrency === 'PLN') return null;
        if (!priceListMeta?.rateSource) return t('pricing.rateSourceUnavailable');
        const dateSuffix = priceListMeta.ratesFetchedAt
            ? ` ${priceListMeta.ratesFetchedAt.slice(0, 10)}`
            : '';
        return `${priceListMeta.rateSource}${dateSuffix}`;
    }, [selectedCurrency, priceListMeta, t]);

    const error = null;

    useEffect(() => {
        if (error)
            logger.error('Unified price list request failed', {
                error: new Error(error),
                selectedCurrency,
                activeLang,
            });
    }, [error, selectedCurrency, activeLang]);
    const isLoading = prices.length === 0 && (priceListFetching || doctorsFetching);

    useEffect(() => {
        if (isLoading) {
            markComponentSkeleton('unified-price-list');
            return;
        }

        markComponentReveal('unified-price-list');
    }, [isLoading]);
    const clearInteractiveFilters = useCallback(() => {
        setSearchQuery('');
        setSelectedDoctorId(null);
        setSelectedCategoryKey(null);
        setSelectedSubcategoryKey(null);
    }, []);

    useEffect(() => {
        const trimmed = deferredSearchQuery.trim();
        if (!trimmed || !hasHydrated) {
            return;
        }
        trackPriceListSearch(trimmed, totalProcedures);
    }, [deferredSearchQuery, totalProcedures, hasHydrated]);

    useEffect(() => {
        if (!hasHydrated) {
            return;
        }
        trackPriceListFilterChange('currency', selectedCurrency);
    }, [selectedCurrency, hasHydrated]);

    useEffect(() => {
        if (!hasHydrated) {
            return;
        }
        trackPriceListFilterChange(
            'doctor',
            selectedDoctorId == null ? 'all' : String(selectedDoctorId)
        );
    }, [selectedDoctorId, hasHydrated]);

    const handleConsultationCtaClick = useCallback(() => {
        trackPriceListConsultationCta('pricing-header');
    }, []);

    /* ------------------------------------------------------------------ */
    /*  Render                                                              */
    /* ------------------------------------------------------------------ */

    /* Hydration skeleton */
    if (!hasHydrated) {
        return (
            <section id="unified-price-list" className="py-6 bg-transparent relative" aria-busy>
                <div className="max-w-[1120px] mx-auto px-4 sm:px-6 lg:px-10">
                    <div className="py-12 space-y-6" aria-live="polite">
                        <SkeletonBox className="h-12 w-[44%] rounded-2xl" />
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                            <SkeletonBox className="h-12 w-full rounded-xl" />
                            <SkeletonBox className="h-12 w-full rounded-xl" />
                            <SkeletonBox className="h-12 w-full rounded-xl" />
                            <SkeletonBox className="h-12 w-full rounded-xl" />
                        </div>
                        <div className="space-y-3">
                            <SkeletonBox className="h-16 w-full rounded-2xl" />
                            <SkeletonBox className="h-16 w-full rounded-2xl" />
                            <SkeletonBox className="h-16 w-full rounded-2xl" />
                        </div>
                    </div>
                </div>
            </section>
        );
    }

    return (
        <section id="unified-price-list" className="py-6 bg-transparent relative">
            <div className="max-w-[1120px] mx-auto px-4 sm:px-6 lg:px-10">
                {/* ─── Intro Section ─── */}
                <section
                    data-bp="pricing-intro"
                    className="relative pt-12 pb-16 overflow-visible bg-transparent"
                >
                    <SectionIntroBackground pageKey="price-list" />
                    <SectionIntroPanel
                        title={t('pricing.title', 'Price List')}
                        highlight={t('pricing.titleHighlight', 'Treatments')}
                        headingColor="rgb(119, 82, 98)"
                    />
                </section>

                <div
                    className={PRICELIST_CONTENT_SHELL_CLASS}
                    style={{ fontFamily: procedureDisplayFontFamily }}
                >
                    {/* ─── Pricing Header Panel (redesigned) ─── */}
                    <div className="space-y-3">
                        <PricingHeaderPanel
                            pricingDoctors={pricingDoctors}
                            selectedCurrency={selectedCurrency}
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
                            onSearchChange={setSearchQuery}
                            onCurrencyChange={handleCurrencyChange}
                            onDoctorSelect={setSelectedDoctorId}
                            onCategorySelect={(nextCategory: string | null) => {
                                setSelectedCategoryKey(nextCategory);
                                setSelectedSubcategoryKey(null);
                            }}
                            onSubcategorySelect={setSelectedSubcategoryKey}
                            onPriceListViewChange={setPriceListView}
                            onClearFilters={clearInteractiveFilters}
                            onConsultationCtaClick={handleConsultationCtaClick}
                            activeLang={activeLang}
                            filterChips={filterChips}
                            t={t}
                        />
                        {/* Refresh indicator for background soft-refetch */}
                        {(priceListFetching || liveUpdateNoticeVisible) &&
                            prices &&
                            prices.length > 0 && (
                                <RefreshIndicator
                                    isRefreshing={true}
                                    message={
                                        liveUpdateNoticeVisible
                                            ? t(
                                                  'pricing.liveUpdateNotice',
                                                  'Live price update applied'
                                              )
                                            : undefined
                                    }
                                />
                            )}
                    </div>

                    {/* Loading */}
                    {isLoading && (
                        <div className="py-10" aria-live="polite" aria-busy="true">
                            <motion.div
                                initial={{ opacity: 0.35 }}
                                animate={{ opacity: 1 }}
                                transition={{ duration: 0.3 }}
                                className="space-y-3"
                            >
                                <SkeletonBox className="h-16 w-full rounded-2xl" />
                                <SkeletonBox className="h-16 w-full rounded-2xl" />
                                <SkeletonBox className="h-16 w-full rounded-2xl" />
                                <SkeletonBox className="h-16 w-full rounded-2xl" />
                            </motion.div>
                        </div>
                    )}

                    {/* Error */}
                    {error && (
                        <div className="py-16 text-center">
                            <div className="inline-block rounded-2xl border border-red-200/60 bg-red-50/80 px-6 py-4 text-red-500 text-sm font-medium backdrop-blur-sm">
                                {error}
                            </div>
                        </div>
                    )}

                    {/* Empty state */}
                    {!isLoading &&
                        !error &&
                        totalProcedures === 0 &&
                        searchQuery.trim().length === 0 &&
                        selectedDoctorId === null &&
                        selectedCategoryKey === null &&
                        selectedSubcategoryKey === null && (
                            <div
                                className="rounded-2xl px-8 py-12 text-center amc-glass"
                                style={{
                                    background:
                                        'linear-gradient(145deg,rgba(250,248,245,0.95) 0%,rgba(245,237,228,0.85) 100%)',
                                    border: '1px solid rgba(174,145,157,0.25)',
                                    boxShadow: '0 2px 16px -6px rgba(63,33,46,0.08)',
                                }}
                            >
                                <p className="text-lg font-light text-[#8F7481]">
                                    {t('pricing.emptyState')}
                                </p>
                            </div>
                        )}

                    {/* No results */}
                    {!isLoading &&
                        !error &&
                        totalProcedures === 0 &&
                        (selectedDoctorId !== null ||
                            selectedCategoryKey !== null ||
                            selectedSubcategoryKey !== null) &&
                        searchQuery.trim().length === 0 && (
                            <div
                                className="rounded-2xl px-8 py-12 text-center amc-glass"
                                style={{
                                    background:
                                        'linear-gradient(145deg,rgba(250,248,245,0.95) 0%,rgba(245,237,228,0.85) 100%)',
                                    border: '1px solid rgba(174,145,157,0.25)',
                                    boxShadow: '0 2px 16px -6px rgba(63,33,46,0.08)',
                                }}
                            >
                                <User className="mx-auto mb-3 h-8 w-8 text-[#AE919D]" />
                                <p className="text-lg font-light text-[#8F7481]">
                                    {selectedDoctor
                                        ? t('pricing.noDoctorProceduresNamed', {
                                              defaultValue:
                                                  'No procedures are associated with {doctorName}.',
                                              doctorName: selectedDoctor.name,
                                          })
                                        : t(
                                              'pricing.noDoctorProcedures',
                                              'No procedures are associated with this doctor.'
                                          )}
                                </p>
                                <button
                                    type="button"
                                    onClick={clearInteractiveFilters}
                                    className="mt-4 text-sm font-semibold text-[#866877] underline underline-offset-4 decoration-[#866877]/40 transition-colors duration-150 hover:text-[#775262]"
                                >
                                    {t('pricing.filterSummary.clearAll', 'Wyczyść wszystkie')}
                                </button>
                            </div>
                        )}

                    {/* No search results */}
                    {!isLoading &&
                        !error &&
                        totalProcedures === 0 &&
                        searchQuery.trim().length > 0 && (
                            <div
                                className="rounded-2xl px-8 py-12 text-center amc-glass"
                                style={{
                                    background:
                                        'linear-gradient(145deg,rgba(250,248,245,0.95) 0%,rgba(245,237,228,0.85) 100%)',
                                    border: '1px solid rgba(174,145,157,0.25)',
                                    boxShadow: '0 2px 16px -6px rgba(63,33,46,0.08)',
                                }}
                            >
                                <Search className="mx-auto mb-3 h-8 w-8 text-[#AE919D]" />
                                <p className="text-lg font-light text-[#8F7481]">
                                    {t(
                                        'pricing.noSearchResults',
                                        'No procedures match your search.'
                                    )}
                                </p>
                                <button
                                    type="button"
                                    onClick={clearInteractiveFilters}
                                    className="mt-4 text-sm font-semibold text-[#866877] underline underline-offset-4 decoration-[#866877]/40 transition-colors duration-150 hover:text-[#775262]"
                                >
                                    {t('pricing.filterSummary.clearAll', 'Wyczyść wszystkie')}
                                </button>
                            </div>
                        )}

                    {/* ─── Category cards ─── */}
                    <div
                        className="space-y-6"
                        style={{
                            // Prevent CLS by constraining the container during animations
                            contain: 'layout style paint',
                            contentVisibility: 'auto',
                            containIntrinsicSize: '1px 1200px',
                        }}
                    >
                        {!listReady ? (
                            <div
                                className="space-y-3"
                                aria-busy="true"
                                aria-label="Loading price list"
                            >
                                <SkeletonBox className="h-14 w-full rounded-2xl" />
                                <SkeletonBox className="h-14 w-full rounded-2xl" />
                                <SkeletonBox className="h-14 w-full rounded-2xl" />
                            </div>
                        ) : isSearchActive && priceListView === 'card' ? (
                            <div
                                className="relative overflow-hidden rounded-2xl amc-grain"
                                style={{
                                    background:
                                        'linear-gradient(145deg,rgba(250,248,245,0.97) 0%,rgba(246,240,236,0.96) 60%,rgba(243,237,231,0.94) 100%)',
                                    border: '1px solid rgba(174,145,157,0.25)',
                                    boxShadow:
                                        '0 4px 24px -8px rgba(63,33,46,0.10), 0 1px 4px -2px rgba(63,33,46,0.06), inset 0 1px 0 rgba(255,255,255,0.7)',
                                }}
                            >
                                <div className="px-3 pb-4 pt-3 sm:px-6 sm:pb-6 lg:px-8 lg:pb-8">
                                    {groupedSearchResults.length > 1 && (
                                        <div className="mb-3 flex justify-end px-1 sm:px-2">
                                            <button
                                                type="button"
                                                onClick={toggleAllSearchSubcategories}
                                                className="inline-flex items-center justify-center rounded-full px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-[#775262] transition-colors hover:text-[#5B3B4A] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#775262]/25"
                                                style={{
                                                    background:
                                                        'linear-gradient(145deg,rgba(255,253,250,0.85) 0%,rgba(245,237,228,0.65) 100%)',
                                                    border: '1px solid rgba(119,82,98,0.18)',
                                                }}
                                            >
                                                {areAllSearchSubcategoriesExpanded
                                                    ? t(
                                                          'pricing.collapseAllSubsections',
                                                          'Collapse all subsections'
                                                      )
                                                    : t(
                                                          'pricing.expandAllSubsections',
                                                          'Expand all subsections'
                                                      )}
                                            </button>
                                        </div>
                                    )}

                                    <div className="space-y-2.5">
                                        {groupedSearchResults.map((group, groupIdx) => {
                                            const proceduresBefore = groupedSearchResults
                                                .slice(0, groupIdx)
                                                .reduce(
                                                    (sum, current) =>
                                                        sum + current.procedures.length,
                                                    0
                                                );
                                            const isSubcategoryExpanded =
                                                expandedSearchSubcategoryKeys.includes(group.key);

                                            return (
                                                <div
                                                    key={`search-${group.key}`}
                                                    className="space-y-1.5"
                                                >
                                                    <div className="flex items-center gap-2 px-1 sm:px-2 pt-1.5 pb-0.5">
                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                toggleSearchSubcategory(group.key)
                                                            }
                                                            className="inline-flex min-w-0 items-center gap-2.5 rounded-full px-4 py-2.5 sm:px-4 sm:py-3 text-left transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#775262]/25"
                                                            aria-expanded={isSubcategoryExpanded}
                                                            style={{
                                                                background:
                                                                    'linear-gradient(145deg,rgba(255,253,250,0.82) 0%,rgba(245,237,228,0.62) 100%)',
                                                                backdropFilter: glass.blurStrong,
                                                                WebkitBackdropFilter:
                                                                    glass.blurStrong,
                                                                border: `1px solid ${color.borderGlass}`,
                                                                borderRadius: radius.full,
                                                                boxShadow: shadow.card,
                                                            }}
                                                        >
                                                            <motion.div
                                                                animate={{
                                                                    rotate: isSubcategoryExpanded
                                                                        ? 90
                                                                        : 0,
                                                                }}
                                                                transition={{
                                                                    duration: 0.2,
                                                                    ease: [0.22, 1, 0.36, 1],
                                                                }}
                                                                className="shrink-0"
                                                            >
                                                                <ChevronRight
                                                                    className="h-4 w-4"
                                                                    style={{
                                                                        color: color.textMuted,
                                                                    }}
                                                                />
                                                            </motion.div>
                                                            <span
                                                                className="h-2 w-2 rounded-full shrink-0"
                                                                style={{
                                                                    background: color.champagne,
                                                                    boxShadow: `0 0 0 4px ${color.pillBg}`,
                                                                }}
                                                                aria-hidden
                                                            />
                                                            <span
                                                                className="truncate text-[12px] sm:text-[13px] font-bold uppercase tracking-[0.18em]"
                                                                style={{
                                                                    color: color.textHeading,
                                                                    fontFamily:
                                                                        typography.fontFamily
                                                                            .display,
                                                                }}
                                                            >
                                                                {group.label}
                                                            </span>
                                                        </button>
                                                        <div
                                                            className="h-px flex-1"
                                                            style={{
                                                                background: color.shimmerBottom,
                                                            }}
                                                            aria-hidden
                                                        />
                                                    </div>

                                                    <AnimatePresence initial={false}>
                                                        {isSubcategoryExpanded && (
                                                            <motion.div
                                                                initial={{ height: 0, opacity: 0 }}
                                                                animate={{
                                                                    height: 'auto',
                                                                    opacity: 1,
                                                                }}
                                                                exit={{ height: 0, opacity: 0 }}
                                                                transition={{
                                                                    duration: 0.26,
                                                                    ease: [0.22, 1, 0.36, 1],
                                                                }}
                                                                className="overflow-hidden"
                                                            >
                                                                <div className="rounded-2xl border border-[rgba(174,145,157,0.16)] bg-[rgba(255,255,255,0.45)] px-1.5 py-1 sm:px-2">
                                                                    {group.procedures.map(
                                                                        (proc, procIdx) => (
                                                                            <div
                                                                                key={`${group.key}-${proc.id}`}
                                                                            >
                                                                                {procIdx > 0 && (
                                                                                    <div className="amc-sep mx-2 sm:mx-8 my-0.5" />
                                                                                )}
                                                                                <ProcedureRow
                                                                                    procedure={proc}
                                                                                    allDoctors={
                                                                                        pricingDoctors
                                                                                    }
                                                                                    t={t}
                                                                                    catIndex={0}
                                                                                    procIndex={
                                                                                        proceduresBefore +
                                                                                        procIdx
                                                                                    }
                                                                                    selectedCurrency={
                                                                                        selectedCurrency
                                                                                    }
                                                                                    animConfig={
                                                                                        animConfig
                                                                                    }
                                                                                />
                                                                            </div>
                                                                        )
                                                                    )}
                                                                </div>
                                                            </motion.div>
                                                        )}
                                                    </AnimatePresence>
                                                </div>
                                            );
                                        })}
                                    </div>
                                </div>
                            </div>
                        ) : totalProcedures === 0 &&
                          (searchQuery.trim().length > 0 || selectedDoctorId !== null) ? (
                            <ResultsEmptyState t={t} onClearFilters={clearInteractiveFilters} />
                        ) : (
                            <>
                                <AnimatePresence mode="wait" initial={false}>
                                    <motion.div
                                        key={`${priceListView}::${derivePriceListFilterState({ searchQuery, selectedDoctorId, decisionProblemId: null }).signature}|category=${selectedCategoryKey ?? 'all'}|subcategory=${selectedSubcategoryKey ?? 'all'}`}
                                        initial={{ opacity: 0, y: 6 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        exit={{ opacity: 0, y: -4 }}
                                        transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                                        data-testid="price-list-results-motion"
                                    >
                                        {priceListView === 'list' ? (
                                            <ListView
                                                rows={flatPriceListRows}
                                                pricingDoctors={pricingDoctors}
                                                t={t}
                                            />
                                        ) : (
                                            <CategoryList
                                                categories={sortedFilteredCategories}
                                                allExpanded={allExpanded}
                                                activeLocale={activeLang}
                                                t={t}
                                                animConfig={animConfig}
                                                procedureCategories={procedureCategories}
                                                renderProcedureRow={({
                                                    catIndex,
                                                    procedure,
                                                    procIndex,
                                                }) => (
                                                    <ProcedureRow
                                                        procedure={procedure}
                                                        allDoctors={pricingDoctors}
                                                        t={t}
                                                        catIndex={catIndex}
                                                        procIndex={procIndex}
                                                        selectedCurrency={selectedCurrency}
                                                        animConfig={animConfig}
                                                    />
                                                )}
                                            />
                                        )}
                                    </motion.div>
                                </AnimatePresence>
                            </>
                        )}
                    </div>

                    {!isLoading && (
                        <section
                            aria-label={t(
                                'pricing.importantInfoAria',
                                'Important information about the AMC price list'
                            )}
                            className="relative mt-10 overflow-hidden rounded-[2rem] amc-glass amc-grain transition-shadow duration-200 ease-in-out"
                            style={{
                                background:
                                    'linear-gradient(145deg,rgba(250,248,245,0.98) 0%,rgba(246,240,236,0.96) 58%,rgba(242,235,230,0.94) 100%)',
                                border: '1px solid rgba(174,145,157,0.24)',
                                boxShadow:
                                    '0 6px 28px -10px rgba(63,33,46,0.14), 0 1px 4px -2px rgba(63,33,46,0.08), inset 0 1px 0 rgba(255,255,255,0.75)',
                                fontFamily: procedureAndCategoryNameFontFamily,
                            }}
                        >
                            <div
                                className="absolute top-0 inset-x-0 h-[1px]"
                                style={{
                                    background:
                                        'linear-gradient(90deg,transparent 0%,rgba(174,145,157,0.56) 42%,rgba(119,82,98,0.42) 62%,transparent 100%)',
                                }}
                            />

                            <div className="px-4 py-6 sm:px-6 sm:py-7 lg:px-8 lg:py-8">
                                <span
                                    className="inline-flex rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-[0.18em] text-[#866877]"
                                    style={{
                                        background: 'rgba(174,145,157,0.14)',
                                        border: '1px solid rgba(119,82,98,0.14)',
                                    }}
                                >
                                    {t('pricing.importantInfo.badge', 'Important information')}
                                </span>

                                <h3
                                    className="mt-4 text-[1.1rem] font-semibold leading-tight tracking-[-0.02em] text-[#3F212E] sm:text-[1.3rem]"
                                    style={{ fontFamily: procedureDisplayFontFamily }}
                                >
                                    {t(
                                        'pricing.importantInfo.heading',
                                        'AMC pricing, organizational, and settlement terms'
                                    )}
                                </h3>

                                <div className="mt-5 space-y-4 text-[14px] leading-relaxed text-[#5B3B4A] sm:text-[15px]">
                                    <p>
                                        {t(
                                            'pricing.importantInfo.reoperationSurcharge',
                                            'Revision surgery/reoperation after procedures performed in other hospitals or clinics is priced at the base procedure amount plus a 20-30% surcharge.'
                                        )}
                                    </p>

                                    <p>
                                        {t(
                                            'pricing.importantInfo.grossPricingIncludes',
                                            'The AMC price list contains gross prices (including VAT). Procedure pricing includes full care:'
                                        )}
                                    </p>
                                    <ul className="space-y-1 pl-5 list-disc marker:text-[#866877]">
                                        <li>
                                            {t(
                                                'pricing.importantInfo.includedCare.medical',
                                                'medical care,'
                                            )}
                                        </li>
                                        <li>
                                            {t(
                                                'pricing.importantInfo.includedCare.anesthesia',
                                                'anesthesia care,'
                                            )}
                                        </li>
                                        <li>
                                            {t(
                                                'pricing.importantInfo.includedCare.nursing',
                                                'nursing care,'
                                            )}
                                        </li>
                                        <li>
                                            {t(
                                                'pricing.importantInfo.includedCare.accommodation',
                                                'accommodation,'
                                            )}
                                        </li>
                                        <li>
                                            {t(
                                                'pricing.importantInfo.includedCare.meals',
                                                'meals,'
                                            )}
                                        </li>
                                        <li>
                                            {t(
                                                'pricing.importantInfo.includedCare.dressings',
                                                'dressings during the required postoperative stay at AMC.'
                                            )}
                                        </li>
                                    </ul>

                                    <p>
                                        {t(
                                            'pricing.importantInfo.complexityNotice',
                                            'Prices may change depending on the complexity of the procedure.'
                                        )}
                                    </p>
                                    <p>
                                        {t(
                                            'pricing.importantInfo.extraStay',
                                            'Each additional day at AMC not required for medical reasons is charged separately: PLN 500.'
                                        )}
                                    </p>
                                    <p>
                                        {t(
                                            'pricing.importantInfo.postOpGarment',
                                            'After the procedure, patients receive one set of essential specialist medical garments.'
                                        )}
                                    </p>

                                    <p>
                                        {t(
                                            'pricing.importantInfo.followUpVisits',
                                            'All postoperative visits up to and including suture removal are free of charge. A required control visit after several months (according to postoperative recommendations) is charged: PLN 150.'
                                        )}
                                    </p>

                                    <p className="font-semibold text-[#3F212E]">
                                        {t(
                                            'pricing.importantInfo.threeMonthPolicy',
                                            'AFTER 3 MONTHS FROM A SURGICAL PROCEDURE PERFORMED AT AMC ART MEDICAL CENTER, ANY MEDICAL ACTIONS PROVIDED TO THE PATIENT ARE CHARGED ACCORDING TO THE PRICE LIST.'
                                        )}
                                    </p>

                                    <p>
                                        {t(
                                            'pricing.importantInfo.legalNotice',
                                            'This price list does not constitute an offer under civil law. Prices are indicative and agreed individually between the parties during consultation. Non-standard procedures are priced individually.'
                                        )}
                                    </p>

                                    <p>
                                        {t(
                                            'pricing.importantInfo.paymentTerms',
                                            'Payment for the procedure can be made in cash on the day of surgery before the procedure or by bank transfer. For transfer payments, please arrive at AMC with proof of transfer.'
                                        )}
                                    </p>

                                    <p>
                                        {t(
                                            'pricing.importantInfo.additionalSupplyIntro',
                                            "At the patient's request, we offer specialist medical supplies for an additional fee:"
                                        )}
                                    </p>
                                    <ul className="space-y-1 pl-5 list-disc marker:text-[#866877]">
                                        <li>
                                            {t(
                                                'pricing.importantInfo.supplies.postOpBras',
                                                'postoperative bras'
                                            )}
                                        </li>
                                        <li>
                                            {t(
                                                'pricing.importantInfo.supplies.abdominalBelts',
                                                'abdominal belts'
                                            )}
                                        </li>
                                        <li>
                                            {t(
                                                'pricing.importantInfo.supplies.compressionGarments',
                                                'compression garments'
                                            )}
                                        </li>
                                        <li>
                                            {t(
                                                'pricing.importantInfo.supplies.other',
                                                'other supplies.'
                                            )}
                                        </li>
                                    </ul>

                                    <p className="font-semibold text-[#3F212E]">
                                        {t(
                                            'pricing.importantInfo.apartmentCost',
                                            'AMC APARTMENT RENTAL COST: PLN 300/day (without meals).'
                                        )}
                                    </p>

                                    <p className="font-semibold text-[#3F212E]">
                                        {t('pricing.importantInfo.dearPatient', 'Dear Patient')}
                                    </p>
                                    <ul className="space-y-1 pl-5 list-disc marker:text-[#866877]">
                                        <li>
                                            {t(
                                                'pricing.importantInfo.depositRules.rule1',
                                                "PLEASE PAY A 10% DEPOSIT TO THE AMC ACCOUNT WITHIN 7 DAYS OF BOOKING THE PROCEDURE DATE (IN THE TRANSFER DESCRIPTION, PLEASE PROVIDE THE SURGERY DATE AND THE PATIENT'S FULL NAME),"
                                            )}
                                        </li>
                                        <li>
                                            {t(
                                                'pricing.importantInfo.depositRules.rule2',
                                                'LACK OF CONFIRMATION IS TREATED AS CANCELLATION OF THE SURGERY, WHICH IS EQUIVALENT TO LOSS OF THE 10% DEPOSIT,'
                                            )}
                                        </li>
                                        <li>
                                            {t(
                                                'pricing.importantInfo.depositRules.rule3',
                                                'PATIENTS UNDER 18 YEARS OF AGE MUST REPORT TO AMC UNDER THE CARE OF A PARENT OR LEGAL GUARDIAN,'
                                            )}
                                        </li>
                                        <li>
                                            {t(
                                                'pricing.importantInfo.depositRules.rule4',
                                                'PLEASE REPORT CANCELLATION/RESIGNATION FROM A PROCEDURE URGENTLY BY PHONE AT +48 91 820 20 20'
                                            )}
                                        </li>
                                    </ul>

                                    <p className="font-semibold text-[#3F212E]">
                                        {t(
                                            'pricing.importantInfo.bankAccount',
                                            'AMC ART MEDICAL CENTER BANK ACCOUNT: 16 1090 2806 0000 0001 6094 0648'
                                        )}
                                    </p>

                                    <p>
                                        {t(
                                            'pricing.importantInfo.refundInfo',
                                            'Please note that selected medically indicated procedures in plastic, general, and reconstructive surgery, for example gigantomastia, breast reconstruction, abdominal hernia repair, or nasal septum correction, may be reimbursed by foreign health insurance funds.'
                                        )}
                                    </p>

                                    <p>
                                        {t(
                                            'pricing.importantInfo.estimateInfo',
                                            "At the patient's request, we can issue a paid preliminary cost estimate for the planned surgery, which may be used for settlement with the insurer (health fund). We do not mediate formalities with insurance companies."
                                        )}
                                    </p>
                                </div>
                            </div>
                        </section>
                    )}
                </div>

                {/* Disclaimer */}
                {!isLoading && totalProcedures > 0 && (
                    <motion.p
                        className="mt-12 text-center text-[12px] font-medium tracking-wide"
                        style={{ color: '#977C89' }}
                        initial={
                            animConfig.perf.disableAnimations ? { opacity: 1 } : { opacity: 0 }
                        }
                        whileInView={{ opacity: 1 }}
                        viewport={{ once: true }}
                        transition={{
                            duration: animConfig.perf.disableAnimations ? 0 : 0.6,
                            delay: animConfig.perf.disableAnimations ? 0 : 0.3,
                        }}
                    >
                        {t('pricing.disclaimer')}
                    </motion.p>
                )}
            </div>
        </section>
    );
}
