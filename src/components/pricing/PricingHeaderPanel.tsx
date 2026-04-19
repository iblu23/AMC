'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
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
import { ChevronDown } from 'lucide-react';

/* ── Props ────────────────────────────────────────────────────────── */

export interface PricingHeaderPanelProps {
    /* Data */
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

    /* Callbacks */
    onSearchChange: (value: string) => void;
    onCurrencyChange: (currency: DisplayCurrency) => void;
    onDoctorSelect: (doctorId: number | null) => void;
    onCategorySelect: (categoryKey: string | null) => void;
    onSubcategorySelect: (subcategoryKey: string | null) => void;
    onPriceListViewChange: (next: PriceListView) => void;
    onClearFilters: () => void;
    onConsultationCtaClick?: () => void;
    activeLang?: string;

    /** Active filter chips (search, doctor, …) — top of header when non-empty. */
    filterChips: readonly PriceListFilterChip[];

    /* i18n */
    t: (key: string, defaultOrOpts?: string | Record<string, unknown>) => string;
}

/* ── Shimmer line sub-component ──────────────────────────────────── */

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

/* ── Glass separator ──────────────────────────────────────────────── */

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
            {/* Subtle champagne highlight overlay */}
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

/* ── Section wrapper ──────────────────────────────────────────────── */

function Section({
    children,
    className = '',
    testId,
}: {
    children: React.ReactNode;
    className?: string;
    testId?: string;
}) {
    return (
        <div className={`px-5 py-4 sm:px-6 sm:py-5 lg:px-8 ${className}`} data-testid={testId}>
            {children}
        </div>
    );
}

function PremiumSelectField({
    label,
    ariaLabel,
    value,
    onChange,
    options,
    allLabel,
}: {
    label: string;
    ariaLabel: string;
    value: string | null;
    onChange: (nextValue: string | null) => void;
    options: readonly { key: string; label: string }[];
    allLabel: string;
}) {
    const [isOpen, setIsOpen] = useState(false);
    const containerRef = useRef<HTMLDivElement>(null);

    const selectedLabel = useMemo(() => {
        if (!value) return allLabel;
        return options.find((option) => option.key === value)?.label ?? allLabel;
    }, [value, options, allLabel]);

    useEffect(() => {
        const onOutsideMouseDown = (event: MouseEvent) => {
            const target = event.target as Node;
            if (!containerRef.current?.contains(target)) {
                setIsOpen(false);
            }
        };

        document.addEventListener('mousedown', onOutsideMouseDown);
        return () => {
            document.removeEventListener('mousedown', onOutsideMouseDown);
        };
    }, []);

    const handleSelect = (nextValue: string | null) => {
        onChange(nextValue);
        setIsOpen(false);
    };

    return (
        <label className="flex min-w-[11rem] max-w-full flex-col gap-1" aria-label={ariaLabel}>
            <span
                className="pl-1 text-[10px] font-semibold uppercase tracking-[0.12em]"
                style={{
                    color: color.textMuted,
                    fontFamily: typography.fontFamily.display,
                }}
            >
                {label}
            </span>

            <div ref={containerRef} className="relative">
                <div
                    className="group relative h-10 overflow-hidden rounded-full transition-all duration-200 ease-in-out"
                    style={{
                        background:
                            'linear-gradient(145deg,rgba(255,253,250,0.84) 0%,rgba(245,237,228,0.66) 100%)',
                        backdropFilter: 'blur(12px) saturate(155%)',
                        WebkitBackdropFilter: 'blur(12px) saturate(155%)',
                        border: '1px solid rgba(174,145,157,0.2)',
                        boxShadow:
                            'inset 0 1px 0 rgba(255,255,255,0.74), 0 3px 12px -6px rgba(63,33,46,0.16)',
                    }}
                >
                    <div
                        aria-hidden
                        className="pointer-events-none absolute inset-x-2 top-0 h-[1px]"
                        style={{
                            background:
                                'linear-gradient(90deg,transparent 0%,rgba(255,255,255,0.65) 50%,transparent 100%)',
                        }}
                    />
                    <button
                        type="button"
                        onClick={() => setIsOpen((prev) => !prev)}
                        onKeyDown={(event) => {
                            if (event.key === 'Escape') {
                                setIsOpen(false);
                            }
                        }}
                        className="h-full w-full rounded-full bg-transparent px-3 pr-9 text-left text-[12px] font-semibold outline-none transition-all duration-200 ease-in-out focus-visible:ring-2 focus-visible:ring-[#775262]/30"
                        style={{
                            color: color.textHeading,
                            fontFamily: typography.fontFamily.display,
                        }}
                        aria-haspopup="listbox"
                        aria-expanded={isOpen}
                        aria-label={ariaLabel}
                    >
                        {selectedLabel}
                    </button>
                    <div
                        aria-hidden
                        className="pointer-events-none absolute inset-y-0 right-2 flex items-center"
                        style={{ color: color.textMuted }}
                    >
                        <ChevronDown
                            className={`h-3.5 w-3.5 transition-all duration-200 ease-in-out group-hover:translate-y-[1px] ${isOpen ? 'rotate-180' : 'rotate-0'}`}
                        />
                    </div>
                </div>

                {isOpen && (
                    <div
                        role="listbox"
                        className="absolute left-0 right-0 z-[80] mt-2 overflow-hidden rounded-2xl"
                        style={{
                            background:
                                'linear-gradient(160deg,rgba(255,253,250,0.94) 0%,rgba(252,248,242,0.9) 45%,rgba(250,245,238,0.86) 100%)',
                            backdropFilter: glass.blurStrong,
                            WebkitBackdropFilter: glass.blurStrong,
                            border: '1px solid rgba(206,163,120,0.22)',
                            boxShadow: shadow.dropdown,
                        }}
                    >
                        <div
                            aria-hidden
                            className="pointer-events-none absolute inset-x-3 top-0 h-[1px]"
                            style={{
                                background:
                                    'linear-gradient(90deg,transparent 0%,rgba(255,255,255,0.75) 50%,transparent 100%)',
                            }}
                        />

                        <div className="max-h-64 overflow-auto p-1.5">
                            <button
                                type="button"
                                onClick={() => handleSelect(null)}
                                className="w-full rounded-xl px-3 py-2 text-left text-[12px] font-semibold transition-all duration-200 ease-in-out focus:outline-none focus-visible:ring-2 focus-visible:ring-[#775262]/30"
                                style={{
                                    color: color.textHeading,
                                    fontFamily: typography.fontFamily.display,
                                    background:
                                        value == null
                                            ? 'linear-gradient(145deg,rgba(119,82,98,0.16) 0%,rgba(174,145,157,0.12) 100%)'
                                            : 'transparent',
                                    border:
                                        value == null
                                            ? '1px solid rgba(119,82,98,0.24)'
                                            : '1px solid transparent',
                                }}
                            >
                                {allLabel}
                            </button>

                            {options.map((option) => {
                                const isActive = value === option.key;
                                return (
                                    <button
                                        key={option.key}
                                        type="button"
                                        onClick={() => handleSelect(option.key)}
                                        className="mt-1 w-full rounded-xl px-3 py-2 text-left text-[12px] font-semibold transition-all duration-200 ease-in-out focus:outline-none focus-visible:ring-2 focus-visible:ring-[#775262]/30"
                                        style={{
                                            color: color.textHeading,
                                            fontFamily: typography.fontFamily.display,
                                            background: isActive
                                                ? 'linear-gradient(145deg,rgba(119,82,98,0.16) 0%,rgba(174,145,157,0.12) 100%)'
                                                : 'transparent',
                                            border: isActive
                                                ? '1px solid rgba(119,82,98,0.24)'
                                                : '1px solid transparent',
                                        }}
                                    >
                                        {option.label}
                                    </button>
                                );
                            })}
                        </div>
                    </div>
                )}
            </div>
        </label>
    );
}

/* ── Main Component ──────────────────────────────────────────────── */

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
    const handleCategoryChange = (nextValue: string | null) => {
        onCategorySelect(nextValue);
    };

    const handleSubcategoryChange = (nextValue: string | null) => {
        onSubcategorySelect(nextValue);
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

            {/* ─── Active filter chips (above doctor + search) ─── */}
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

            {/* ─── Doctor filter section ─── */}
            <Section>
                <DoctorFilter
                    doctors={pricingDoctors}
                    selectedDoctorId={selectedDoctorId}
                    onSelect={onDoctorSelect}
                    t={t}
                />
            </Section>

            <GlassSeparator />

            {/* ─── Search bar section ─── */}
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

            {/* ─── Toolbar: currency + rate badge + view toggle ─── */}
            <div
                className="px-5 py-4 sm:px-6 sm:py-5 lg:px-8"
                data-testid="price-list-header-toolbar"
            >
                {/* Glass toolbar container */}
                <div
                    className="flex min-w-0 flex-row flex-wrap lg:flex-nowrap items-center gap-2 sm:gap-3 lg:gap-4 overflow-visible"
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
                    {/* Currency selector + rate source */}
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

                    {/* Category and subcategory dropdown filters */}
                    <div className="flex min-w-0 min-h-0 flex-1 flex-wrap items-center justify-center gap-1.5 sm:gap-2 lg:flex-nowrap overflow-visible">
                        <PremiumSelectField
                            label={t('pricing.categoryFilterLabel', 'Category')}
                            ariaLabel={t('pricing.categoryFilterLabel', 'Category filter')}
                            value={selectedCategoryKey}
                            onChange={handleCategoryChange}
                            options={categoryOptions}
                            allLabel={t('pricing.allCategories', 'All categories')}
                        />

                        <PremiumSelectField
                            label={t('pricing.subcategoryFilterLabel', 'Subcategory')}
                            ariaLabel={t('pricing.subcategoryFilterLabel', 'Subcategory filter')}
                            value={selectedSubcategoryKey}
                            onChange={handleSubcategoryChange}
                            options={subcategoryOptions}
                            allLabel={t('pricing.allSubcategories', 'All subcategories')}
                        />

                        {usingFallbackCurrency && (
                            <div
                                className="inline-flex max-w-full shrink items-center rounded-full px-2.5 py-1 text-[9px] sm:px-3 sm:py-1.5 sm:text-[10px] md:px-3.5 md:py-1.5 md:text-[10px] lg:px-4 lg:py-2 lg:text-[11px] font-semibold tracking-[0.12em] transition-all duration-200 ease-in-out"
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
                                {t('pricing.currencyFallbackNotice')}
                            </div>
                        )}
                    </div>

                    {/* View toggle */}
                    {totalProcedures > 0 && (
                        <div className="flex shrink-0 items-center">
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
