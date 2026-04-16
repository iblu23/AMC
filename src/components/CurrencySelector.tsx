'use client';

import { useState, useCallback, useMemo, useRef, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Search, ChevronDown, AlertCircle, Check, RefreshCw, Zap } from 'lucide-react';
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
 * Glassmorphism styles matching LandingHeader translation dropdown
 */
const createCurrencyPillStyle = (isActive = false): React.CSSProperties => ({
    background: isActive
        ? 'linear-gradient(135deg, rgba(255,255,255,0.24) 0%, rgba(var(--beige-orchid-rgb), 0.44) 48%, rgba(var(--beige-plum-rgb), 0.26) 100%)'
        : 'linear-gradient(135deg, rgba(255,255,255,0.14) 0%, rgba(var(--beige-orchid-rgb), 0.26) 48%, rgba(var(--beige-plum-rgb), 0.16) 100%)',
    backdropFilter: 'blur(16px) saturate(1.35)',
    WebkitBackdropFilter: 'blur(16px) saturate(1.35)',
    border: isActive
        ? '1px solid rgba(var(--beige-plum-rgb), 0.30)'
        : '1px solid rgba(var(--beige-plum-rgb), 0.18)',
    boxShadow: isActive
        ? 'inset 0 1px 0 rgba(255,255,255,0.34)'
        : 'inset 0 1px 0 rgba(255,255,255,0.26)',
});

const createCurrencySubtleStyle = (isActive = false): React.CSSProperties => ({
    background: isActive
        ? 'linear-gradient(135deg, rgba(255,255,255,0.24) 0%, rgba(var(--beige-orchid-rgb), 0.40) 55%, rgba(var(--beige-plum-rgb), 0.24) 100%)'
        : 'linear-gradient(135deg, rgba(255,255,255,0.16) 0%, rgba(var(--beige-orchid-rgb), 0.24) 55%, rgba(var(--beige-plum-rgb), 0.14) 100%)',
    backdropFilter: 'blur(14px) saturate(1.25)',
    WebkitBackdropFilter: 'blur(14px) saturate(1.25)',
    border: isActive
        ? '1px solid rgba(var(--beige-plum-rgb), 0.28)'
        : '1px solid rgba(var(--beige-plum-rgb), 0.16)',
    boxShadow: isActive
        ? 'inset 0 1px 0 rgba(255,255,255,0.32)'
        : 'inset 0 1px 0 rgba(255,255,255,0.24)',
});

const currencyGlassGlowStyle: React.CSSProperties = {
    background:
        'linear-gradient(135deg, rgba(255,255,255,0.24) 0%, rgba(var(--beige-orchid-rgb), 0.36) 45%, rgba(var(--beige-plum-rgb), 0.26) 100%)',
};

const currencyGlassEdgeStyle: React.CSSProperties = {
    background:
        'linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.38) 28%, rgba(255,255,255,0.48) 50%, rgba(255,255,255,0.38) 72%, transparent 100%)',
};

const currencyDropdownStyle: React.CSSProperties = {
    background:
        'linear-gradient(135deg, rgba(255,255,255,0.94) 0%, rgba(var(--beige-orchid-rgb), 0.92) 56%, rgba(var(--beige-plum-rgb), 0.18) 100%)',
    border: '1px solid rgba(var(--beige-plum-rgb), 0.20)',
    boxShadow:
        '0 14px 40px rgba(45,32,44,0.10), 0 2px 8px rgba(var(--beige-plum-rgb), 0.10), inset 0 1px 0 rgba(255,255,255,0.36)',
    backdropFilter: 'blur(16px) saturate(1.2)',
    WebkitBackdropFilter: 'blur(16px) saturate(1.2)',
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
    /** True while a React transition for currency update is in-flight */
    transitioning?: boolean;
    /** Disable the selector */
    disabled?: boolean;
    /** Additional CSS classes */
    className?: string;
    /** Label for the selector */
    label?: string;
    /** Show search input */
    searchable?: boolean;
}

/**
 * Enhanced Currency Selector — seamless, no-reload currency switching.
 *
 * Key design decisions:
 * - `onChange` is called immediately on selection; the dropdown closes instantly.
 * - API persistence is fire-and-forget (localStorage is the source of truth for UX).
 * - The `transitioning` prop drives a non-blocking shimmer on the trigger button
 *   while the React transition resolves (prices update in background).
 * - Arrow-key navigation, quick-select chips for top currencies, and live NBP
 *   rates displayed inline in the dropdown list.
 */
export function CurrencySelector({
    value,
    onChange,
    loading = false,
    transitioning = false,
    disabled = false,
    className = '',
    label,
    searchable = true,
}: CurrencySelectorProps) {
    const { t } = useTranslation();
    const [isOpen, setIsOpen] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [focusedIndex, setFocusedIndex] = useState(-1);
    const [error, setError] = useState<string | null>(null);
    const inputRef = useRef<HTMLInputElement>(null);
    const listRef = useRef<HTMLDivElement>(null);
    const containerRef = useRef<HTMLDivElement>(null);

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

    // Close on outside click
    useEffect(() => {
        function handleOutside(e: MouseEvent) {
            if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
                setIsOpen(false);
                setSearchQuery('');
            }
        }
        if (isOpen) {
            document.addEventListener('mousedown', handleOutside);
            setTimeout(() => inputRef.current?.focus(), 40);
        }
        return () => document.removeEventListener('mousedown', handleOutside);
    }, [isOpen]);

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

    return (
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
                {/* Glass glow on open */}
                <motion.span
                    className="absolute inset-0 rounded-xl pointer-events-none"
                    style={currencyGlassGlowStyle}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: isOpen ? 1 : 0 }}
                    transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                />
                {/* Top edge shimmer */}
                <span
                    className="absolute inset-x-3 top-0 h-px rounded-full pointer-events-none"
                    style={currencyGlassEdgeStyle}
                />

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

                {/* Right side: transitioning pulse OR chevron */}
                <span className="relative z-10 shrink-0 flex items-center gap-1.5">
                    {transitioning && (
                        <motion.span
                            className="inline-block w-1.5 h-1.5 rounded-full bg-[#866877]"
                            animate={{ opacity: [0.4, 1, 0.4] }}
                            transition={{ duration: 1, repeat: Infinity, ease: 'easeInOut' }}
                            aria-hidden="true"
                        />
                    )}
                    {isRatesLoading && !transitioning ? (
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

            {/* ── Dropdown ── */}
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
                        aria-label={t('pricing.currencySelectorLabel', 'Display currency')}
                    >
                        {/* ── Quick-select chips ── */}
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
                                                'inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold',
                                                'transition-all duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#775262]/30',
                                                isActive
                                                    ? 'text-[#3F212E]'
                                                    : 'text-foreground/65 hover:text-[#3F212E]',
                                            ].join(' ')}
                                            style={{
                                                background: isActive
                                                    ? 'linear-gradient(135deg,rgba(240,232,223,0.95) 0%,rgba(245,237,228,0.85) 100%)'
                                                    : 'rgba(255,255,255,0.5)',
                                                border: `1px solid ${isActive ? 'rgba(119,82,98,0.25)' : 'rgba(174,145,157,0.18)'}`,
                                                boxShadow: isActive
                                                    ? '0 1px 4px rgba(63,33,46,0.08)'
                                                    : 'none',
                                            }}
                                            role="option"
                                            aria-selected={isActive}
                                        >
                                            <span>{c.flag}</span>
                                            <span>{c.code}</span>
                                            {isActive && (
                                                <Zap
                                                    className="w-2.5 h-2.5 ml-0.5 text-[#775262]"
                                                    aria-hidden
                                                />
                                            )}
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

                        {/* ── Search ── */}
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
                                        placeholder={t(
                                            'pricing.searchCurrency',
                                            'Search currency…'
                                        )}
                                        className="w-full pl-8 pr-3 py-1.5 text-sm rounded-lg
                                            bg-foreground/[0.04] border border-foreground/8
                                            focus:outline-none focus:ring-2 focus:ring-[var(--beige-richest-hex,#cea277)]/20
                                            placeholder:text-foreground/35 text-foreground"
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

                        {/* ── Count row ── */}
                        <div className="flex items-center justify-between px-4 py-1.5 text-[10px] font-semibold tracking-[0.1em] uppercase text-foreground/40 border-b border-foreground/5">
                            <span>
                                {filteredCurrencies.length}
                                {' / '}
                                {availableCurrencies.length}{' '}
                                {t('pricing.currenciesAvailable', 'currencies')}
                            </span>
                            {rates.source && (
                                <span className="normal-case text-[9px] text-foreground/30 font-normal tracking-normal">
                                    {t('pricing.ratesFrom', 'Rates: NBP')}
                                </span>
                            )}
                        </div>

                        {/* ── List ── */}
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
                                                isActive
                                                    ? 'text-[#3F212E] font-medium'
                                                    : 'text-foreground/65',
                                                isFocused && !isActive ? 'bg-foreground/5' : '',
                                            ].join(' ')}
                                            style={
                                                isActive
                                                    ? createCurrencySubtleStyle(true)
                                                    : undefined
                                            }
                                            role="option"
                                            aria-selected={isActive}
                                        >
                                            <span className="flex items-center gap-2 min-w-0">
                                                <span className="text-base leading-none shrink-0">
                                                    {currency.flag}
                                                </span>
                                                <span className="text-left min-w-0">
                                                    <span className="font-semibold block">
                                                        {currency.code}
                                                    </span>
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
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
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
