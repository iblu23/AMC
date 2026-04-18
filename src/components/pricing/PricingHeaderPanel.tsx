'use client';

import ProcedureSearchBar from '../ProcedureSearchBar';
import CurrencySelector from '../CurrencySelector';
import DoctorSelectionCards from './DoctorSelectionCards';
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
    onConsultationCtaClick,
    activeLang = 'pl',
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

                <div className="mt-6 flex justify-center sm:mt-7">
                    <a
                        href={`/${activeLang}/konsultacja`}
                        onClick={onConsultationCtaClick}
                        className="group relative inline-flex min-h-[56px] items-center justify-center gap-3 overflow-hidden rounded-full px-8 py-3.5 text-[12px] font-bold uppercase tracking-[0.18em] transition-all duration-200 ease-in-out hover:-translate-y-0.5 hover:text-[#4B2F3D] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#775262]/35 motion-reduce:transform-none motion-reduce:transition-none sm:min-h-[60px] sm:px-10 sm:py-4 sm:text-[13px]"
                        style={{
                            color: color.plumDeep,
                            background:
                                'linear-gradient(135deg,rgba(255,253,250,0.98) 0%,rgba(249,241,232,0.95) 48%,rgba(206,163,120,0.26) 100%)',
                            border: '1px solid rgba(184,132,90,0.34)',
                            boxShadow:
                                '0 18px 32px rgba(63,33,46,0.14), inset 0 1px 0 rgba(255,255,255,0.88), inset 0 -1px 0 rgba(119,82,98,0.08)',
                        }}
                        aria-label={t(
                            'pricing.consultationCtaAria',
                            'Request private consultation'
                        )}
                    >
                        <span
                            className="absolute inset-0 opacity-0 transition-opacity duration-200 ease-in-out group-hover:opacity-100 motion-reduce:transition-none"
                            aria-hidden
                            style={{
                                background:
                                    'linear-gradient(120deg,rgba(255,255,255,0) 0%,rgba(255,255,255,0.28) 34%,rgba(255,255,255,0.08) 100%)',
                            }}
                        />
                        <span
                            className="relative h-2.5 w-2.5 shrink-0 rounded-full"
                            aria-hidden
                            style={{
                                background: 'linear-gradient(135deg,#CEA378 0%,#B8845A 100%)',
                                boxShadow: '0 0 0 5px rgba(206,163,120,0.16)',
                            }}
                        />
                        <span className="relative">
                            {t('pricing.consultationCta', 'Request Private Consultation')}
                        </span>
                    </a>
                </div>
            </div>

            <Separator />

            {/* ─── Section 1b: Price list guide ─── */}
            <div className="px-4 py-3 min-[390px]:px-5 sm:px-6 sm:py-4 lg:px-8">
                <ul
                    className="grid grid-cols-1 gap-2.5 sm:grid-cols-3 sm:gap-4"
                    aria-label={t('pricing.headerGuideAria', 'Price list guide')}
                >
                    {[
                        t('pricing.headerGuideSearch', 'Search via procedure name'),
                        t('pricing.headerGuideDoctor', 'Filter procedures by doctor'),
                        t('pricing.headerGuideBrowse', 'Browse manually'),
                    ].map((item) => (
                        <li
                            key={item}
                            className="flex items-center gap-2.5 rounded-full px-3.5 py-2.5"
                            style={{
                                background:
                                    'linear-gradient(145deg,rgba(255,253,250,0.72) 0%,rgba(245,237,228,0.56) 100%)',
                                border: '1px solid rgba(174,145,157,0.18)',
                                boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.62)',
                            }}
                        >
                            <span
                                className="h-2 w-2 shrink-0 rounded-full"
                                aria-hidden
                                style={{
                                    background: 'linear-gradient(135deg,#CEA378 0%,#B8845A 100%)',
                                    boxShadow: '0 0 0 4px rgba(206,163,120,0.12)',
                                }}
                            />
                            <span
                                className="text-[11px] font-semibold uppercase tracking-[0.12em] sm:text-[11.5px]"
                                style={{
                                    fontFamily: typography.fontFamily.display,
                                    color: color.textBody,
                                }}
                            >
                                {item}
                            </span>
                        </li>
                    ))}
                </ul>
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

            {/* ─── Section 3: Doctor Selection (Profile Pictures) ─── */}
            <div className="px-4 py-4 min-[390px]:px-5 sm:px-6 sm:py-5 lg:px-8">
                <label
                    className="mb-3 block"
                    style={{
                        ...typography.eyebrow,
                        fontFamily: typography.fontFamily.display,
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
