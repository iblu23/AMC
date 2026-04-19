'use client';

import ProcedureSearchBar from '../ProcedureSearchBar';
import CurrencySelector from '../CurrencySelector';
import DoctorFilter from './DoctorFilter';
import FilterSummary from './FilterSummary';
import ViewToggle from './ViewToggle';
import type { PriceListFilterChip } from './priceListFilters';
import { color, typography, radius } from './tokens';
import { UNIFIED_PROCEDURE_SEARCH_BAR } from '@/config/procedureSearchBar';
import type { PricingDoctor } from '@/services/api';
import type { DisplayCurrency } from '@/lib/currency';
import type { PriceListView } from './priceListViewModel';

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

    /** Active filter chips (search, doctor, …) — rendered in-header when non-empty. */
    filterChips: readonly PriceListFilterChip[];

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
    filterChips,
    t,
}: PricingHeaderPanelProps) {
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

            <Separator />

            {/* ─── Doctor filter ─── */}
            <div className="px-4 py-4 min-[390px]:px-5 sm:px-6 sm:py-5 lg:px-8">
                <DoctorFilter
                    doctors={pricingDoctors}
                    selectedDoctorId={selectedDoctorId}
                    onSelect={onDoctorSelect}
                    t={t}
                />
            </div>

            <Separator />

            {/* ─── Currency + rate + view (overflow visible so nothing clips the portaled menu) ─── */}
            <div
                className="flex min-w-0 flex-row flex-nowrap items-center gap-3 overflow-visible px-4 py-3 min-[390px]:px-5 sm:gap-4 sm:px-6 sm:py-3 lg:px-8"
                data-testid="price-list-header-toolbar"
            >
                <div className="flex shrink-0 items-center gap-x-3">
                    <span
                        className="shrink-0 whitespace-nowrap"
                        style={{
                            ...typography.eyebrow,
                            fontFamily: typography.fontFamily.display,
                            color: color.textLabel,
                        }}
                    >
                        {t('pricing.currencySelectorLabel', 'Display currency')}
                    </span>
                    <div className="relative z-[50] w-[min(100%,14rem)] shrink-0 sm:min-w-[10.5rem]">
                        <CurrencySelector
                            value={selectedCurrency}
                            onChange={onCurrencyChange}
                            loading={priceListFetching}
                            searchable={true}
                            portalDropdown
                        />
                    </div>
                </div>

                <div className="flex min-w-0 min-h-0 flex-1 flex-nowrap items-center justify-center gap-2 overflow-visible">
                    {selectedCurrency !== 'PLN' && (
                        <div
                            className="inline-flex max-w-full shrink items-center rounded-full px-3 py-1.5 text-[10px] font-semibold tracking-[0.12em] transition-colors duration-200 ease-in-out sm:px-4 sm:py-2 sm:text-[11px]"
                            style={{
                                fontFamily: typography.fontFamily.display,
                                color: color.textLabel,
                                background:
                                    'linear-gradient(145deg,rgba(255,253,250,0.9) 0%,rgba(245,237,228,0.76) 100%)',
                                border: `1px solid ${color.cardBorder}`,
                                boxShadow: color.cardShadow,
                            }}
                        >
                            {t('pricing.rateSource', {
                                source: rateSourceLabel ?? t('pricing.rateSourceUnavailable'),
                            })}
                        </div>
                    )}

                    {usingFallbackCurrency && (
                        <div
                            className="inline-flex max-w-full shrink items-center rounded-full px-3 py-1.5 text-[10px] font-semibold tracking-[0.12em] transition-colors duration-200 ease-in-out sm:px-4 sm:py-2 sm:text-[11px]"
                            style={{
                                fontFamily: typography.fontFamily.display,
                                color: color.textLabel,
                                background:
                                    'linear-gradient(145deg,rgba(255,253,250,0.9) 0%,rgba(245,237,228,0.76) 100%)',
                                border: `1px solid ${color.cardBorder}`,
                                boxShadow: color.cardShadow,
                            }}
                        >
                            {t('pricing.currencyFallbackNotice')}
                        </div>
                    )}
                </div>

                {totalProcedures > 0 && (
                    <div className="flex shrink-0 items-center self-center">
                        <ViewToggle
                            value={priceListView}
                            onChange={onPriceListViewChange}
                            t={t}
                        />
                    </div>
                )}
            </div>

            {filterChips.length > 0 && (
                <>
                    <Separator />
                    <div
                        className="px-4 py-3 min-[390px]:px-5 sm:px-6 sm:py-3 lg:px-8"
                        data-testid="filter-feedback-bar"
                    >
                        <FilterSummary
                            chips={[...filterChips]}
                            onClearAll={onClearFilters}
                            t={t}
                            compact
                        />
                    </div>
                </>
            )}

            <Separator />

            {/* ─── Search (bottom of header) ─── */}
            <div className="px-4 py-4 min-[390px]:px-5 sm:px-6 sm:py-5 lg:px-8">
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
            </div>

            <ShimmerLine position="bottom" />
        </div>
    );
}
