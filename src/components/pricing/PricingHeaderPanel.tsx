'use client';

import { Search, User, Info, LayoutGrid } from 'lucide-react';
import ProcedureSearchBar from '../ProcedureSearchBar';
import CurrencySelector from '../CurrencySelector';
import DoctorSelectionCards from './DoctorSelectionCards';
import FilterInfoCard from './FilterInfoCard';
import { color, typography, radius } from './tokens';
import { UNIFIED_PROCEDURE_SEARCH_BAR } from '@/config/procedureSearchBar';
import type { PricingDoctor } from '@/services/api';
import type { DisplayCurrency } from '@/lib/currency';

/* ── Props ────────────────────────────────────────────────────────── */

export interface PricingHeaderPanelProps {
    /* Data */
    pricingDoctors: PricingDoctor[];
    totalCategories: number;
    totalProcedures: number;
    selectedCurrency: DisplayCurrency;
    selectedDoctorId: number | null;
    searchQuery: string;
    isSearchActive: boolean;
    activeFilterCount: number;
    priceListFetching: boolean;
    rateSourceLabel: string | null;

    /* Callbacks */
    onSearchChange: (value: string) => void;
    onCurrencyChange: (currency: DisplayCurrency) => void;
    onDoctorSelect: (doctorId: number | null) => void;
    onClearFilters: () => void;
    onConsultationCtaClick?: () => void;
    activeLang?: string;

    /* i18n */
    t: (key: string, defaultOrOpts?: string | Record<string, unknown>) => string;
}

/* ── Shimmer line sub-component ──────────────────────────────────── */

function ShimmerLine({ position }: { position: 'top' | 'bottom' }) {
    return (
        <div
            className={`absolute ${position === 'top' ? 'top-0' : 'bottom-0'} inset-x-0 h-[1px] ${position === 'top' ? 'rounded-t-[2rem]' : 'rounded-b-[2rem]'}`}
            style={{
                background: position === 'top' ? color.shimmerTop : color.shimmerBottom,
            }}
        />
    );
}

/* ── Separator ────────────────────────────────────────────────────── */

function Separator() {
    return (
        <div
            className="h-[1px] mx-4 sm:mx-6 lg:mx-8"
            style={{
                background:
                    'linear-gradient(90deg,transparent 0%,rgba(119,82,98,0.22) 20%,rgba(174,145,157,0.35) 50%,rgba(119,82,98,0.22) 80%,transparent 100%)',
            }}
        />
    );
}

/* ── Main Component ──────────────────────────────────────────────── */

export default function PricingHeaderPanel({
    pricingDoctors,
    totalCategories,
    totalProcedures,
    selectedCurrency,
    selectedDoctorId,
    searchQuery,
    isSearchActive,
    activeFilterCount,
    priceListFetching,
    rateSourceLabel,
    onSearchChange,
    onCurrencyChange,
    onDoctorSelect,
    onClearFilters,
    onConsultationCtaClick,
    activeLang = 'pl',
    t,
}: PricingHeaderPanelProps) {
    const selectedDoctor = pricingDoctors.find((d) => d.id === selectedDoctorId);
    const hasActiveFilters = isSearchActive || selectedDoctorId !== null;

    return (
        <div
            className="relative z-40 mt-12 mb-8 overflow-visible amc-glass"
            style={{
                background: color.panelBg,
                border: `1px solid ${color.panelBorder}`,
                boxShadow: color.panelShadow,
                borderRadius: radius['2xl'],
            }}
        >
            <ShimmerLine position="top" />

            {/* ─── Section 1: Title + Eyebrow ─── */}
            <div className="px-4 pt-6 pb-4 min-[390px]:px-5 sm:px-6 sm:pt-7 sm:pb-5 lg:px-8 lg:pt-8 lg:pb-6 text-center">
                <span
                    className="inline-flex items-center rounded-full px-10 py-4 transition-all duration-200 ease-in-out"
                    style={{
                        ...typography.eyebrow,
                        fontFamily: typography.fontFamily.body,
                        color: color.plumDeep,
                        fontSize: '2.46rem',
                        lineHeight: 1,
                        fontWeight: 600,
                        letterSpacing: '0.09em',
                        textTransform: 'uppercase',
                        background:
                            'linear-gradient(135deg, rgba(255,253,249,0.95) 0%, rgba(245,236,226,0.9) 45%, rgba(233,219,206,0.9) 100%)',
                        border: '1px solid rgba(174,145,157,0.38)',
                        boxShadow:
                            '0 14px 30px rgba(53,34,44,0.18), inset 0 1px 0 rgba(255,255,255,0.7), inset 0 -1px 0 rgba(119,82,98,0.08)',
                        backdropFilter: 'blur(8px)',
                    }}
                >
                    {t('pricing.sectionEyebrow', 'TREATMENT PRICING')}
                </span>

                {isSearchActive && (
                    <h2
                        className="mt-3"
                        style={{
                            ...typography.title,
                            fontFamily: typography.fontFamily.display,
                            color: color.textHeading,
                        }}
                    >
                        {t('pricing.searchResultsHeading', 'Matching procedures')}
                    </h2>
                )}

                {/* Active filter pills */}
                <div className="mt-4 flex flex-wrap justify-center gap-2.5">
                    <span
                        className="inline-flex rounded-full px-3 py-1"
                        style={{
                            ...typography.eyebrow,
                            fontFamily: typography.fontFamily.body,
                            color: color.textLabel,
                            background: 'rgba(255,253,250,0.78)',
                            border: '1px solid rgba(174,145,157,0.2)',
                        }}
                    >
                        {selectedDoctor
                            ? `${t('pricing.doctorFilterLabel', 'Physician')}: ${selectedDoctor.name}`
                            : t('pricing.allDoctors', 'All doctors')}
                    </span>
                    <span
                        className="inline-flex rounded-full px-3 py-1"
                        style={{
                            ...typography.eyebrow,
                            fontFamily: typography.fontFamily.body,
                            color: color.textLabel,
                            background: 'rgba(255,253,250,0.78)',
                            border: '1px solid rgba(174,145,157,0.2)',
                        }}
                    >
                        {selectedCurrency}
                    </span>
                    {activeFilterCount > 0 && (
                        <span
                            className="inline-flex rounded-full px-3 py-1"
                            style={{
                                ...typography.eyebrow,
                                fontFamily: typography.fontFamily.body,
                                color: color.plumDeep,
                                background: 'rgba(240,232,223,0.82)',
                                border: '1px solid rgba(119,82,98,0.16)',
                            }}
                        >
                            {activeFilterCount} {t('pricing.activeFilters', 'active filters')}
                        </span>
                    )}
                </div>

                <div className="mt-4 flex justify-center">
                    <a
                        href={`/${activeLang}/konsultacja`}
                        onClick={onConsultationCtaClick}
                        className="inline-flex items-center justify-center rounded-full px-5 py-2.5 text-[11px] font-bold uppercase tracking-[0.16em] transition-colors duration-200 hover:text-[#5B3B4A] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#775262]/30"
                        style={{
                            color: color.plumDeep,
                            background:
                                'linear-gradient(135deg,rgba(255,253,250,0.88) 0%,rgba(245,237,228,0.75) 100%)',
                            border: '1px solid rgba(119,82,98,0.2)',
                        }}
                        aria-label={t(
                            'pricing.consultationCtaAria',
                            'Request private consultation'
                        )}
                    >
                        {t('pricing.consultationCta', 'Request Private Consultation')}
                    </a>
                </div>
            </div>

            <Separator />

            {/* ─── Section 2: Info Cards ─── */}
            <div className="grid grid-cols-2 gap-3 px-4 py-4 min-[390px]:px-5 sm:px-6 sm:py-5 lg:grid-cols-4 lg:px-8 lg:gap-4">
                <FilterInfoCard
                    icon={<LayoutGrid className="h-4 w-4" />}
                    label={t('pricing.categoriesLabel', 'Categories')}
                    value={String(totalCategories)}
                    detail={t('pricing.categoriesDetail', 'Distinct treatment groupings')}
                    isActive={!isSearchActive && selectedDoctorId === null}
                />
                <FilterInfoCard
                    icon={<Search className="h-4 w-4" />}
                    label={t('pricing.proceduresLabel', 'Procedures')}
                    value={String(totalProcedures)}
                    detail={
                        isSearchActive
                            ? t('pricing.matchingResults', 'Matching current search')
                            : t('pricing.visibleItemsDetail', 'Currently visible entries')
                    }
                    isActive={isSearchActive}
                />
                <FilterInfoCard
                    icon={<User className="h-4 w-4" />}
                    label={t('pricing.physiciansLabel', 'Physicians')}
                    value={selectedDoctor ? '1' : String(pricingDoctors.length)}
                    detail={
                        selectedDoctor
                            ? selectedDoctor.name
                            : t('pricing.physiciansDetail', 'Available for comparison')
                    }
                    isActive={selectedDoctorId !== null}
                    onClick={() => {
                        if (selectedDoctorId !== null) onDoctorSelect(null);
                    }}
                />
                <FilterInfoCard
                    icon={<Info className="h-4 w-4" />}
                    label={t('pricing.currencyLabel', 'Currency')}
                    value={selectedCurrency}
                    detail={
                        selectedCurrency === 'PLN'
                            ? t('pricing.localPricingDetail', 'Local base pricing')
                            : (rateSourceLabel ??
                              t('pricing.rateSourceUnavailable', 'Rate unavailable'))
                    }
                />
            </div>

            <Separator />

            {/* ─── Section 3: Search + Currency ─── */}
            <div className="grid grid-cols-1 gap-4 px-4 py-4 min-[390px]:px-5 sm:grid-cols-[minmax(0,1.4fr)_minmax(190px,0.8fr)] sm:px-6 sm:py-5 lg:px-8">
                <ProcedureSearchBar
                    value={searchQuery}
                    onChange={onSearchChange}
                    id={UNIFIED_PROCEDURE_SEARCH_BAR.ids.priceList}
                    className="w-full"
                    label={t(
                        UNIFIED_PROCEDURE_SEARCH_BAR.i18n.labelKey,
                        UNIFIED_PROCEDURE_SEARCH_BAR.i18n.labelFallback
                    )}
                    fontFamily={typography.fontFamily.body}
                    placeholder={t(
                        UNIFIED_PROCEDURE_SEARCH_BAR.i18n.placeholderKey,
                        UNIFIED_PROCEDURE_SEARCH_BAR.i18n.placeholderFallback
                    )}
                    clearSearchAriaLabel={t(
                        UNIFIED_PROCEDURE_SEARCH_BAR.i18n.clearSearchKey,
                        UNIFIED_PROCEDURE_SEARCH_BAR.i18n.clearSearchFallback
                    )}
                />

                <div className="relative z-50 min-w-0">
                    <label
                        className="mb-1.5 block"
                        style={{
                            ...typography.eyebrow,
                            fontFamily: typography.fontFamily.body,
                            color: color.textLabel,
                        }}
                    >
                        {t('pricing.currencySelectorLabel', 'Display currency')}
                    </label>
                    <CurrencySelector
                        value={selectedCurrency}
                        onChange={onCurrencyChange}
                        loading={priceListFetching}
                        searchable={true}
                    />
                </div>
            </div>

            <Separator />

            {/* ─── Section 4: Doctor Selection (Profile Pictures) ─── */}
            <div className="px-4 py-4 min-[390px]:px-5 sm:px-6 sm:py-5 lg:px-8">
                <label
                    className="mb-3 block"
                    style={{
                        ...typography.eyebrow,
                        fontFamily: typography.fontFamily.body,
                        color: color.textLabel,
                    }}
                >
                    {t('pricing.filterByDoctor', 'Filter by doctor')}
                </label>
                <DoctorSelectionCards
                    doctors={pricingDoctors}
                    selectedDoctorId={selectedDoctorId}
                    onSelect={onDoctorSelect}
                    t={t}
                />
            </div>

            {/* ─── Active filters bar ─── */}
            {hasActiveFilters && (
                <>
                    <Separator />
                    <div className="px-4 py-3 sm:px-6 lg:px-8">
                        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
                            <p
                                className="text-[12px] leading-relaxed"
                                style={{
                                    fontFamily: typography.fontFamily.body,
                                    color: color.textBody,
                                }}
                            >
                                {isSearchActive
                                    ? t(
                                          'pricing.searchAssist',
                                          'Refine your search or clear filters to return to the full categorized list.'
                                      )
                                    : t(
                                          'pricing.filterAssist',
                                          'A physician filter is active. Clear filters to compare the full clinic price list.'
                                      )}
                            </p>
                            <button
                                type="button"
                                onClick={onClearFilters}
                                className="inline-flex items-center justify-center rounded-full px-4 py-2 font-bold uppercase transition-colors hover:text-[#5B3B4A]"
                                style={{
                                    ...typography.eyebrow,
                                    fontFamily: typography.fontFamily.body,
                                    fontSize: '0.6875rem',
                                    color: color.plumDeep,
                                    background: 'rgba(240,232,223,0.7)',
                                    border: `1px solid ${color.pillBorder}`,
                                }}
                            >
                                {t('pricing.clearFilters', 'Clear filters')}
                            </button>
                        </div>
                    </div>
                </>
            )}

            <ShimmerLine position="bottom" />
        </div>
    );
}
