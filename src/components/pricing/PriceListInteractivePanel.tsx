'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { ChevronRight, Search, User } from 'lucide-react';
import type { ReactNode } from 'react';
import type { PricingDoctor, PriceCategory } from '@/services/api';
import type { ProcedureCategory as DbProcedureCategory } from '@/services/adminApi';
import type { PricelistAnimationConfig } from '@/hooks/usePricelistAnimations';
import type { UnifiedCategory, UnifiedSubcategoryGroup } from './categoryGrouping';
import type { PriceListRow, PriceListView } from './priceListViewModel';
import type { DisplayCurrency } from '@/lib/currency';
import type { UnifiedProcedureRow } from '@/lib/pricing/unifiedProcedureGrouping';
import type { PriceListFilterChip } from './priceListFilters';
import PricingHeaderPanel from './PricingHeaderPanel';
import RefreshIndicator from './RefreshIndicator';
import ListView from './ListView';
import CategoryList from './CategoryList';
import { ResultsEmptyState } from './ResultsCounter';
import { color, glass, radius, shadow, typography } from './tokens';
import { SkeletonBox } from '@/components/SkeletonLoader';

type TranslateFn = (key: string, defaultOrOpts?: string | Record<string, unknown>) => string;

type PriceListInteractivePanelProps = {
    pricingDoctors: PricingDoctor[];
    selectedCurrency: DisplayCurrency;
    selectedDoctorId: number | null;
    rateSourceLabel: string | null;
    usingFallbackCurrency: boolean;
    selectedCategoryKey: string | null;
    selectedSubcategoryKey: string | null;
    categoryOptions: Array<{ key: string; label: string }>;
    subcategoryOptions: Array<{ key: string; label: string }>;
    searchQuery: string;
    priceListFetching: boolean;
    totalProcedures: number;
    priceListView: PriceListView;
    activeLang: string;
    filterChips: PriceListFilterChip[];
    t: TranslateFn;
    onSearchChange: (value: string) => void;
    onCurrencyChange: (currency: DisplayCurrency) => void;
    onDoctorSelect: (doctorId: number | null) => void;
    onCategorySelect: (categoryKey: string | null) => void;
    onSubcategorySelect: (subcategoryKey: string | null) => void;
    onPriceListViewChange: (view: PriceListView) => void;
    onClearFilters: () => void;
    onConsultationCtaClick: () => void;
    isLoading: boolean;
    error?: string | null;
    liveUpdateNoticeVisible: boolean;
    prices?: PriceCategory[] | null;
    currencySwitchInFlight: boolean;
    listReady: boolean;
    isSearchActive: boolean;
    groupedSearchResults: UnifiedSubcategoryGroup[];
    toggleAllSearchSubcategories: () => void;
    areAllSearchSubcategoriesExpanded: boolean;
    toggleSearchSubcategory: (key: string) => void;
    expandedSearchSubcategoryKeys: string[];
    selectedDoctorName?: string | null;
    animConfig: PricelistAnimationConfig;
    flatPriceListRows: PriceListRow[];
    sortedFilteredCategories: UnifiedCategory[];
    allExpanded: boolean;
    procedureCategories: DbProcedureCategory[];
    resultsMotionKey: string;
    renderProcedureRow: (args: {
        procedure: UnifiedProcedureRow;
        catIndex: number;
        procIndex: number;
    }) => ReactNode;
};

export function PriceListInteractivePanel({
    pricingDoctors,
    selectedCurrency,
    selectedDoctorId,
    rateSourceLabel,
    usingFallbackCurrency,
    selectedCategoryKey,
    selectedSubcategoryKey,
    categoryOptions,
    subcategoryOptions,
    searchQuery,
    priceListFetching,
    totalProcedures,
    priceListView,
    activeLang,
    filterChips,
    t,
    onSearchChange,
    onCurrencyChange,
    onDoctorSelect,
    onCategorySelect,
    onSubcategorySelect,
    onPriceListViewChange,
    onClearFilters,
    onConsultationCtaClick,
    isLoading,
    error,
    liveUpdateNoticeVisible,
    prices,
    currencySwitchInFlight,
    listReady,
    isSearchActive,
    groupedSearchResults,
    toggleAllSearchSubcategories,
    areAllSearchSubcategoriesExpanded,
    toggleSearchSubcategory,
    expandedSearchSubcategoryKeys,
    selectedDoctorName,
    animConfig,
    flatPriceListRows,
    sortedFilteredCategories,
    allExpanded,
    procedureCategories,
    resultsMotionKey,
    renderProcedureRow,
}: PriceListInteractivePanelProps) {
    return (
        <>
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
                    onSearchChange={onSearchChange}
                    onCurrencyChange={onCurrencyChange}
                    onDoctorSelect={onDoctorSelect}
                    onCategorySelect={onCategorySelect}
                    onSubcategorySelect={onSubcategorySelect}
                    onPriceListViewChange={onPriceListViewChange}
                    onClearFilters={onClearFilters}
                    onConsultationCtaClick={onConsultationCtaClick}
                    activeLang={activeLang}
                    filterChips={filterChips}
                    t={t}
                />
                {(priceListFetching || liveUpdateNoticeVisible) && prices && prices.length > 0 && (
                    <RefreshIndicator
                        isRefreshing={true}
                        message={
                            liveUpdateNoticeVisible
                                ? t('pricing.liveUpdateNotice', 'Live price update applied')
                                : currencySwitchInFlight
                                  ? t('pricing.currencyUpdatingNotice', 'Updating prices...')
                                : undefined
                        }
                    />
                )}
            </div>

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

            {error && (
                <div className="py-16 text-center">
                    <div className="inline-block rounded-2xl border border-red-200/60 bg-red-50/80 px-6 py-4 text-red-500 text-sm font-medium backdrop-blur-sm">
                        {error}
                    </div>
                </div>
            )}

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
                        <p className="text-lg font-light text-[#8F7481]">{t('pricing.emptyState')}</p>
                    </div>
                )}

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
                            {selectedDoctorName
                                ? t('pricing.noDoctorProceduresNamed', {
                                      defaultValue:
                                          'No procedures are associated with {doctorName}.',
                                      doctorName: selectedDoctorName,
                                  })
                                : t(
                                      'pricing.noDoctorProcedures',
                                      'No procedures are associated with this doctor.'
                                  )}
                        </p>
                        <button
                            type="button"
                            onClick={onClearFilters}
                            className="mt-4 text-sm font-semibold text-[#866877] underline underline-offset-4 decoration-[#866877]/40 transition-colors duration-150 hover:text-[#775262]"
                        >
                            {t('pricing.filterSummary.clearAll', 'Wyczyść wszystkie')}
                        </button>
                    </div>
                )}

            {!isLoading && !error && totalProcedures === 0 && searchQuery.trim().length > 0 && (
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
                        {t('pricing.noSearchResults', 'No procedures match your search.')}
                    </p>
                    <button
                        type="button"
                        onClick={onClearFilters}
                        className="mt-4 text-sm font-semibold text-[#866877] underline underline-offset-4 decoration-[#866877]/40 transition-colors duration-150 hover:text-[#775262]"
                    >
                        {t('pricing.filterSummary.clearAll', 'Wyczyść wszystkie')}
                    </button>
                </div>
            )}

            <div
                className="space-y-6"
                style={{
                    contain: 'layout style paint',
                    contentVisibility: 'auto',
                    containIntrinsicSize: '1px 1200px',
                }}
            >
                {!listReady ? (
                    <div className="space-y-3" aria-busy="true" aria-label="Loading price list">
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
                                        .reduce((sum, current) => sum + current.procedures.length, 0);
                                    const isSubcategoryExpanded = expandedSearchSubcategoryKeys.includes(
                                        group.key
                                    );

                                    return (
                                        <div key={`search-${group.key}`} className="space-y-1.5">
                                            <div className="flex items-center gap-2 px-1 sm:px-2 pt-1.5 pb-0.5">
                                                <button
                                                    type="button"
                                                    onClick={() => toggleSearchSubcategory(group.key)}
                                                    className="inline-flex min-w-0 items-center gap-2.5 rounded-full px-4 py-2.5 sm:px-4 sm:py-3 text-left transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#775262]/25"
                                                    aria-expanded={isSubcategoryExpanded}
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
                                                        animate={{
                                                            rotate: isSubcategoryExpanded ? 90 : 0,
                                                        }}
                                                        transition={{
                                                            duration: 0.2,
                                                            ease: [0.22, 1, 0.36, 1],
                                                        }}
                                                        className="shrink-0"
                                                    >
                                                        <ChevronRight
                                                            className="h-4 w-4"
                                                            style={{ color: color.textMuted }}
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
                                                            fontFamily: typography.fontFamily.display,
                                                        }}
                                                    >
                                                        {group.label}
                                                    </span>
                                                </button>
                                                <div
                                                    className="h-px flex-1"
                                                    style={{ background: color.shimmerBottom }}
                                                    aria-hidden
                                                />
                                            </div>

                                            <AnimatePresence initial={false}>
                                                {isSubcategoryExpanded && (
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
                                                            {group.procedures.map((proc, procIdx) => (
                                                                <div key={`${group.key}-${proc.id}`}>
                                                                    {procIdx > 0 && (
                                                                        <div className="amc-sep mx-2 sm:mx-8 my-0.5" />
                                                                    )}
                                                                    {renderProcedureRow({
                                                                        procedure: proc,
                                                                        catIndex: 0,
                                                                        procIndex:
                                                                            proceduresBefore + procIdx,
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
                            </div>
                        </div>
                    </div>
                ) : totalProcedures === 0 &&
                  (searchQuery.trim().length > 0 || selectedDoctorId !== null) ? (
                    <ResultsEmptyState t={t} onClearFilters={onClearFilters} />
                ) : (
                    <AnimatePresence mode="wait" initial={false}>
                        <motion.div
                            key={resultsMotionKey}
                            initial={{ opacity: 0, y: 6 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -4 }}
                            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                            data-testid="price-list-results-motion"
                        >
                            {priceListView === 'list' ? (
                                <ListView
                                    rows={flatPriceListRows}
                                    selectedCurrency={selectedCurrency}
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
                                    renderProcedureRow={({ catIndex, procedure, procIndex }) =>
                                        renderProcedureRow({ procedure, catIndex, procIndex })
                                    }
                                />
                            )}
                        </motion.div>
                    </AnimatePresence>
                )}
            </div>
        </>
    );
}
