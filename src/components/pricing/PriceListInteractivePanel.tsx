'use client';

import dynamic from 'next/dynamic';
import { SearchIcon, UserIcon } from './PriceListIcons';
import { memo } from 'react';
import type { PricingDoctor, PriceCategory } from '@/services/api';
import type { PriceListRow } from './priceListViewModel';
import type { DisplayCurrency, ExchangeRatesMap } from '@/lib/currency';
import type { PriceListFilterChip } from './priceListFilters';
import PricingHeaderPanel from './PricingHeaderPanel';
import RefreshIndicator from './RefreshIndicator';
import type { ListViewProps } from './ListView';
import { SkeletonBox } from '@/components/SkeletonLoader';

type TranslateFn = (key: string, defaultOrOpts?: string | Record<string, unknown>) => string;

const ListView = dynamic<ListViewProps>(() => import('./ListView'), {
    ssr: false,
    loading: () => (
        <div className="space-y-2 rounded-2xl border border-[rgba(174,145,157,0.14)] bg-white/45 p-3">
            <SkeletonBox className="h-10 w-full rounded-xl" />
            <SkeletonBox className="h-10 w-full rounded-xl" />
            <SkeletonBox className="h-10 w-full rounded-xl" />
        </div>
    ),
});

type PriceListInteractivePanelProps = {
    pricingDoctors: PricingDoctor[];
    selectedCurrency: DisplayCurrency;
    displayCurrency: DisplayCurrency;
    selectedDoctorId: number | null;
    rateSourceLabel: string | null;
    usingFallbackCurrency: boolean;
    searchQuery: string;
    priceListFetching: boolean;
    totalProcedures: number;
    activeLang: string;
    filterChips: PriceListFilterChip[];
    t: TranslateFn;
    onSearchChange: (value: string) => void;
    onCurrencyChange: (currency: DisplayCurrency) => void;
    onDoctorSelect: (doctorId: number | null) => void;
    onClearFilters: () => void;
    onConsultationCtaClick: () => void;
    isLoading: boolean;
    error?: string | null;
    liveUpdateNoticeVisible: boolean;
    prices?: PriceCategory[] | null;
    currencySwitchInFlight: boolean;
    exchangeRates?: ExchangeRatesMap;
    listReady: boolean;
    selectedDoctorName?: string | null;
    flatPriceListRows: PriceListRow[];
    resultsMotionKey: string;
    resolveCategoryLabel: (categoryLabel: string) => string;
};

export const PriceListInteractivePanel = memo(function PriceListInteractivePanel({
    pricingDoctors,
    selectedCurrency,
    displayCurrency,
    selectedDoctorId,
    rateSourceLabel,
    usingFallbackCurrency,
    searchQuery,
    priceListFetching,
    totalProcedures,
    activeLang,
    filterChips,
    t,
    onSearchChange,
    onCurrencyChange,
    onDoctorSelect,
    onClearFilters,
    onConsultationCtaClick,
    isLoading,
    error,
    liveUpdateNoticeVisible,
    prices,
    currencySwitchInFlight: _currencySwitchInFlight,
    exchangeRates,
    listReady,
    selectedDoctorName,
    flatPriceListRows,
    resultsMotionKey,
    resolveCategoryLabel,
}: PriceListInteractivePanelProps) {
    return (
        <>
            {isLoading && (
                <div className="py-10" aria-live="polite" aria-busy="true">
                    <div className="space-y-3 animate-pulse">
                        <SkeletonBox className="h-16 w-full rounded-2xl" />
                        <SkeletonBox className="h-16 w-full rounded-2xl" />
                        <SkeletonBox className="h-16 w-full rounded-2xl" />
                        <SkeletonBox className="h-16 w-full rounded-2xl" />
                    </div>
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
                selectedDoctorId === null && (
                    <div
                        className="rounded-2xl px-8 py-12 text-center amc-glass"
                        style={{
                            background:
                                'linear-gradient(145deg,rgba(250,248,245,0.95) 0%,rgba(245,237,228,0.85) 100%)',
                            border: '1px solid rgba(174,145,157,0.25)',
                            boxShadow: '0 2px 16px -6px rgba(63,33,46,0.08)',
                        }}
                    >
                        <p className="text-lg font-light text-[#8F7481]">
                            {t('pricing.emptyState')}
                        </p>
                    </div>
                )}

            {!isLoading &&
                !error &&
                totalProcedures === 0 &&
                selectedDoctorId !== null &&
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
                        <UserIcon className="mx-auto mb-3 h-8 w-8 text-[#AE919D]" />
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
                    <SearchIcon className="mx-auto mb-3 h-8 w-8 text-[#AE919D]" />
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
                ) : totalProcedures === 0 ? null : (
                    <div key={resultsMotionKey} data-testid="price-list-results-motion">
                        <ListView
                            rows={flatPriceListRows}
                            selectedCurrency={displayCurrency}
                            pricingDoctors={pricingDoctors}
                            t={t}
                            resolveCategoryLabel={resolveCategoryLabel}
                            exchangeRates={exchangeRates}
                        />
                    </div>
                )}
            </div>

            <div className="space-y-3">
                <PricingHeaderPanel
                    pricingDoctors={pricingDoctors}
                    selectedCurrency={selectedCurrency}
                    selectedDoctorId={selectedDoctorId}
                    rateSourceLabel={rateSourceLabel}
                    usingFallbackCurrency={usingFallbackCurrency}
                    searchQuery={searchQuery}
                    priceListFetching={priceListFetching}
                    onSearchChange={onSearchChange}
                    onCurrencyChange={onCurrencyChange}
                    onDoctorSelect={onDoctorSelect}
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
                                : undefined
                        }
                    />
                )}
            </div>
        </>
    );
});

PriceListInteractivePanel.displayName = 'PriceListInteractivePanel';
