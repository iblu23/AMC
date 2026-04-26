'use client';

import { useState, useCallback, useMemo, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import { Search, ChevronDown, AlertCircle, Check, RefreshCw } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { apiService } from '@/services/api';
import {
    normalizeDisplayCurrency,
    detectPreferredCurrencyFromBrowser,
    type DisplayCurrency,
} from '@/lib/currency';
import { logger } from '@/lib/client-logger';
import { useExchangeRates, getCurrencyOption } from '@/hooks/useExchangeRates';

const CURRENCY_STORAGE_KEY = 'amc-preferred-currency';

/**
 * Pricing header glass styles — matching the unified price list aesthetic
 * Source: src/components/pricing/tokens.ts and PricingHeaderPanel.tsx toolbar
 */
const createCurrencyPillStyle = (isActive = false): React.CSSProperties => ({
    background: isActive
        ? 'linear-gradient(145deg, rgba(255,253,250,0.70) 0%, rgba(245,237,228,0.55) 100%)'
        : 'linear-gradient(145deg, rgba(255,253,250,0.55) 0%, rgba(245,237,228,0.40) 100%)',
    backdropFilter: 'blur(12px) saturate(160%)',
    WebkitBackdropFilter: 'blur(12px) saturate(160%)',
    border: '1px solid rgba(174,145,157,0.18)',
    boxShadow: isActive
        ? 'inset 0 1px 0 rgba(255,255,255,0.50), 0 2px 8px -4px rgba(63,33,46,0.08)'
        : 'inset 0 1px 0 rgba(255,255,255,0.40), 0 1px 4px -2px rgba(63,33,46,0.04)',
});

const createCurrencySubtleStyle = (isActive = false): React.CSSProperties => ({
    background: isActive
        ? 'linear-gradient(145deg, rgba(255,253,250,0.65) 0%, rgba(245,237,228,0.50) 100%)'
        : 'linear-gradient(145deg, rgba(255,253,250,0.50) 0%, rgba(245,237,228,0.35) 100%)',
    backdropFilter: 'blur(12px) saturate(140%)',
    WebkitBackdropFilter: 'blur(12px) saturate(140%)',
    border: '1px solid rgba(174,145,157,0.16)',
    boxShadow: isActive
        ? 'inset 0 1px 0 rgba(255,255,255,0.45), 0 1px 4px rgba(63,33,46,0.04)'
        : 'inset 0 1px 0 rgba(255,255,255,0.35), 0 1px 2px rgba(63,33,46,0.02)',
});

const currencyDropdownStyle: React.CSSProperties = {
    background: 'linear-gradient(145deg, rgba(255,253,250,0.88) 0%, rgba(246,240,236,0.82) 100%)',
    border: '1px solid rgba(174,145,157,0.18)',
    boxShadow:
        '0 8px 24px -4px rgba(63,33,46,0.08), 0 1px 4px rgba(63,33,46,0.04), inset 0 1px 0 rgba(255,255,255,0.50)',
    backdropFilter: 'blur(12px) saturate(140%)',
    WebkitBackdropFilter: 'blur(12px) saturate(140%)',
};

/**
 * Currency options with display information
 */
export interface CurrencyOption {
    code: string;
    label: string;
    symbol: string;
    region: string;
    flag: string;
}

// Default fallback currencies if API fails
const DEFAULT_CURRENCY_OPTIONS: CurrencyOption[] = [
    { code: 'PLN', label: 'Polish Złoty', symbol: 'zł', region: 'Poland', flag: '🇵🇱' },
    { code: 'EUR', label: 'Euro', symbol: '€', region: 'Eurozone', flag: '🇪🇺' },
    { code: 'USD', label: 'US Dollar', symbol: '$', region: 'United States', flag: '🇺🇸' },
];

// Priority currencies to show at top
const PRIORITY_CURRENCIES = ['PLN', 'EUR', 'USD', 'GBP', 'CHF'];

interface CurrencySelectorProps {
    /** Currently selected currency */
    value: DisplayCurrency;
    /** Callback when currency changes */
    onChange: (currency: DisplayCurrency) => void;
    /** Show loading indicator (data still fetching) */
    loading?: boolean;
    /** Disable the selector */
    disabled?: boolean;
    /** Additional CSS classes */
    className?: string;
    /** Label for the selector */
    label?: string;
    /** Show search input */
    searchable?: boolean;
    /**
     * When true, the dropdown is rendered in `document.body` with `position: fixed`
     * so it is not clipped by ancestor `overflow` or rounded glass panels.
     */
    portalDropdown?: boolean;
}

/**
 * Enhanced Currency Selector — seamless, no-reload currency switching.
 *
 * Key design decisions:
 * - `onChange` is called immediately on selection; the dropdown closes instantly.
 * - API persistence is fire-and-forget (localStorage is the source of truth for UX).
 * - Prices update instantly on currency change (no React transition).
 * - Arrow-key navigation, quick-select chips for top currencies, and live NBP
 *   rates displayed inline in the dropdown list.
 */
export function CurrencySelector({
    value,
    onChange,
    loading = false,
    disabled = false,
    className = '',
    label,
    searchable = true,
    portalDropdown = false,
}: CurrencySelectorProps) {
    const { t } = useTranslation();
    const [isOpen, setIsOpen] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [focusedIndex, setFocusedIndex] = useState(-1);
    const [error, setError] = useState<string | null>(null);
    const inputRef = useRef<HTMLInputElement>(null);
    const listRef = useRef<HTMLDivElement>(null);
    const containerRef = useRef<HTMLDivElement>(null);
    const dropdownRef = useRef<HTMLDivElement>(null);
    const [portalLayout, setPortalLayout] = useState<{
        top: number;
        left: number;
        width: number;
        isMobileViewport: boolean;
    } | null>(null);

    const { rates, isLoading: ratesLoading, isError: ratesError, refresh } = useExchangeRates();

    // Build rate lookup { EUR: 0.23, USD: 0.25, ... } (PLN multipliers)
    const rateMap = useMemo<Record<string, number>>(() => {
        const map: Record<string, number> = {};
        for (const r of rates.rates) {
            map[r.code] = r.multiplier;
        }
        return map;
    }, [rates.rates]);

    const currencyOptions = useMemo<CurrencyOption[]>(() => {
        const options = rates.rates.map((rate) => getCurrencyOption(rate));
        options.sort((a, b) => {
            const ai = PRIORITY_CURRENCIES.indexOf(a.code);
            const bi = PRIORITY_CURRENCIES.indexOf(b.code);
            if (ai !== -1 && bi !== -1) return ai - bi;
            if (ai !== -1) return -1;
            if (bi !== -1) return 1;
            return a.code.localeCompare(b.code);
        });
        return options;
    }, [rates.rates]);

    const availableCurrencies =
        currencyOptions.length > 0 ? currencyOptions : DEFAULT_CURRENCY_OPTIONS;

    const filteredCurrencies = useMemo(() => {
        if (!searchQuery.trim()) return availableCurrencies;
        const q = searchQuery.toLowerCase();
        return availableCurrencies.filter(
            (c) =>
                c.code.toLowerCase().includes(q) ||
                c.label.toLowerCase().includes(q) ||
                c.region.toLowerCase().includes(q) ||
                c.symbol.toLowerCase().includes(q)
        );
    }, [searchQuery, availableCurrencies]);

    const selectedOption = useMemo(
        () => availableCurrencies.find((o) => o.code === value) ?? availableCurrencies[0],
        [value, availableCurrencies]
    );

    // Quick-access chips — top 4 currencies always visible
    const quickCurrencies = useMemo(
        () =>
            PRIORITY_CURRENCIES.slice(0, 4)
                .map((code) => availableCurrencies.find((c) => c.code === code))
                .filter(Boolean) as CurrencyOption[],
        [availableCurrencies]
    );

    // Reset focused index when filtered list changes
    useEffect(() => {
        setFocusedIndex(-1);
    }, [searchQuery]);

    // Scroll focused item into view
    useEffect(() => {
        if (focusedIndex < 0 || !listRef.current) return;
        const items = listRef.current.querySelectorAll<HTMLButtonElement>('[data-currency-item]');
        items[focusedIndex]?.scrollIntoView?.({ block: 'nearest' });
    }, [focusedIndex]);

    useEffect(() => {
        if (!isOpen || !portalDropdown) {
            setPortalLayout(null);
            return;
        }
        if (typeof window === 'undefined') return;

        let rafId: number | null = null;

        const scheduleMeasure = () => {
            if (rafId != null) return;
            rafId = window.requestAnimationFrame(() => {
                rafId = null;
                measure();
            });
        };

        const measure = () => {
            const el = containerRef.current;
            if (!el) return;
            const r = el.getBoundingClientRect();
            const visualViewport = window.visualViewport;
            const pad = 8;
            const viewportLeft = visualViewport?.offsetLeft ?? 0;
            const viewportTop = visualViewport?.offsetTop ?? 0;
            const viewportWidth = visualViewport?.width ?? window.innerWidth;
            const viewportRight = viewportLeft + viewportWidth;
            const isMobileViewport = viewportWidth < 640;
            const maxW = Math.min(480, viewportWidth - 2 * pad);
            const minPanelWidth = isMobileViewport ? r.width : 220;
            const width = Math.min(Math.max(r.width, minPanelWidth), maxW);
            const triggerCenterX = r.left + r.width / 2;
            const idealLeft = isMobileViewport ? r.left : triggerCenterX - width / 2;
            const left = Math.min(
                Math.max(viewportLeft + pad, idealLeft),
                viewportRight - width - pad
            );
            const scrollX = isMobileViewport ? window.scrollX : 0;
            const scrollY = isMobileViewport ? window.scrollY : 0;
            const nextLayout = {
                top: r.bottom + 8 + viewportTop + scrollY,
                left: left + scrollX,
                width,
                isMobileViewport,
            };
            setPortalLayout((prev) => {
                if (
                    prev &&
                    Math.abs(prev.top - nextLayout.top) < 0.5 &&
                    Math.abs(prev.left - nextLayout.left) < 0.5 &&
                    Math.abs(prev.width - nextLayout.width) < 0.5 &&
                    prev.isMobileViewport === nextLayout.isMobileViewport
                ) {
                    return prev;
                }
                return nextLayout;
            });
        };
        measure();
        window.addEventListener('resize', scheduleMeasure);
        // Keep alignment on touch devices where the dropdown is absolute-positioned.
        window.addEventListener('scroll', scheduleMeasure, { passive: true });
        window.visualViewport?.addEventListener('resize', scheduleMeasure);
        window.visualViewport?.addEventListener('scroll', scheduleMeasure);
        return () => {
            window.removeEventListener('resize', scheduleMeasure);
            window.removeEventListener('scroll', scheduleMeasure);
            window.visualViewport?.removeEventListener('resize', scheduleMeasure);
            window.visualViewport?.removeEventListener('scroll', scheduleMeasure);
            if (rafId != null) {
                window.cancelAnimationFrame(rafId);
            }
        };
    }, [isOpen, portalDropdown]);

    // Close on outside click
    useEffect(() => {
        function handleOutside(e: MouseEvent) {
            const target = e.target as Node;
            if (containerRef.current?.contains(target)) return;
            if (portalDropdown && dropdownRef.current?.contains(target)) return;
            setIsOpen(false);
            setSearchQuery('');
        }
        if (isOpen) {
            document.addEventListener('mousedown', handleOutside);
            setTimeout(() => inputRef.current?.focus(), 40);
        }
        return () => document.removeEventListener('mousedown', handleOutside);
    }, [isOpen, portalDropdown]);

    // ── Instant select: close immediately, call onChange, persist async ──
    const handleSelect = useCallback(
        (currency: string) => {
            const normalized = normalizeDisplayCurrency(currency);
            if (!normalized) {
                setError('Invalid currency selected');
                return;
            }
            // Always close and update immediately — no await, no lag
            setIsOpen(false);
            setSearchQuery('');
            setError(null);

            if (normalized === value) return;

            // Persist to localStorage synchronously for immediate availability
            if (typeof window !== 'undefined') {
                window.localStorage.setItem(CURRENCY_STORAGE_KEY, normalized);
            }

            onChange(normalized);
        },
        [value, onChange]
    );

    // ── Keyboard navigation ──
    const handleTriggerKeyDown = useCallback((e: React.KeyboardEvent) => {
        if (e.key === 'ArrowDown' || e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            setIsOpen(true);
        }
    }, []);

    const handleSearchKeyDown = useCallback(
        (e: React.KeyboardEvent) => {
            if (e.key === 'Escape') {
                setIsOpen(false);
                setSearchQuery('');
            } else if (e.key === 'ArrowDown') {
                e.preventDefault();
                setFocusedIndex((i) => Math.min(i + 1, filteredCurrencies.length - 1));
            } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                setFocusedIndex((i) => Math.max(i - 1, 0));
            } else if (e.key === 'Enter') {
                e.preventDefault();
                const target =
                    focusedIndex >= 0 ? filteredCurrencies[focusedIndex] : filteredCurrencies[0];
                if (target) handleSelect(target.code);
            }
        },
        [filteredCurrencies, focusedIndex, handleSelect]
    );

    // Format a live exchange rate for display (e.g. "≈ 0.23 EUR per 1 PLN")
    const formatRate = useCallback(
        (code: string): string | null => {
            if (code === 'PLN') return null;
            const m = rateMap[code];
            if (!m || m <= 0) return null;
            return `1 zł = ${m < 0.01 ? m.toFixed(4) : m < 0.1 ? m.toFixed(3) : m.toFixed(2)} ${code}`;
        },
        [rateMap]
    );

    const isRatesLoading = loading || ratesLoading;

    const dropdownAriaLabel = t('pricing.currencySelectorLabel', 'Display currency');

    const dropdownInner = (
        <>
            <div className="px-3 pt-3 pb-2 border-b border-foreground/5">
                <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-foreground/40 mb-2">
                    {t('pricing.quickSelect', 'Quick select')}
                </p>
                <div className="flex flex-wrap gap-1.5">
                    {quickCurrencies.map((c) => {
                        const isActive = c.code === value;
                        return (
                            <button
                                key={c.code}
                                type="button"
                                onClick={() => handleSelect(c.code)}
                                className={[
                                    'inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold',
                                    'transition-all duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#775262]/30',
                                    isActive
                                        ? 'text-[#3F212E]'
                                        : 'text-foreground/65 hover:text-[#3F212E]',
                                ].join(' ')}
                                style={createCurrencySubtleStyle(isActive)}
                                role="option"
                                aria-selected={isActive}
                            >
                                <span>{c.flag}</span>
                                <span>{c.code}</span>
                                {isActive && (
                                    <Check
                                        className="w-2.5 h-2.5 ml-0.5 text-[#775262]"
                                        aria-hidden
                                    />
                                )}
                            </button>
                        );
                    })}
                </div>
            </div>

            {searchable && (
                <div className="px-3 py-2 border-b border-foreground/5">
                    <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-foreground/35 pointer-events-none" />
                        <input
                            ref={inputRef}
                            type="text"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            onKeyDown={handleSearchKeyDown}
                            placeholder={t('pricing.searchCurrency', 'Search currency…')}
                            className="w-full pl-8 pr-3 py-1.5 text-sm rounded-lg
                                            bg-foreground/[0.03] border border-foreground/6
                                            focus:outline-none focus:ring-2 focus:ring-[#775262]/20 focus:border-foreground/12
                                            placeholder:text-foreground/35 text-foreground transition-all duration-150"
                            aria-label={t('pricing.searchCurrency', 'Search currency')}
                            role="combobox"
                            aria-autocomplete="list"
                            aria-controls="currency-list"
                            aria-activedescendant={
                                focusedIndex >= 0
                                    ? `currency-option-${filteredCurrencies[focusedIndex]?.code}`
                                    : undefined
                            }
                        />
                    </div>
                </div>
            )}

            <div className="flex items-center justify-between px-4 py-1.5 text-[10px] font-semibold tracking-[0.1em] uppercase text-foreground/40 border-b border-foreground/5">
                <span>
                    {filteredCurrencies.length}
                    {' / '}
                    {availableCurrencies.length} {t('pricing.currenciesAvailable', 'currencies')}
                </span>
                {rates.source && (
                    <span className="normal-case text-[9px] text-foreground/30 font-normal tracking-normal">
                        {t('pricing.ratesFrom', 'Rates: NBP')}
                    </span>
                )}
            </div>

            <div
                id="currency-list"
                ref={listRef}
                className="max-h-60 overflow-y-auto py-1 overscroll-contain"
                role="listbox"
            >
                {filteredCurrencies.length === 0 ? (
                    <div className="px-4 py-6 text-center text-sm text-foreground/45">
                        {t('pricing.noCurrencies', 'No currencies found')}
                    </div>
                ) : (
                    filteredCurrencies.map((currency, idx) => {
                        const isActive = value === currency.code;
                        const isFocused = focusedIndex === idx;
                        const rate = formatRate(currency.code);
                        return (
                            <button
                                key={currency.code}
                                id={`currency-option-${currency.code}`}
                                data-currency-item
                                type="button"
                                onClick={() => handleSelect(currency.code)}
                                onMouseEnter={() => setFocusedIndex(idx)}
                                className={[
                                    'mx-2 flex w-[calc(100%-1rem)] items-center justify-between gap-2 px-3 py-2 rounded-lg',
                                    'text-sm transition-all duration-150',
                                    isActive ? 'text-[#3F212E] font-medium' : 'text-foreground/65',
                                ].join(' ')}
                                style={
                                    isActive || isFocused
                                        ? createCurrencySubtleStyle(true)
                                        : createCurrencySubtleStyle(false)
                                }
                                role="option"
                                aria-selected={isActive}
                            >
                                <span className="flex items-center gap-2 min-w-0">
                                    <span className="text-base leading-none shrink-0">
                                        {currency.flag}
                                    </span>
                                    <span className="text-left min-w-0">
                                        <span className="font-semibold block">{currency.code}</span>
                                        <span className="text-[11px] text-foreground/50 truncate block max-w-[140px]">
                                            {currency.label}
                                        </span>
                                    </span>
                                </span>
                                <span className="shrink-0 flex items-center gap-1.5">
                                    {rate && (
                                        <span className="text-[10px] text-foreground/40 font-medium tabular-nums whitespace-nowrap">
                                            {rate}
                                        </span>
                                    )}
                                    {isActive && (
                                        <motion.span
                                            initial={{ scale: 0.5, opacity: 0 }}
                                            animate={{ scale: 1, opacity: 1 }}
                                            transition={{
                                                type: 'spring',
                                                stiffness: 500,
                                                damping: 30,
                                            }}
                                        >
                                            <Check className="w-3.5 h-3.5 text-[#775262]" />
                                        </motion.span>
                                    )}
                                </span>
                            </button>
                        );
                    })
                )}
            </div>
        </>
    );

    return (
        <>
            <div ref={containerRef} className={`relative ${className}`}>
                {label && (
                    <label className="block text-xs font-medium tracking-wider uppercase text-foreground/70 mb-1.5">
                        {label}
                    </label>
                )}

                {/* ── Trigger button ── */}
                <button
                    type="button"
                    onClick={() => !disabled && setIsOpen((o) => !o)}
                    onKeyDown={handleTriggerKeyDown}
                    disabled={disabled}
                    className={[
                        'relative w-full flex items-center justify-between gap-2 px-4 py-3 rounded-xl',
                        'text-sm text-foreground transition-all duration-200',
                        'focus:outline-none focus:ring-2 focus:ring-[var(--beige-richest-hex,#cea277)]/30',
                        disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer',
                        error ? 'border-red-300 dark:border-red-500/30' : '',
                    ].join(' ')}
                    style={createCurrencyPillStyle(isOpen)}
                    aria-haspopup="listbox"
                    aria-expanded={isOpen}
                    aria-label={`${t('pricing.currencyAriaLabel', 'Display currency')}: ${selectedOption?.code ?? value}`}
                >
                    {/* Selected value */}
                    <span className="relative z-10 flex items-center gap-2 min-w-0">
                        <span className="text-base leading-none shrink-0">
                            {selectedOption?.flag ?? '🌐'}
                        </span>
                        <span className="font-medium truncate">
                            {selectedOption?.code ?? value}
                            <span className="text-foreground/55 ml-1">
                                ({selectedOption?.symbol ?? ''})
                            </span>
                        </span>
                    </span>

                    {/* Right side: chevron indicator */}
                    <span className="relative z-10 shrink-0 flex items-center gap-1.5">
                        {isRatesLoading ? (
                            <span
                                className="w-4 h-4 rounded-full border border-[#AE919D]/40 border-t-[#866877] animate-spin"
                                aria-hidden="true"
                            />
                        ) : (
                            <ChevronDown
                                className={`w-4 h-4 transition-transform duration-300 ${isOpen ? 'rotate-180 text-[#775262]' : 'text-[#AE919D]'}`}
                            />
                        )}
                    </span>
                </button>

                {/* Error */}
                {error && (
                    <motion.div
                        initial={{ opacity: 0, y: -4 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="flex items-center gap-1 mt-1.5 text-xs text-red-500"
                    >
                        <AlertCircle className="w-3 h-3 shrink-0" />
                        <span>{error}</span>
                    </motion.div>
                )}

                {/* Rate error / fallback notice */}
                {ratesError && (
                    <motion.div
                        initial={{ opacity: 0, y: -4 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="flex items-center gap-1.5 mt-1.5 text-xs text-amber-600"
                    >
                        <AlertCircle className="w-3 h-3 shrink-0" />
                        <span>{t('pricing.ratesUsingFallback', 'Using fallback rates')}</span>
                        <button
                            type="button"
                            onClick={() => refresh()}
                            className="inline-flex items-center gap-0.5 hover:underline font-medium"
                            aria-label={t('pricing.retry', 'Retry')}
                        >
                            <RefreshCw className="w-3 h-3" />
                            {t('pricing.retry', 'Retry')}
                        </button>
                    </motion.div>
                )}

                {/* ── Dropdown (inline, or portaled when portalDropdown — avoids glass card clipping) ── */}
                {!portalDropdown && (
                    <AnimatePresence>
                        {isOpen && (
                            <motion.div
                                initial={{ opacity: 0, y: 6, scale: 0.97 }}
                                animate={{ opacity: 1, y: 0, scale: 1 }}
                                exit={{ opacity: 0, y: 6, scale: 0.97 }}
                                transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                                className="absolute z-50 w-full mt-2 rounded-xl overflow-hidden"
                                style={currencyDropdownStyle}
                                role="listbox"
                                aria-label={dropdownAriaLabel}
                            >
                                {dropdownInner}
                            </motion.div>
                        )}
                    </AnimatePresence>
                )}
            </div>
            {portalDropdown &&
                typeof document !== 'undefined' &&
                createPortal(
                    <AnimatePresence>
                        {isOpen && portalLayout && (
                            <motion.div
                                ref={dropdownRef}
                                initial={{ opacity: 0, y: 6, scale: 0.97 }}
                                animate={{ opacity: 1, y: 0, scale: 1 }}
                                exit={{ opacity: 0, y: 6, scale: 0.97 }}
                                transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                                className={[
                                    portalLayout.isMobileViewport ? 'absolute' : 'fixed',
                                    'z-[400] rounded-xl overflow-hidden max-w-[calc(100vw-16px)]',
                                ].join(' ')}
                                style={{
                                    ...currencyDropdownStyle,
                                    top: portalLayout.top,
                                    left: portalLayout.left,
                                    width: portalLayout.width,
                                }}
                                role="listbox"
                                aria-label={dropdownAriaLabel}
                            >
                                {dropdownInner}
                            </motion.div>
                        )}
                    </AnimatePresence>,
                    document.body
                )}
        </>
    );
}

/**
 * Hook to manage currency preference with automatic persistence
 */
export function useCurrencySelector(defaultCurrency?: DisplayCurrency) {
    const [selectedCurrency, setSelectedCurrency] = useState<DisplayCurrency>(
        defaultCurrency || 'PLN'
    );
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    // Load initial preference
    useEffect(() => {
        async function loadPreference() {
            setIsLoading(true);
            setError(null);

            try {
                // First check localStorage for immediate availability
                let storedCurrency: DisplayCurrency | null = null;
                if (typeof window !== 'undefined') {
                    storedCurrency = normalizeDisplayCurrency(
                        window.localStorage.getItem(CURRENCY_STORAGE_KEY)
                    );
                }

                // Then try API for server-synced preference
                try {
                    const response = await apiService.getCurrencyPreference();
                    const apiCurrency = normalizeDisplayCurrency(response.data?.currency);

                    if (apiCurrency) {
                        setSelectedCurrency(apiCurrency);
                        if (typeof window !== 'undefined') {
                            window.localStorage.setItem(CURRENCY_STORAGE_KEY, apiCurrency);
                        }
                        setIsLoading(false);
                        return;
                    }
                } catch {
                    // Fall through to other options
                }

                // Fall back to localStorage or browser detection
                setSelectedCurrency(storedCurrency || detectPreferredCurrencyFromBrowser());
            } catch (err) {
                const message = err instanceof Error ? err.message : 'Failed to load currency';
                setError(message);
                setSelectedCurrency(defaultCurrency || detectPreferredCurrencyFromBrowser());
            } finally {
                setIsLoading(false);
            }
        }

        loadPreference();
    }, [defaultCurrency]);

    const updateCurrency = useCallback(async (currency: DisplayCurrency) => {
        setSelectedCurrency(currency);
        setError(null);

        // Persist immediately to localStorage
        if (typeof window !== 'undefined') {
            window.localStorage.setItem(CURRENCY_STORAGE_KEY, currency);
        }

        // Try to sync with API
        try {
            await apiService.updateCurrencyPreference(currency);
        } catch (err) {
            // Log but don't update state - localStorage provides fallback
            logger.warn('Failed to sync currency preference', { error: err });
        }
    }, []);

    return {
        currency: selectedCurrency,
        setCurrency: updateCurrency,
        isLoading,
        error,
    };
}

export default CurrencySelector;
