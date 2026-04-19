'use client';

import ProcedureSearchBar from '../ProcedureSearchBar';
import CurrencySelector from '../CurrencySelector';
import DoctorFilter from './DoctorFilter';
import { color, typography, radius } from './tokens';
import { UNIFIED_PROCEDURE_SEARCH_BAR } from '@/config/procedureSearchBar';
import type { PricingDoctor } from '@/services/api';
import type { DisplayCurrency } from '@/lib/currency';

/* ── Props ────────────────────────────────────────────────────────── */

export interface PricingHeaderPanelProps {
    /* Data */
    pricingDoctors: PricingDoctor[];
    selectedCurrency: DisplayCurrency;
    selectedDoctorId: number | null;
    searchQuery: string;
    isSearchActive: boolean;
    priceListFetching: boolean;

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
    selectedCurrency,
    selectedDoctorId,
    searchQuery,
    isSearchActive,
    priceListFetching,
    onSearchChange,
    onCurrencyChange,
    onDoctorSelect,
    onClearFilters,
    t,
}: PricingHeaderPanelProps) {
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

            {/* ─── Section 1: Search state + consultation CTA ─── */}
            <div className="px-4 pt-6 pb-4 min-[390px]:px-5 sm:px-6 sm:pt-7 sm:pb-5 lg:px-8 lg:pt-8 lg:pb-6 text-center">
                {isSearchActive && (
                    <h2
                        className="mt-1"
                        style={{
                            ...typography.title,
                            fontFamily: typography.fontFamily.display,
                            color: color.textHeading,
                        }}
                    >
                        {t('pricing.searchResultsHeading', 'Matching procedures')}
                    </h2>
                )}
            </div>

            <Separator />

            {/* ─── Section 2: Search + Currency ─── */}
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

                <div className="relative z-50 min-w-0">
                    <label
                        className="mb-1.5 block"
                        style={{
                            ...typography.eyebrow,
                            fontFamily: typography.fontFamily.display,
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

            {/* ─── Section 3: Doctor Filter (collapsible, low-profile) ─── */}
            <div className="px-4 py-4 min-[390px]:px-5 sm:px-6 sm:py-5 lg:px-8">
                <DoctorFilter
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
                                    fontFamily: typography.fontFamily.display,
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
                                    fontFamily: typography.fontFamily.display,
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
