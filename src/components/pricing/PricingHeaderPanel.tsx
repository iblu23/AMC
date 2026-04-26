'use client';

import { memo, useState, type ReactNode } from 'react';
import dynamic from 'next/dynamic';
import ProcedureSearchBar from '../ProcedureSearchBar';
import DoctorFilter from './DoctorFilter';
import ViewToggle from './ViewToggle';
import { ChevronDownIcon, FolderTreeIcon, LayoutListIcon } from './PriceListIcons';
import type { PriceListFilterChip } from './priceListFilters';
import { color, typography, radius, glass, shadow } from './tokens';
import { UNIFIED_PROCEDURE_SEARCH_BAR } from '@/config/procedureSearchBar';
import type { PricingDoctor } from '@/services/api';
import type { DisplayCurrency } from '@/lib/currency';
import type { PriceListView } from './priceListViewModel';

const CurrencySelector = dynamic(() => import('../CurrencySelector'), {
    loading: () => (
        <div
            className="h-[46px] rounded-xl border border-[rgba(174,145,157,0.18)] bg-[linear-gradient(145deg,rgba(255,253,250,0.55)_0%,rgba(245,237,228,0.40)_100%)]"
            aria-hidden
        />
    ),
});

const FilterSummary = dynamic(
    () => import('./FilterSummary').then((module) => module.FilterSummary),
    {
        loading: () => null,
    }
);

export interface PricingHeaderPanelProps {
    pricingDoctors: PricingDoctor[];
    selectedCurrency: DisplayCurrency;
    selectedDoctorId: number | null;
    rateSourceLabel?: string | null;
    usingFallbackCurrency?: boolean;
    selectedCategoryKey: string | null;
    selectedSubcategoryKey: string | null;
    categoryOptions: readonly { key: string; label: string }[];
    subcategoryOptions: readonly { key: string; label: string }[];
    searchQuery: string;
    priceListFetching: boolean;
    totalProcedures: number;
    priceListView: PriceListView;
    onSearchChange: (value: string) => void;
    onCurrencyChange: (currency: DisplayCurrency) => void;
    onDoctorSelect: (doctorId: number | null) => void;
    onCategorySelect: (categoryKey: string | null) => void;
    onSubcategorySelect: (subcategoryKey: string | null) => void;
    onPriceListViewChange: (next: PriceListView) => void;
    onClearFilters: () => void;
    onConsultationCtaClick?: () => void;
    activeLang?: string;
    filterChips: readonly PriceListFilterChip[];
    t: (key: string, defaultOrOpts?: string | Record<string, unknown>) => string;
    showCurrencySelector?: boolean;
    showViewToggle?: boolean;
}

function ShimmerLine({ position }: { position: 'top' | 'bottom' }) {
    return (
        <div
            aria-hidden
            className={`pointer-events-none absolute ${position === 'top' ? 'top-0' : 'bottom-0'} inset-x-0 h-[1px] ${position === 'top' ? 'rounded-t-[2rem]' : 'rounded-b-[2rem]'}`}
            style={{
                background:
                    position === 'top'
                        ? 'linear-gradient(90deg,transparent 0%,rgba(206,163,120,0.4) 25%,rgba(174,145,157,0.55) 50%,rgba(206,163,120,0.4) 75%,transparent 100%)'
                        : 'linear-gradient(90deg,transparent 0%,rgba(174,145,157,0.35) 25%,rgba(119,82,98,0.3) 50%,rgba(174,145,157,0.35) 75%,transparent 100%)',
            }}
        />
    );
}

function GlassSeparator() {
    return (
        <div className="relative mx-5 sm:mx-6 lg:mx-8" aria-hidden>
            <div
                className="h-[1px]"
                style={{
                    background:
                        'linear-gradient(90deg,transparent 0%,rgba(206,163,120,0.12) 15%,rgba(174,145,157,0.28) 35%,rgba(119,82,98,0.22) 50%,rgba(174,145,157,0.28) 65%,rgba(206,163,120,0.12) 85%,transparent 100%)',
                }}
            />
            <div
                className="absolute inset-x-[20%] top-0 h-[1px]"
                style={{
                    background:
                        'linear-gradient(90deg,transparent 0%,rgba(255,255,255,0.45) 30%,rgba(255,255,255,0.6) 50%,rgba(255,255,255,0.45) 70%,transparent 100%)',
                }}
            />
        </div>
    );
}

function Section({ children }: { children: ReactNode }) {
    return <div className="px-5 py-4 sm:px-6 sm:py-5 lg:px-8">{children}</div>;
}

function InlineFilterSelect({
    ariaLabel,
    value,
    options,
    onChange,
    allOptionLabel,
    leadingIcon,
    dataTestId,
}: {
    ariaLabel: string;
    value: string | null;
    options: readonly { key: string; label: string }[];
    onChange: (next: string | null) => void;
    allOptionLabel: string;
    leadingIcon?: ReactNode;
    dataTestId?: string;
}) {
    return (
        <div
            className="relative flex h-[46px] w-full items-center rounded-xl border"
            style={{
                background:
                    'linear-gradient(145deg, rgba(255,253,250,0.55) 0%, rgba(245,237,228,0.40) 100%)',
                backdropFilter: 'blur(12px) saturate(160%)',
                WebkitBackdropFilter: 'blur(12px) saturate(160%)',
                borderColor: 'rgba(174,145,157,0.18)',
                boxShadow:
                    'inset 0 1px 0 rgba(255,255,255,0.50), 0 2px 8px -4px rgba(63,33,46,0.05)',
            }}
        >
            {leadingIcon ? (
                <span
                    className="pointer-events-none absolute left-3 flex h-4 w-4 items-center justify-center text-[#775262]"
                    aria-hidden
                >
                    {leadingIcon}
                </span>
            ) : null}
            <select
                aria-label={ariaLabel}
                value={value ?? ''}
                data-testid={dataTestId}
                onChange={(event) => onChange(event.target.value || null)}
                className="h-full w-full appearance-none rounded-xl bg-transparent pr-10 text-[12px] font-semibold uppercase tracking-[0.12em] text-[#5B3B4A] outline-none"
                style={{
                    fontFamily: typography.fontFamily.display,
                    paddingLeft: leadingIcon ? '2.5rem' : '0.875rem',
                }}
            >
                <option value="">{allOptionLabel}</option>
                {options.map((option) => (
                    <option key={option.key} value={option.key}>
                        {option.label}
                    </option>
                ))}
            </select>
            <span
                className="pointer-events-none absolute right-3 flex h-4 w-4 items-center justify-center text-[#866877]"
                aria-hidden
            >
                <ChevronDownIcon className="h-3.5 w-3.5" />
            </span>
        </div>
    );
}

function CurrencySelectorShell({
    selectedCurrency,
    loading,
    onActivate,
    t,
}: {
    selectedCurrency: DisplayCurrency;
    loading: boolean;
    onActivate: () => void;
    t: (key: string, defaultOrOpts?: string | Record<string, unknown>) => string;
}) {
    return (
        <button
            type="button"
            onClick={onActivate}
            onFocus={onActivate}
            onMouseEnter={onActivate}
            className="flex h-[46px] w-full items-center justify-between rounded-xl border px-3 text-left text-[12px] font-semibold uppercase tracking-[0.12em] text-[#5B3B4A] transition-all duration-200 ease-in-out"
            style={{
                background:
                    'linear-gradient(145deg, rgba(255,253,250,0.55) 0%, rgba(245,237,228,0.40) 100%)',
                backdropFilter: 'blur(12px) saturate(160%)',
                WebkitBackdropFilter: 'blur(12px) saturate(160%)',
                borderColor: 'rgba(174,145,157,0.18)',
                boxShadow:
                    'inset 0 1px 0 rgba(255,255,255,0.50), 0 2px 8px -4px rgba(63,33,46,0.05)',
            }}
            aria-label={t('pricing.currencySelectorTriggerAria', {
                defaultValue: 'Load currency selector for {currency}',
                currency: selectedCurrency,
            })}
        >
            <span>{selectedCurrency}</span>
            <span className="text-[10px] tracking-[0.16em] text-[#866877]">
                {loading ? '...' : t('pricing.currencyShortLabel', 'Currency')}
            </span>
        </button>
    );
}

function PricingHeaderPanel({
    pricingDoctors,
    selectedCurrency,
    selectedDoctorId,
    usingFallbackCurrency = false,
    selectedCategoryKey,
    selectedSubcategoryKey,
    categoryOptions,
    subcategoryOptions,
    searchQuery,
    priceListFetching,
    totalProcedures,
    priceListView,
    onSearchChange,
    onCurrencyChange,
    onDoctorSelect,
    onCategorySelect,
    onSubcategorySelect,
    onPriceListViewChange,
    onClearFilters,
    filterChips,
    t,
    showCurrencySelector = true,
    showViewToggle = true,
}: PricingHeaderPanelProps) {
    const [isCurrencySelectorOpen, setIsCurrencySelectorOpen] = useState(false);

    return (
        <div
            className="relative z-40 mt-10 mb-6 overflow-visible"
            style={{
                fontSizeAdjust: 0.5,
                background:
                    'linear-gradient(145deg,rgba(250,248,245,0.82) 0%,rgba(246,240,236,0.76) 60%,rgba(243,237,231,0.70) 100%)',
                backdropFilter: glass.blurStrong,
                WebkitBackdropFilter: glass.blurStrong,
                border: '1px solid rgba(174,145,157,0.20)',
                boxShadow: `${shadow.panel}, 0 0 0 0.5px rgba(255,255,255,0.35) inset`,
                borderRadius: radius['2xl'],
            }}
            role="region"
            aria-label={t('pricing.headerRegion', 'Price list filters')}
        >
            <ShimmerLine position="top" />

            {filterChips.length > 0 && (
                <>
                    <div
                        className="px-5 py-3 sm:px-6 sm:py-4 lg:px-8"
                        data-testid="filter-feedback-bar"
                    >
                        <FilterSummary
                            chips={[...filterChips]}
                            onClearAll={onClearFilters}
                            t={t}
                            compact
                        />
                    </div>
                    <GlassSeparator />
                </>
            )}

            <Section>
                <DoctorFilter
                    doctors={pricingDoctors}
                    selectedDoctorId={selectedDoctorId}
                    onSelect={onDoctorSelect}
                    t={t}
                />
            </Section>

            <GlassSeparator />

            <Section>
                <ProcedureSearchBar
                    value={searchQuery}
                    onChange={onSearchChange}
                    id={UNIFIED_PROCEDURE_SEARCH_BAR.ids.priceList}
                    className="w-full"
                    searchIconClassName="text-[#4A2236] group-focus-within/search:text-[#3A1829]"
                    hideLabel
                    label={t(
                        UNIFIED_PROCEDURE_SEARCH_BAR.i18n.labelKey,
                        UNIFIED_PROCEDURE_SEARCH_BAR.i18n.labelFallback
                    )}
                    fontFamily={typography.fontFamily.display}
                    placeholder={t(
                        UNIFIED_PROCEDURE_SEARCH_BAR.i18n.placeholderKey,
                        UNIFIED_PROCEDURE_SEARCH_BAR.i18n.placeholderFallback
                    )}
                    clearSearchAriaLabel={t(
                        UNIFIED_PROCEDURE_SEARCH_BAR.i18n.clearSearchKey,
                        UNIFIED_PROCEDURE_SEARCH_BAR.i18n.clearSearchFallback
                    )}
                />
            </Section>

            <GlassSeparator />

            <div
                className="px-5 py-4 sm:px-6 sm:py-5 lg:px-8"
                data-testid="price-list-header-toolbar"
            >
                <div
                    className={`grid min-w-0 grid-cols-1 gap-2 overflow-visible sm:items-center sm:gap-3 lg:gap-4 ${
                        showCurrencySelector
                            ? 'sm:grid-cols-[minmax(0,13rem)_minmax(0,1fr)_auto] lg:grid-cols-[minmax(0,14rem)_minmax(0,1fr)_auto]'
                            : 'sm:grid-cols-[minmax(0,1fr)_auto]'
                    }`}
                    style={{
                        background:
                            'linear-gradient(145deg, rgba(255,253,250,0.55) 0%, rgba(245,237,228,0.40) 100%)',
                        backdropFilter: 'blur(12px) saturate(160%)',
                        WebkitBackdropFilter: 'blur(12px) saturate(160%)',
                        border: '1px solid rgba(174,145,157,0.18)',
                        borderRadius: '0.75rem',
                        boxShadow:
                            'inset 0 1px 0 rgba(255,255,255,0.50), 0 2px 8px -4px rgba(63,33,46,0.05)',
                        padding: '0.75rem 1rem',
                    }}
                >
                    {showCurrencySelector ? (
                        <div className="min-w-0 w-full">
                            <div className="relative z-[50] w-full">
                                {isCurrencySelectorOpen ? (
                                    <CurrencySelector
                                        value={selectedCurrency}
                                        onChange={onCurrencyChange}
                                        loading={priceListFetching}
                                        searchable={true}
                                        portalDropdown
                                    />
                                ) : (
                                    <CurrencySelectorShell
                                        selectedCurrency={selectedCurrency}
                                        loading={priceListFetching}
                                        onActivate={() => setIsCurrencySelectorOpen(true)}
                                        t={t}
                                    />
                                )}
                            </div>
                        </div>
                    ) : null}

                    <div className="grid min-w-0 w-full grid-cols-1 gap-2 sm:grid-cols-2 sm:gap-3">
                        <div className="min-w-0 w-full">
                            <InlineFilterSelect
                                ariaLabel={t('pricing.categoryFilterLabel', 'Category')}
                                value={selectedCategoryKey}
                                options={categoryOptions}
                                onChange={onCategorySelect}
                                allOptionLabel={t('pricing.allCategories', 'All categories')}
                                leadingIcon={<FolderTreeIcon className="h-3.5 w-3.5" aria-hidden />}
                                dataTestId="price-list-category-filter"
                            />
                        </div>

                        <div className="min-w-0 w-full">
                            <InlineFilterSelect
                                ariaLabel={t('pricing.subcategoryFilterLabel', 'Subcategory')}
                                value={selectedSubcategoryKey}
                                options={subcategoryOptions}
                                onChange={onSubcategorySelect}
                                allOptionLabel={t('pricing.allSubcategories', 'All subcategories')}
                                leadingIcon={<LayoutListIcon className="h-3.5 w-3.5" aria-hidden />}
                                dataTestId="price-list-subcategory-filter"
                            />
                        </div>

                        {usingFallbackCurrency && (
                            <div
                                className="col-span-full inline-flex max-w-full items-center rounded-full px-2.5 py-1 text-[9px] font-semibold tracking-[0.12em] transition-all duration-200 ease-in-out sm:px-3 sm:py-1.5 sm:text-[10px]"
                                style={{
                                    fontFamily: typography.fontFamily.display,
                                    color: color.textLabel,
                                    background:
                                        'linear-gradient(145deg,rgba(255,253,250,0.70) 0%,rgba(245,237,228,0.55) 100%)',
                                    border: '1px solid rgba(174,145,157,0.18)',
                                    boxShadow:
                                        'inset 0 1px 0 rgba(255,255,255,0.50), 0 1px 4px -2px rgba(63,33,46,0.06)',
                                    whiteSpace: 'nowrap',
                                }}
                            >
                                {t('pricing.currencyFallbackNotice')}
                            </div>
                        )}
                    </div>

                    {showViewToggle && totalProcedures > 0 && (
                        <div className="flex w-full items-center justify-center sm:w-auto sm:justify-end">
                            <ViewToggle
                                value={priceListView}
                                onChange={onPriceListViewChange}
                                t={t}
                            />
                        </div>
                    )}
                </div>
            </div>

            <ShimmerLine position="bottom" />
        </div>
    );
}

export default memo(PricingHeaderPanel);
