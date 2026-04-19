'use client';

/**
 * CategoryList
 * ---------------------------------------------------------------
 * Re-engineered, self-describing category navigation for the
 * Unified Price List.
 *
 * Responsibilities:
 *   • Orchestrates per-card lazy visibility (IntersectionObserver)
 *     and entry animations.
 *   • Owns the expansion state machine for each category:
 *
 *       Closed ──(click header)──▶ ExpandedAuto
 *         ▲                             │
 *         │                             ├─(click subcat)─▶ ExpandedUser
 *         │                             │
 *         │                             └─(expand all)───▶ ExpandedAll
 *         │
 *         └─(click header while open)─ any Expanded* ─▶ Closed
 *
 *     ExpandedAuto  — first-time open: primary subcategory auto-opens.
 *     ExpandedUser  — user has toggled individual subcategories (respects
 *                     their persisted choice).
 *     ExpandedAll   — "Expand all subsections" pressed.
 *
 *   • Hoists `groupProceduresBySubcategory` and rendering down to the
 *     card; procedure-row rendering is injected via `renderProcedureRow`
 *     render-prop so the heavy `ProcedureRow` component stays in its
 *     owning module.
 *
 *   • Flattens the hierarchy when a category has a single subcategory
 *     bucket (or when `shouldPreferFlatHierarchy` returns true) —
 *     eliminates one click-depth level without losing grouping metadata.
 *
 * Metadata / content:
 *   • Subtitles resolved via `resolveCategorySubtitle` (curated →
 *     admin description → synthesized subcategory list → null).
 */

import {
    memo,
    useCallback,
    useEffect,
    useMemo,
    useRef,
    useState,
    type ReactNode,
} from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronRight } from 'lucide-react';
import { CategoryCardHeader } from './CategoryCardHeader';
import {
    groupProceduresBySubcategory,
    type UnifiedCategory,
    type UnifiedSubcategoryGroup,
} from './categoryGrouping';
import {
    resolveCategorySubtitle,
    shouldPreferFlatHierarchy,
    type CategoryMetadataMap,
} from './categoryMetadata';
import { usePersistedExpandedKeys } from '@/hooks/usePersistedExpandedKeys';
import { color, glass, radius, shadow, typography } from './tokens';
import { findProcedureCategoryVisual } from '@/lib/procedureCategoryVisuals';
import type { ProcedureCategory as DbProcedureCategory } from '@/services/adminApi';
import type { PricelistAnimationConfig } from '@/hooks/usePricelistAnimations';
import type { UnifiedProcedureRow } from '@/lib/pricing/unifiedProcedureGrouping';

/* ── Constants ─────────────────────────────────────────────────────── */

const CATEGORY_SUBSECTIONS_STATE_PREFIX = 'amc-pricelist-subsections:v2:';

/* ── Public API ───────────────────────────────────────────────────── */

export type TranslateFn = (
    key: string,
    defaultOrOpts?: string | Record<string, unknown>
) => string;

export interface RenderProcedureRowContext {
    category: UnifiedCategory;
    catIndex: number;
    group: UnifiedSubcategoryGroup;
    procedure: UnifiedProcedureRow;
    procIndex: number;
}

export interface CategoryListProps {
    categories: UnifiedCategory[];
    allExpanded: boolean;
    activeLocale: string;
    t: TranslateFn;
    animConfig: PricelistAnimationConfig;
    /**
     * Injected renderer for each procedure row. Keeps UnifiedPriceList
     * in control of `ProcedureRow`'s props (`pricingDoctors`, currency,
     * animation config, …) without CategoryList needing to know them.
     */
    renderProcedureRow: (context: RenderProcedureRowContext) => ReactNode;
    /**
     * Optional source of admin-authored descriptions + icon visuals.
     * Used to populate category subtitles via the metadata fallback chain.
     */
    procedureCategories?: DbProcedureCategory[];
    /** Override the curated metadata map (primarily for testing). */
    metadata?: CategoryMetadataMap;
    /** sessionStorage prefix for persisted subcategory expansion state. */
    storagePrefix?: string;
    /** Display font-family for titles/subtitles. */
    fontFamilyDisplay?: string;
}

/* ── Component ────────────────────────────────────────────────────── */

function CategoryListImpl({
    categories,
    allExpanded,
    activeLocale,
    t,
    animConfig,
    renderProcedureRow,
    procedureCategories,
    metadata,
    storagePrefix = CATEGORY_SUBSECTIONS_STATE_PREFIX,
    fontFamilyDisplay = typography.fontFamily.display,
}: CategoryListProps) {
    return (
        <>
            {categories.map((cat, catIdx) => (
                <LazyCategoryCard
                    key={cat.category}
                    cat={cat}
                    catIdx={catIdx}
                    t={t}
                    activeLocale={activeLocale}
                    animConfig={animConfig}
                    allExpanded={allExpanded}
                    renderProcedureRow={renderProcedureRow}
                    procedureCategories={procedureCategories}
                    metadata={metadata}
                    storagePrefix={storagePrefix}
                    fontFamilyDisplay={fontFamilyDisplay}
                />
            ))}
        </>
    );
}

export const CategoryList = memo(CategoryListImpl);
CategoryList.displayName = 'CategoryList';

export default CategoryList;

/* ── Lazy Category Card (internal) ────────────────────────────────── */

interface LazyCategoryCardProps {
    cat: UnifiedCategory;
    catIdx: number;
    t: TranslateFn;
    activeLocale: string;
    animConfig: PricelistAnimationConfig;
    allExpanded: boolean;
    renderProcedureRow: (context: RenderProcedureRowContext) => ReactNode;
    procedureCategories?: DbProcedureCategory[];
    metadata?: CategoryMetadataMap;
    storagePrefix: string;
    fontFamilyDisplay: string;
}

function LazyCategoryCard({
    cat,
    catIdx,
    t,
    activeLocale,
    animConfig,
    allExpanded,
    renderProcedureRow,
    procedureCategories,
    metadata,
    storagePrefix,
    fontFamilyDisplay,
}: LazyCategoryCardProps) {
    const sentinelRef = useRef<HTMLDivElement>(null);
    const [isVisible, setIsVisible] = useState(false);
    const [categoryExpanded, setCategoryExpanded] = useState(false);
    const [userToggled, setUserToggled] = useState(false);

    /* ── Parent-driven "expand all / collapse all" sync ── */
    useEffect(() => {
        if (!userToggled) setCategoryExpanded(allExpanded);
    }, [allExpanded, userToggled]);

    /* ── Lazy enter-in-viewport ── */
    useEffect(() => {
        const el = sentinelRef.current;
        if (!el) return;
        const observer = new IntersectionObserver(
            ([entry]) => {
                if (entry.isIntersecting) {
                    setIsVisible(true);
                    observer.disconnect();
                }
            },
            { rootMargin: animConfig.preloadMargin }
        );
        observer.observe(el);
        return () => observer.disconnect();
    }, [animConfig.preloadMargin]);

    /* ── Derived data ── */
    const subcategoryGroups = useMemo(
        () =>
            groupProceduresBySubcategory(
                cat.procedures,
                t('pricing.otherProcedures', 'Other procedures'),
                activeLocale
            ),
        [activeLocale, cat.procedures, t]
    );

    const flatHierarchy = useMemo(
        () => shouldPreferFlatHierarchy(cat.category, subcategoryGroups.length, metadata),
        [cat.category, subcategoryGroups.length, metadata]
    );

    const subcategoryKeys = useMemo(
        () => subcategoryGroups.map((group) => group.key),
        [subcategoryGroups]
    );
    const categoryStorageKey = useMemo(
        () => `${storagePrefix}${cat.category}`,
        [storagePrefix, cat.category]
    );
    const [expandedSubcategoryKeys, setExpandedSubcategoryKeys] = usePersistedExpandedKeys(
        categoryStorageKey,
        subcategoryKeys,
        { defaultExpanded: 'none' }
    );

    /* ── State machine: auto-expand primary subcategory on first open ── */
    const autoSeededRef = useRef(false);
    useEffect(() => {
        if (!categoryExpanded) {
            autoSeededRef.current = false;
            return;
        }
        if (autoSeededRef.current) return;
        autoSeededRef.current = true;

        // Only seed when (a) we have multiple real subcategories (nesting
        // has navigational value) and (b) no prior user/persisted state
        // exists — otherwise we respect the stored choice.
        if (flatHierarchy) return;
        if (subcategoryGroups.length < 2) return;
        if (expandedSubcategoryKeys.length > 0) return;

        const primary = subcategoryGroups.find((group) => !group.isFallback);
        if (primary) {
            setExpandedSubcategoryKeys([primary.key]);
        }
    }, [
        categoryExpanded,
        expandedSubcategoryKeys.length,
        flatHierarchy,
        setExpandedSubcategoryKeys,
        subcategoryGroups,
    ]);

    const toggleSubcategory = useCallback(
        (groupKey: string) => {
            setExpandedSubcategoryKeys((current) =>
                current.includes(groupKey)
                    ? current.filter((key) => key !== groupKey)
                    : [...current, groupKey]
            );
        },
        [setExpandedSubcategoryKeys]
    );

    const areAllSubcategoriesExpanded =
        subcategoryGroups.length > 0 &&
        subcategoryGroups.every((group) => expandedSubcategoryKeys.includes(group.key));

    const setAllSubcategoriesExpanded = useCallback(
        (expanded: boolean) => {
            setExpandedSubcategoryKeys(expanded ? subcategoryGroups.map((group) => group.key) : []);
        },
        [setExpandedSubcategoryKeys, subcategoryGroups]
    );

    /* ── Resolve subtitle via the documented fallback chain ── */
    const subtitle = useMemo(() => {
        const dbCategory = findProcedureCategoryVisual(cat.category, procedureCategories ?? [])
            ?.name;
        const adminDescription = procedureCategories?.find(
            (row) => row.name === cat.category || row.name === dbCategory
        )?.description;

        const subcategoryLabels = subcategoryGroups
            .filter((group) => !group.isFallback)
            .map((group) => group.label);

        return resolveCategorySubtitle(cat.category, {
            dbDescription: adminDescription,
            subcategoryLabels,
            metadata,
            locale: activeLocale,
        });
    }, [cat.category, procedureCategories, subcategoryGroups, metadata, activeLocale]);

    /* ── Entrance animation + GPU hint ── */
    const entrance = animConfig.categoryEntrance(catIdx);

    if (!isVisible) {
        return <div ref={sentinelRef} className="min-h-[140px]" aria-hidden />;
    }

    return (
        <motion.div
            ref={sentinelRef}
            {...entrance}
            className="relative group"
            style={animConfig.gpuStyle}
            data-testid="category-card"
            data-category={cat.category}
        >
            {/* Outer glow */}
            <div
                className="absolute -inset-px rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none"
                style={{
                    background:
                        'linear-gradient(135deg,rgba(174,145,157,0.15) 0%,rgba(119,82,98,0.1) 50%,rgba(174,145,157,0.1) 100%)',
                    filter: 'blur(1px)',
                }}
            />

            {/* Main card */}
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
                {/* Header band */}
                <div
                    className="relative amc-cat-band"
                    style={{
                        borderBottom: categoryExpanded
                            ? '1px solid rgba(174,145,157,0.2)'
                            : undefined,
                    }}
                >
                    <div
                        className="absolute top-0 inset-x-0 h-[1px]"
                        style={{
                            background:
                                'linear-gradient(90deg,transparent 0%,rgba(174,145,157,0.5) 30%,rgba(119,82,98,0.4) 50%,rgba(174,145,157,0.5) 70%,transparent 100%)',
                        }}
                        aria-hidden
                    />

                    <CategoryCardHeader
                        title={cat.category}
                        subtitle={subtitle}
                        iconUrl={cat.iconUrl}
                        procedureCount={cat.procedures.length}
                        expanded={categoryExpanded}
                        onToggle={() => {
                            setUserToggled(true);
                            setCategoryExpanded((prev) => !prev);
                        }}
                        procedureCountLabel={t('pricing.proceduresCountLabel', 'procedures')}
                        statusLabel={
                            categoryExpanded
                                ? t('pricing.sectionOpen', 'Section open')
                                : t('pricing.tapToExpand', 'Tap to expand')
                        }
                        fontFamilyDisplay={fontFamilyDisplay}
                        showDecorativeLines={animConfig.showDecorativeLines}
                    />
                </div>

                {/* Body */}
                <AnimatePresence initial={false}>
                    {categoryExpanded && (
                        <motion.div
                            key="procedures"
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: 'auto', opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                            className="overflow-hidden"
                            style={{ contain: 'content' }}
                        >
                            <div className="px-3 pb-4 pt-3 sm:px-6 sm:pb-6 lg:px-8 lg:pb-8 space-y-3">
                                {flatHierarchy ? (
                                    <FlatProcedureList
                                        cat={cat}
                                        catIdx={catIdx}
                                        groups={subcategoryGroups}
                                        renderProcedureRow={renderProcedureRow}
                                    />
                                ) : (
                                    <NestedSubcategoryList
                                        cat={cat}
                                        catIdx={catIdx}
                                        groups={subcategoryGroups}
                                        expandedKeys={expandedSubcategoryKeys}
                                        toggleKey={toggleSubcategory}
                                        allExpanded={areAllSubcategoriesExpanded}
                                        onToggleAll={setAllSubcategoriesExpanded}
                                        t={t}
                                        fontFamilyDisplay={fontFamilyDisplay}
                                        renderProcedureRow={renderProcedureRow}
                                    />
                                )}
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>

                <div
                    className="absolute bottom-0 inset-x-0 h-[1px]"
                    style={{
                        background:
                            'linear-gradient(90deg,transparent 0%,rgba(174,145,157,0.4) 40%,rgba(119,82,98,0.3) 60%,transparent 100%)',
                    }}
                    aria-hidden
                />
            </div>
        </motion.div>
    );
}

/* ── Flat renderer (hierarchy collapsed) ──────────────────────────── */

function FlatProcedureList({
    cat,
    catIdx,
    groups,
    renderProcedureRow,
}: {
    cat: UnifiedCategory;
    catIdx: number;
    groups: UnifiedSubcategoryGroup[];
    renderProcedureRow: (context: RenderProcedureRowContext) => ReactNode;
}) {
    let runningIndex = 0;
    return (
        <div className="rounded-2xl border border-[rgba(174,145,157,0.16)] bg-[rgba(255,255,255,0.45)] px-1.5 py-1 sm:px-2">
            {groups.map((group) =>
                group.procedures.map((procedure, procIdx) => {
                    const node = (
                        <div key={`${group.key}-${procedure.id}`}>
                            {runningIndex > 0 && (
                                <div className="amc-sep mx-2 my-0.5 sm:mx-8" aria-hidden />
                            )}
                            {renderProcedureRow({
                                category: cat,
                                catIndex: catIdx,
                                group,
                                procedure,
                                procIndex: runningIndex,
                            })}
                        </div>
                    );
                    runningIndex += 1;
                    void procIdx;
                    return node;
                })
            )}
        </div>
    );
}

/* ── Nested renderer (accordion of subcategories) ─────────────────── */

function NestedSubcategoryList({
    cat,
    catIdx,
    groups,
    expandedKeys,
    toggleKey,
    allExpanded,
    onToggleAll,
    t,
    fontFamilyDisplay,
    renderProcedureRow,
}: {
    cat: UnifiedCategory;
    catIdx: number;
    groups: UnifiedSubcategoryGroup[];
    expandedKeys: string[];
    toggleKey: (groupKey: string) => void;
    allExpanded: boolean;
    onToggleAll: (expanded: boolean) => void;
    t: TranslateFn;
    fontFamilyDisplay: string;
    renderProcedureRow: (context: RenderProcedureRowContext) => ReactNode;
}) {
    return (
        <>
            {groups.length > 1 && (
                <div className="flex justify-end px-1 sm:px-2">
                    <button
                        type="button"
                        onClick={() => onToggleAll(!allExpanded)}
                        className="inline-flex items-center justify-center rounded-full px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-[#775262] transition-colors hover:text-[#5B3B4A] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#775262]/25"
                        style={{
                            background:
                                'linear-gradient(145deg,rgba(255,253,250,0.85) 0%,rgba(245,237,228,0.65) 100%)',
                            border: '1px solid rgba(119,82,98,0.18)',
                        }}
                    >
                        {allExpanded
                            ? t('pricing.collapseAllSubsections', 'Collapse all subsections')
                            : t('pricing.expandAllSubsections', 'Expand all subsections')}
                    </button>
                </div>
            )}

            {groups.map((group, groupIdx) => {
                const proceduresBefore = groups
                    .slice(0, groupIdx)
                    .reduce((sum, current) => sum + current.procedures.length, 0);
                const isExpanded = expandedKeys.includes(group.key);

                return (
                    <div key={group.key} className="space-y-1.5">
                        <div className="flex items-center gap-2 px-1 pb-0.5 pt-1.5 sm:px-2">
                            <button
                                type="button"
                                onClick={() => toggleKey(group.key)}
                                aria-expanded={isExpanded}
                                aria-label={`${group.label} ${
                                    isExpanded
                                        ? t('pricing.subsectionCollapse', 'collapse subsection')
                                        : t('pricing.subsectionExpand', 'expand subsection')
                                }`}
                                className="inline-flex min-w-0 items-center gap-2 rounded-full px-3 py-2 text-left transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#775262]/25 sm:px-3.5"
                                style={{
                                    background:
                                        'linear-gradient(145deg,rgba(255,253,250,0.82) 0%,rgba(245,237,228,0.62) 100%)',
                                    backdropFilter: glass.blurStrong,
                                    WebkitBackdropFilter: glass.blurStrong,
                                    border: `1px solid ${color.borderGlass}`,
                                    borderRadius: radius.full,
                                    boxShadow: shadow.card,
                                }}
                            >
                                <motion.div
                                    animate={{ rotate: isExpanded ? 90 : 0 }}
                                    transition={{
                                        duration: 0.2,
                                        ease: [0.22, 1, 0.36, 1],
                                    }}
                                    className="shrink-0"
                                >
                                    <ChevronRight
                                        className="h-3.5 w-3.5"
                                        style={{ color: color.textMuted }}
                                    />
                                </motion.div>
                                <span
                                    className="h-1.5 w-1.5 shrink-0 rounded-full"
                                    style={{
                                        background: color.champagne,
                                        boxShadow: `0 0 0 4px ${color.pillBg}`,
                                    }}
                                    aria-hidden
                                />
                                <span
                                    className="truncate text-[11px] font-bold uppercase tracking-[0.18em] sm:text-[12px]"
                                    style={{
                                        color: color.textHeading,
                                        fontFamily: fontFamilyDisplay,
                                    }}
                                >
                                    {group.label}
                                </span>
                            </button>

                            <div
                                className="inline-flex h-9 min-w-[2.5rem] items-center justify-center rounded-full px-3 sm:h-10 sm:min-w-[2.75rem]"
                                style={{
                                    background: color.activeCardBg,
                                    backdropFilter: glass.blur,
                                    WebkitBackdropFilter: glass.blur,
                                    border: `1px solid ${color.activeCardBorder}`,
                                    borderRadius: radius.full,
                                    boxShadow: shadow.card,
                                }}
                                aria-label={`${group.procedures.length} ${t('pricing.proceduresCountLabel', 'procedures')}`}
                            >
                                <span
                                    className="text-[13px] font-black leading-none sm:text-[15px]"
                                    style={{
                                        color: color.textHeading,
                                        fontFamily: typography.fontFamily.mono,
                                        fontVariantNumeric: 'tabular-nums',
                                    }}
                                >
                                    {group.procedures.length}
                                </span>
                            </div>

                            <div
                                className="h-px flex-1"
                                style={{ background: color.shimmerBottom }}
                                aria-hidden
                            />
                        </div>

                        <AnimatePresence initial={false}>
                            {isExpanded && (
                                <motion.div
                                    initial={{ height: 0, opacity: 0 }}
                                    animate={{ height: 'auto', opacity: 1 }}
                                    exit={{ height: 0, opacity: 0 }}
                                    transition={{
                                        duration: 0.26,
                                        ease: [0.22, 1, 0.36, 1],
                                    }}
                                    className="overflow-hidden"
                                >
                                    <div className="rounded-2xl border border-[rgba(174,145,157,0.16)] bg-[rgba(255,255,255,0.45)] px-1.5 py-1 sm:px-2">
                                        {group.procedures.map((procedure, procIdx) => (
                                            <div key={`${group.key}-${procedure.id}`}>
                                                {procIdx > 0 && (
                                                    <div
                                                        className="amc-sep mx-2 my-0.5 sm:mx-8"
                                                        aria-hidden
                                                    />
                                                )}
                                                {renderProcedureRow({
                                                    category: cat,
                                                    catIndex: catIdx,
                                                    group,
                                                    procedure,
                                                    procIndex: proceduresBefore + procIdx,
                                                })}
                                            </div>
                                        ))}
                                    </div>
                                </motion.div>
                            )}
                        </AnimatePresence>
                    </div>
                );
            })}
        </>
    );
}
