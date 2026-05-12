'use client';

import React, { memo, useCallback, useMemo, type ReactNode } from 'react';
import dynamic from 'next/dynamic';
import ProcedureSearchBar from '../ProcedureSearchBar';
import DoctorFilter from './DoctorFilter';
import type { PriceListFilterChip } from './priceListFilters';
import { color, typography, radius, glass, shadow } from './tokens';
import { UNIFIED_PROCEDURE_SEARCH_BAR } from '@/config/procedureSearchBar';
import SearchPromptTag from './SearchPromptTag';
import type { PricingDoctor } from '@/services/api';
import { normalizeDisplayCurrency, type DisplayCurrency } from '@/lib/currency';
import { getCurrencyFlag, useExchangeRates } from '@/hooks/useExchangeRatesPhase5';
import { useCurrencyStore } from '@/stores/currencyStore';
import { logger } from '@/lib/client-logger';

const CURRENCY_STORAGE_KEY = 'amc-preferred-currency';
const QUICK_CURRENCIES: DisplayCurrency[] = [
    'PLN','EUR','USD','GBP','CHF','CAD','NOK','SEK','BRL',
    'AUD','NZD','BGN','CZK','DKK','HUF','ISK','UAH','RON',
];

const pillBase: React.CSSProperties = {
    backdropFilter: 'blur(12px) saturate(140%)',
    WebkitBackdropFilter: 'blur(12px) saturate(140%)',
    border: '1px solid rgba(174,145,157,0.16)',
};
const pillIdle: React.CSSProperties = {
    ...pillBase,
    background: 'linear-gradient(145deg,rgba(255,253,250,0.50) 0%,rgba(245,237,228,0.35) 100%)',
    boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.35),0 1px 2px rgba(63,33,46,0.02)',
};
const pillActive: React.CSSProperties = {
    ...pillBase,
    background: 'linear-gradient(145deg,rgba(255,253,250,0.65) 0%,rgba(245,237,228,0.50) 100%)',
    boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.45),0 1px 4px rgba(63,33,46,0.04)',
};

function CurrencyQuickPills({
    selectedCurrency,
    onChange,
}: {
    selectedCurrency: DisplayCurrency;
    onChange: (c: DisplayCurrency) => void;
}) {
    const { rates } = useExchangeRates();
    const { setCurrency, confirmCurrencyChange } = useCurrencyStore();

    const available = useMemo(() => {
        const set = new Set(rates.rates.map((r) => r.code));
        return QUICK_CURRENCIES.filter((c) => set.has(c) || c === 'PLN');
    }, [rates.rates]);

    const handleClick = useCallback((code: DisplayCurrency) => {
        const normalized = normalizeDisplayCurrency(code);
        if (!normalized || normalized === selectedCurrency) return;
        setCurrency(normalized, { optimistic: true });
        confirmCurrencyChange(normalized);
        if (typeof window !== 'undefined') {
            window.localStorage.setItem(CURRENCY_STORAGE_KEY, normalized);
        }
        onChange(normalized);
        logger.info('Currency preference synced', { currency: normalized });
    }, [selectedCurrency, setCurrency, confirmCurrencyChange, onChange]);

    return (
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Wybór waluty">
            {available.map((c) => {
                const isActive = c === selectedCurrency;
                return (
                    <button
                        key={c}
                        type="button"
                        onClick={() => handleClick(c)}
                        className={[
                            'inline-flex flex-col items-center justify-center gap-0.5 rounded-xl w-11 h-11 shrink-0',
                            'text-[10px] font-semibold tracking-wide transition-all duration-150',
                            'focus:outline-none focus-visible:ring-2 focus-visible:ring-[#775262]/30',
                            isActive ? 'text-[#3F212E]' : 'text-foreground/60 hover:text-[#3F212E]',
                        ].join(' ')}
                        style={isActive ? pillActive : pillIdle}
                        aria-label={c}
                        aria-pressed={isActive}
                    >
                        <span className="text-base leading-none">{getCurrencyFlag(c)}</span>
                        <span>{c}</span>
                    </button>
                );
            })}
        </div>
    );
}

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
    searchQuery: string;
    priceListFetching: boolean;
    onSearchChange: (value: string) => void;
    onCurrencyChange: (currency: DisplayCurrency) => void;
    onDoctorSelect: (doctorId: number | null) => void;
    onClearFilters: () => void;
    onConsultationCtaClick?: () => void;
    activeLang?: string;
    filterChips: readonly PriceListFilterChip[];
    t: (key: string, defaultOrOpts?: string | Record<string, unknown>) => string;
    showCurrencySelector?: boolean;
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


function PricingHeaderPanel({
    pricingDoctors,
    selectedCurrency,
    selectedDoctorId,
    usingFallbackCurrency = false,
    searchQuery,
    priceListFetching: _priceListFetching,
    onSearchChange,
    onCurrencyChange,
    onDoctorSelect,
    onClearFilters,
    filterChips,
    t,
    showCurrencySelector = true,
}: PricingHeaderPanelProps) {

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
                <div className="flex flex-col gap-3">
                    <SearchPromptTag className="mb-1" />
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

                    {showCurrencySelector ? (
                        <CurrencyQuickPills
                            selectedCurrency={selectedCurrency}
                            onChange={onCurrencyChange}
                        />
                    ) : null}
                </div>

                {usingFallbackCurrency ? (
                    <div
                        className="mt-3 inline-flex max-w-full items-center rounded-full px-2.5 py-1 text-[9px] font-semibold tracking-[0.12em] transition-all duration-200 ease-in-out sm:ml-auto sm:px-3 sm:py-1.5 sm:text-[10px]"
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
                ) : null}
            </Section>

            <ShimmerLine position="bottom" />
        </div>
    );
}

export default memo(PricingHeaderPanel);
