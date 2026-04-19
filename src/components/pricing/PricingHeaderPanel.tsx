'use client';

import type { ChangeEvent, ReactNode } from 'react';
import ProcedureSearchBar from '../ProcedureSearchBar';
import CurrencySelector from '../CurrencySelector';
import DoctorFilter from './DoctorFilter';
import FilterSummary from './FilterSummary';
import ViewToggle from './ViewToggle';
import type { PriceListFilterChip } from './priceListFilters';
import { color, typography, radius, glass, shadow } from './tokens';
import { UNIFIED_PROCEDURE_SEARCH_BAR } from '@/config/procedureSearchBar';
import type { PricingDoctor } from '@/services/api';
import type { DisplayCurrency } from '@/lib/currency';
import type { PriceListView } from './priceListViewModel';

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

export default function PricingHeaderPanel({
    pricingDoctors,
    selectedCurrency,
    selectedDoctorId,
    rateSourceLabel,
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
}: PricingHeaderPanelProps) {
    const handleCategoryChange = (event: ChangeEvent<HTMLSelectElement>) => {
        const value = event.target.value;
        onCategorySelect(value.length > 0 ? value : null);
    };

    const handleSubcategoryChange = (event: ChangeEvent<HTMLSelectElement>) => {
        const value = event.target.value;
        onSubcategorySelect(value.length > 0 ? value : null);
    };

    return (
        <div
            className="relative z-40 mt-12 mb-8 overflow-visible"
            style={{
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
                    <div className="px-5 py-3 sm:px-6 sm:py-4 lg:px-8" data-testid="filter-feedback-bar">
                        <FilterSummary chips={[...filterChips]} onClearAll={onClearFilters} t={t} compact />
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

            <div className="px-5 py-4 sm:px-6 sm:py-5 lg:px-8" data-testid="price-list-header-toolbar">
                <div
                    className="flex min-w-0 flex-row flex-wrap items-center gap-2 overflow-visible sm:gap-3 lg:flex-nowrap lg:gap-4"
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
                    <div className="flex min-w-0 shrink-0 items-center gap-2 sm:gap-3">
                        <div className="relative z-[50] w-[min(100%,12rem)] shrink-0 sm:w-[min(100%,13rem)] lg:w-[min(100%,14rem)] lg:min-w-[10.5rem]">
                            <CurrencySelector
                                value={selectedCurrency}
                                onChange={onCurrencyChange}
                                loading={priceListFetching}
                                searchable={true}
                                portalDropdown
                            />
                        </div>

                        {selectedCurrency !== 'PLN' && (
                            <div
                                className="hidden xl:inline-flex max-w-[20rem] items-center rounded-full px-3 py-1.5 text-[10px] font-semibold tracking-[0.12em] transition-all duration-200 ease-in-out"
                                style={{
                                    fontFamily: typography.fontFamily.display,
                                    color: color.textLabel,
                                    background:
                                        'linear-gradient(145deg,rgba(255,253,250,0.70) 0%,rgba(245,237,228,0.55) 100%)',
                                    backdropFilter: 'blur(8px)',
                                    WebkitBackdropFilter: 'blur(8px)',
                                    border: '1px solid rgba(174,145,157,0.18)',
                                    boxShadow:
                                        'inset 0 1px 0 rgba(255,255,255,0.50), 0 1px 4px -2px rgba(63,33,46,0.06)',
                                    whiteSpace: 'nowrap',
                                }}
                            >
                                {t('pricing.rateSource', {
                                    source: rateSourceLabel ?? t('pricing.rateSourceUnavailable'),
                                })}
                            </div>
                        )}
                    </div>

                    <div className="flex min-w-0 min-h-0 flex-1 flex-wrap items-center justify-center gap-1.5 overflow-hidden sm:gap-2 lg:flex-nowrap lg:overflow-visible">
                        <select
                            aria-label={t('pricing.categoryFilterLabel', 'Category')}
                            value={selectedCategoryKey ?? ''}
                            onChange={handleCategoryChange}
                            className="h-10 min-w-[10.5rem] rounded-full px-3 text-[12px] font-semibold outline-none transition-all duration-200 ease-in-out focus-visible:ring-2 focus-visible:ring-[#775262]/30"
                            style={{
                                color: color.textHeading,
                                background:
                                    'linear-gradient(145deg,rgba(255,253,250,0.78) 0%,rgba(245,237,228,0.60) 100%)',
                                border: '1px solid rgba(174,145,157,0.18)',
                                boxShadow:
                                    'inset 0 1px 0 rgba(255,255,255,0.60), 0 2px 8px -4px rgba(63,33,46,0.06)',
                                fontFamily: typography.fontFamily.display,
                            }}
                        >
                            <option value="">{t('pricing.allCategories', 'All categories')}</option>
                            {categoryOptions.map((option) => (
                                <option key={option.key} value={option.key}>
                                    {option.label}
                                </option>
                            ))}
                        </select>

                        <select
                            aria-label={t('pricing.subcategoryFilterLabel', 'Subcategory')}
                            value={selectedSubcategoryKey ?? ''}
                            onChange={handleSubcategoryChange}
                            className="h-10 min-w-[11rem] rounded-full px-3 text-[12px] font-semibold outline-none transition-all duration-200 ease-in-out focus-visible:ring-2 focus-visible:ring-[#775262]/30"
                            style={{
                                color: color.textHeading,
                                background:
                                    'linear-gradient(145deg,rgba(255,253,250,0.78) 0%,rgba(245,237,228,0.60) 100%)',
                                border: '1px solid rgba(174,145,157,0.18)',
                                boxShadow:
                                    'inset 0 1px 0 rgba(255,255,255,0.60), 0 2px 8px -4px rgba(63,33,46,0.06)',
                                fontFamily: typography.fontFamily.display,
                            }}
                        >
                            <option value="">{t('pricing.allSubcategories', 'All subcategories')}</option>
                            {subcategoryOptions.map((option) => (
                                <option key={option.key} value={option.key}>
                                    {option.label}
                                </option>
                            ))}
                        </select>

                        {usingFallbackCurrency && (
                            <div
                                className="inline-flex max-w-full shrink items-center rounded-full px-2.5 py-1 text-[9px] font-semibold tracking-[0.12em] transition-all duration-200 ease-in-out sm:px-3 sm:py-1.5 sm:text-[10px]"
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

                    {totalProcedures > 0 && (
                        <div className="flex shrink-0 items-center">
                            <ViewToggle value={priceListView} onChange={onPriceListViewChange} t={t} />
                        </div>
                    )}
                </div>
            </div>

            <ShimmerLine position="bottom" />
        </div>
    );
}
