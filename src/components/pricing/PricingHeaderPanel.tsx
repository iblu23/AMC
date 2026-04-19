'use client';

import ProcedureSearchBar from '../ProcedureSearchBar';
import CurrencySelector from '../CurrencySelector';
import DoctorFilter from './DoctorFilter';
import ViewToggle from './ViewToggle';
import { color, typography, radius, glass, shadow } from './tokens';
import { UNIFIED_PROCEDURE_SEARCH_BAR } from '@/config/procedureSearchBar';
import type { PricingDoctor } from '@/services/api';
import type { DisplayCurrency } from '@/lib/currency';
import type { PriceListView } from './priceListViewModel';
import { X } from 'lucide-react';

/* ── Props ────────────────────────────────────────────────────────── */

export interface PricingHeaderPanelProps {
    /* Data */
    pricingDoctors: PricingDoctor[];
    selectedCurrency: DisplayCurrency;
    selectedDoctorId: number | null;
    rateSourceLabel?: string | null;
    usingFallbackCurrency?: boolean;
    searchQuery: string;
    priceListFetching: boolean;
    totalProcedures: number;
    priceListView: PriceListView;

    /* Callbacks */
    onSearchChange: (value: string) => void;
    onCurrencyChange: (currency: DisplayCurrency) => void;
    onDoctorSelect: (doctorId: number | null) => void;
    onPriceListViewChange: (next: PriceListView) => void;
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

/* ── Main Component ──────────────────────────────────────────────── */

export default function PricingHeaderPanel({
    pricingDoctors,
    selectedCurrency,
    selectedDoctorId,
    rateSourceLabel,
    usingFallbackCurrency = false,
    searchQuery,
    priceListFetching,
    totalProcedures,
    priceListView,
    onSearchChange,
    onCurrencyChange,
    onDoctorSelect,
    onPriceListViewChange,
    onClearFilters,
    t,
}: PricingHeaderPanelProps) {
    const showClearFilters =
        searchQuery.trim().length > 0 || selectedDoctorId != null;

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
                    {/* Currency selector */}
                    <div className="flex shrink-0 items-center">
                        <div className="relative z-[50] w-[min(100%,12rem)] shrink-0 sm:w-[min(100%,13rem)] lg:w-[min(100%,14rem)] lg:min-w-[10.5rem]">
                            <CurrencySelector
                                value={selectedCurrency}
                                onChange={onCurrencyChange}
                                loading={priceListFetching}
                                searchable={true}
                                portalDropdown
                            />
                        </div>
                    </div>

                    {/* Rate source / fallback badges */}
                    <div className="flex min-w-0 min-h-0 flex-1 flex-wrap items-center justify-center gap-1.5 sm:gap-2 lg:flex-nowrap lg:overflow-visible overflow-hidden">
                        {selectedCurrency !== 'PLN' && (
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
                                {t('pricing.rateSource', {
                                    source: rateSourceLabel ?? t('pricing.rateSourceUnavailable'),
                                })}
                            </div>
                        )}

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

                    {showClearFilters && (
                        <div className="flex shrink-0 items-center">
                            <button
                                type="button"
                                onClick={onClearFilters}
                                className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-full px-3 py-1.5 text-[10px] sm:px-3.5 sm:py-1.5 sm:text-[10.5px] font-bold uppercase tracking-[0.14em] sm:tracking-[0.16em] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[rgba(119,82,98,0.32)]"
                                style={{
                                    background: 'linear-gradient(145deg,#3F212E 0%,#5B3B4A 100%)',
                                    color: '#FFFDFA',
                                    border: '1px solid rgba(63,33,46,0.35)',
                                    boxShadow:
                                        '0 4px 12px -4px rgba(63,33,46,0.30), inset 0 1px 0 rgba(255,255,255,0.12)',
                                    fontFamily: typography.fontFamily.display,
                                }}
                                data-testid="price-list-clear-filters"
                            >
                                <X className="h-3 w-3 shrink-0" aria-hidden />
                                <span className="whitespace-nowrap">
                                    {t('pricing.clearFilters', 'Wyczyść filtry')}
                                </span>
                            </button>
                        </div>
                    )}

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
