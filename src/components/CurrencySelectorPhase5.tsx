'use client';

/**
 * Currency Selector — Phase 5 Premium UX Architecture
 *
 * Key improvements:
 * - Instant UI updates via optimistic currency switching
 * - No spinner-heavy UX during currency selection
 * - Uses currencyStore for state management
 * - Multi-tab consistency via BroadcastChannel
 * - Server-authoritative prices (no client conversion)
 *
 * Target UX:
 * user clicks currency -> UI updates instantly (no blocking API, no recalculation delay)
 */

import { useState, useCallback, useMemo, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import { Search, ChevronDown, AlertCircle, Check, RefreshCw } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import {
    useExchangeRates,
    getCurrencyOption,
    getPriorityCurrencyOptions,
} from '@/hooks/useExchangeRatesPhase5';
import { useCurrencyStore } from '@/stores/currencyStore';
import {
    normalizeDisplayCurrency,
    detectPreferredCurrencyFromBrowser,
    type DisplayCurrency,
} from '@/lib/currency';
import { logger } from '@/lib/client-logger';

// =============================================================================
// Constants
// =============================================================================

const CURRENCY_STORAGE_KEY = 'amc-preferred-currency';
const PRIORITY_CURRENCIES: DisplayCurrency[] = ['PLN', 'EUR', 'USD', 'GBP', 'CHF', 'CAD', 'NOK', 'SEK', 'BRL', 'AUD', 'NZD', 'BGN', 'CZK', 'DKK', 'HUF', 'ISK', 'UAH', 'RON'];

// =============================================================================
// Styles (matching AMC glassmorphism design system)
// =============================================================================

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

// =============================================================================
// Types
// =============================================================================

export interface CurrencyOption {
    code: DisplayCurrency;
    label: string;
    symbol: string;
    region: string;
    flag: string;
}

interface CurrencySelectorProps {
    /** Currently selected currency (controlled) */
    value?: DisplayCurrency;
    /** Callback when currency changes */
    onChange?: (currency: DisplayCurrency) => void;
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
    /** Size variant */
    size?: 'sm' | 'md' | 'lg';
    /**
     * When true, the top-4 priority currencies are rendered as inline pill buttons
     * directly beside the trigger button for one-click switching without opening
     * the dropdown. The quick-select section is removed from the dropdown in this mode.
     */
    inlineQuickSelect?: boolean;
}

// =============================================================================
// Component
// =============================================================================

export function CurrencySelectorPhase5({
    value: controlledValue,
    onChange,
    loading = false,
    disabled = false,
    className = '',
    label,
    searchable = true,
    portalDropdown = false,
    size = 'md',
    inlineQuickSelect = false,
}: CurrencySelectorProps) {
    const { t } = useTranslation();
    const [isOpen, setIsOpen] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [focusedIndex, setFocusedIndex] = useState(-1);
    const [error, setError] = useState<string | null>(null);

    const inputRef = useRef<HTMLInputElement>(null);
    const listRef = useRef<HTMLDivElement>(null);
    const containerRef = useRef<HTMLDivElement>(null);
    const triggerButtonRef = useRef<HTMLButtonElement>(null);
    const dropdownRef = useRef<HTMLDivElement>(null);

    const [portalLayout, setPortalLayout] = useState<{
        top: number;
        left: number;
        width: number;
        isMobileViewport: boolean;
    } | null>(null);

    // Use Phase 5 exchange rates hook
    const {
        rates,
        isLoading: ratesLoading,
        isError: ratesError,
        refresh,
        effectiveCurrency,
        setCurrency,
        confirmCurrencyChange,
        isCurrencySwitching,
    } = useExchangeRates({ prefetch: true });

    // Use uncontrolled internal state if not controlled externally
    const [internalCurrency, setInternalCurrency] = useState<DisplayCurrency>('PLN');

    const currentCurrency = controlledValue ?? effectiveCurrency ?? internalCurrency;
    const displayCurrency = currentCurrency; // For display, use current (not pending)

    // Build rate lookup
    const rateMap = useMemo<Record<string, number>>(() => {
        const map: Record<string, number> = {};
        for (const r of rates.rates) {
            map[r.code] = r.multiplier;
        }
        return map;
    }, [rates.rates]);

    // Build currency options from rates
    const currencyOptions = useMemo<CurrencyOption[]>(() => {
        const options = rates.rates.map((rate) => getCurrencyOption(rate));

        // Sort by priority, then alphabetically
        options.sort((a, b) => {
            const ai = PRIORITY_CURRENCIES.indexOf(a.code as DisplayCurrency);
            const bi = PRIORITY_CURRENCIES.indexOf(b.code as DisplayCurrency);
            if (ai !== -1 && bi !== -1) return ai - bi;
            if (ai !== -1) return -1;
            if (bi !== -1) return 1;
            return a.code.localeCompare(b.code);
        });

        return options;
    }, [rates.rates]);

    const availableCurrencies = useMemo(
        () => (currencyOptions.length > 0 ? currencyOptions : getPriorityCurrencyOptions(rates.rates)),
        [currencyOptions, rates.rates]
    );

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
        () => availableCurrencies.find((o) => o.code === displayCurrency) ?? availableCurrencies[0],
        [displayCurrency, availableCurrencies]
    );

    // Quick-access chips — all priority currencies
    const quickCurrencies = useMemo(
        () =>
            PRIORITY_CURRENCIES.slice(0, 18)
                .map((code) => availableCurrencies.find((c) => c.code === code))
                .filter((c): c is CurrencyOption => Boolean(c)),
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

    // Portal positioning — always `position: fixed` so no scroll offsets are needed.
    // Anchors to the trigger button, not the full container (which includes inline pills).
    useEffect(() => {
        if (!isOpen || !portalDropdown) {
            setPortalLayout(null);
            return;
        }

        let rafId: number | null = null;

        const scheduleMeasure = () => {
            if (rafId != null) return;
            rafId = window.requestAnimationFrame(() => {
                rafId = null;
                measure();
            });
        };

        const measure = () => {
            // Anchor to the trigger button (not the container which includes inline pills)
            const anchor = triggerButtonRef.current ?? containerRef.current;
            if (!anchor) return;

            const r = anchor.getBoundingClientRect();
            const visualViewport = window.visualViewport;
            const pad = 8;
            const viewportWidth = visualViewport?.width ?? window.innerWidth;
            const isMobileViewport = viewportWidth < 640;

            let left: number;
            let width: number;

            if (isMobileViewport) {
                // Full-width panel on mobile, inset 8px from each side
                left = pad;
                width = viewportWidth - 2 * pad;
            } else {
                // Left-align to trigger button, min 240px, max 480px, clamped to viewport
                const minW = Math.max(r.width, 240);
                width = Math.min(minW, 480);
                left = Math.min(
                    Math.max(pad, r.left),
                    viewportWidth - width - pad
                );
            }

            // `fixed` positioning — top is simply viewport-relative, no scroll offset
            const top = r.bottom + 6;

            setPortalLayout((prev) => {
                const nextLayout = { top, left, width, isMobileViewport };
                if (
                    prev &&
                    Math.abs(prev.top - nextLayout.top) < 0.5 &&
                    Math.abs(prev.left - nextLayout.left) < 0.5 &&
                    Math.abs(prev.width - nextLayout.width) < 0.5
                ) {
                    return prev;
                }
                return nextLayout;
            });
        };

        measure();
        window.addEventListener('resize', scheduleMeasure);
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

    // =============================================================================
    // Currency selection — INSTANT with optimistic updates
    // =============================================================================

    const handleSelect = useCallback(
        async (currencyCode: string) => {
            const normalized = normalizeDisplayCurrency(currencyCode);
            if (!normalized) {
                setError('Invalid currency selected');
                return;
            }

            // INSTANT: Close UI immediately
            setIsOpen(false);
            setSearchQuery('');
            setError(null);

            if (normalized === currentCurrency) return;

            // Phase 5: Optimistic update via store
            // This triggers immediate UI update in all subscribed components
            setCurrency(normalized, { optimistic: true });

            // Update internal state if uncontrolled
            if (!controlledValue) {
                setInternalCurrency(normalized);
            }

            // Fire onChange callback immediately
            onChange?.(normalized);

            // Persist preference
            if (typeof window !== 'undefined') {
                window.localStorage.setItem(CURRENCY_STORAGE_KEY, normalized);
            }

            // Confirm immediately — preference already persisted to localStorage above.
            confirmCurrencyChange(normalized);
            logger.info('Currency preference synced', { currency: normalized });
        },
        [currentCurrency, controlledValue, onChange, setCurrency, confirmCurrencyChange]
    );

    // Keyboard navigation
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

    // Format rate display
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

    // Size variants
    const sizeClasses = {
        sm: 'px-3 py-2 text-xs',
        md: 'px-4 py-3 text-sm',
        lg: 'px-5 py-4 text-base',
    };

    // =============================================================================
    // Render: Dropdown content
    // =============================================================================

    const dropdownInner = (
        <>
            {/* Quick select chips — only inside dropdown when NOT in inlineQuickSelect mode */}
            {!inlineQuickSelect && (
                <div className="px-3 pt-3 pb-2 border-b border-foreground/5">
                    <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-foreground/40 mb-2">
                        {t('pricing.quickSelect', 'Quick select')}
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                        {quickCurrencies.map((c) => {
                            const isActive = c.code === displayCurrency;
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
                                        <Check className="w-2.5 h-2.5 ml-0.5 text-[#775262]" aria-hidden />
                                    )}
                                </button>
                            );
                        })}
                    </div>
                </div>
            )}

            {/* Search input */}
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
                        />
                    </div>
                </div>
            )}

            {/* Currency count header */}
            <div className="flex items-center justify-between px-4 py-1.5 text-[10px] font-semibold tracking-[0.1em] uppercase text-foreground/40 border-b border-foreground/5">
                <span>
                    {filteredCurrencies.length} / {availableCurrencies.length}{' '}
                    {t('pricing.currenciesAvailable', 'currencies')}
                </span>
                {rates.source && (
                    <span className="normal-case text-[9px] text-foreground/30 font-normal tracking-normal">
                        {t('pricing.ratesFrom', 'Rates: NBP')}
                    </span>
                )}
            </div>

            {/* Currency list */}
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
                        const isActive = displayCurrency === currency.code;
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
                                    <span className="text-base leading-none shrink-0">{currency.flag}</span>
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

    // =============================================================================
    // Render: Main component
    // =============================================================================

    return (
        <>
            <div ref={containerRef} className={`relative ${className}`}>
                {label && (
                    <label className="block text-xs font-medium tracking-wider uppercase text-foreground/70 mb-1.5">
                        {label}
                    </label>
                )}

                {/* Trigger row: [flag+code button] [quick pills?] */}
                <div className={inlineQuickSelect ? 'flex flex-wrap items-center gap-1.5' : undefined}>
                    {/* Main trigger button */}
                    <button
                        ref={triggerButtonRef}
                        type="button"
                        onClick={() => !disabled && setIsOpen((o) => !o)}
                        onKeyDown={handleTriggerKeyDown}
                        disabled={disabled}
                        className={[
                            'relative flex items-center justify-between gap-2 rounded-xl',
                            inlineQuickSelect ? 'shrink-0' : 'w-full min-w-0',
                            'text-foreground transition-all duration-200',
                            'focus:outline-none focus:ring-2 focus:ring-[var(--beige-richest-hex,#cea277)]/30',
                            disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer',
                            error ? 'border-red-300 dark:border-red-500/30' : '',
                            sizeClasses[size],
                        ].join(' ')}
                        style={createCurrencyPillStyle(isOpen)}
                        aria-haspopup="listbox"
                        aria-expanded={isOpen}
                        aria-label={`${t('pricing.currencyAriaLabel', 'Display currency')}: ${selectedOption?.code ?? displayCurrency}`}
                    >
                        {/* Selected value */}
                        <span className="relative z-10 flex items-center gap-2 min-w-0">
                            <span className="text-base leading-none shrink-0">
                                {selectedOption?.flag ?? '🌐'}
                            </span>
                            <span className="font-medium truncate">
                                {selectedOption?.code ?? displayCurrency}
                                <span className="text-foreground/55 ml-1">
                                    ({selectedOption?.symbol ?? ''})
                                </span>
                            </span>
                            {/* Optimistic indicator - subtle pulse when switching */}
                            {isCurrencySwitching && (
                                <span className="relative flex h-2 w-2 ml-1">
                                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#775262] opacity-75" />
                                    <span className="relative inline-flex rounded-full h-2 w-2 bg-[#775262]" />
                                </span>
                            )}
                        </span>

                        {/* Chevron indicator */}
                        <span className="relative z-10 shrink-0 flex items-center gap-1.5">
                            {isRatesLoading ? (
                                <span
                                    className="w-4 h-4 rounded-full border border-[#AE919D]/40 border-t-[#866877] animate-spin"
                                    aria-hidden="true"
                                />
                            ) : (
                                <ChevronDown
                                    className={`w-4 h-4 transition-transform duration-300 ${
                                        isOpen ? 'rotate-180 text-[#775262]' : 'text-[#AE919D]'
                                    }`}
                                />
                            )}
                        </span>
                    </button>

                    {/* Inline quick-select pills — always visible, one-click switching */}
                    {inlineQuickSelect && (
                        <div className="flex items-center gap-1" role="group" aria-label={t('pricing.quickSelect', 'Quick select')}>
                            {quickCurrencies.map((c) => {
                                const isActive = c.code === displayCurrency;
                                return (
                                    <button
                                        key={c.code}
                                        type="button"
                                        onClick={(e) => { e.stopPropagation(); void handleSelect(c.code); }}
                                        disabled={disabled}
                                        className={[
                                            'inline-flex flex-col items-center justify-center gap-0.5 px-2.5 py-1.5 rounded-xl',
                                            'text-[10px] font-semibold tracking-wide transition-all duration-150',
                                            'focus:outline-none focus-visible:ring-2 focus-visible:ring-[#775262]/30',
                                            isActive ? 'text-[#3F212E]' : 'text-foreground/60 hover:text-[#3F212E]',
                                            disabled ? 'opacity-40 cursor-not-allowed' : 'cursor-pointer',
                                        ].join(' ')}
                                        style={createCurrencySubtleStyle(isActive)}
                                        aria-label={`${c.code}${isActive ? ' (active)' : ''}`}
                                        aria-pressed={isActive}
                                    >
                                        <span className="text-sm leading-none">{c.flag}</span>
                                        <span>{c.code}</span>
                                    </button>
                                );
                            })}
                        </div>
                    )}
                </div>

                {/* Error message */}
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

                {/* Inline dropdown */}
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

            {/* Portaled dropdown */}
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
                                className="fixed z-[400] rounded-xl overflow-hidden"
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

// =============================================================================
// Hook for currency preference management
// =============================================================================

export function useCurrencySelector(defaultCurrency?: DisplayCurrency) {
    const [selectedCurrency, setSelectedCurrency] = useState<DisplayCurrency>(
        defaultCurrency || 'PLN'
    );
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const store = useCurrencyStore();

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

                // Hydrate store
                store.hydrateFromStorage();

                // Use store currency if available, otherwise fallback
                const effectiveCurrency = store.currentCurrency ?? storedCurrency ?? detectPreferredCurrencyFromBrowser();

                setSelectedCurrency(effectiveCurrency);

                // Sync with server (non-blocking)
                try {
                    // API sync would happen here
                    store.confirmCurrencyChange(effectiveCurrency);
                } catch {
                    // Silent fail - localStorage is source of truth
                }
            } catch (err) {
                const message = err instanceof Error ? err.message : 'Failed to load currency';
                setError(message);
                setSelectedCurrency(defaultCurrency || detectPreferredCurrencyFromBrowser());
            } finally {
                setIsLoading(false);
            }
        }

        void loadPreference();
    }, [defaultCurrency, store]);

    const updateCurrency = useCallback(
        async (currency: DisplayCurrency) => {
            setSelectedCurrency(currency);
            setError(null);

            // Optimistic update via store
            store.setCurrency(currency, { optimistic: true });

            // Persist immediately
            if (typeof window !== 'undefined') {
                window.localStorage.setItem(CURRENCY_STORAGE_KEY, currency);
            }

            // Confirm synchronously — localStorage is source of truth, no server round-trip needed
            store.confirmCurrencyChange(currency);
        },
        [store]
    );

    return {
        currency: selectedCurrency,
        setCurrency: updateCurrency,
        isLoading,
        error,
        isCurrencySwitching: store.pendingCurrency !== null,
        effectiveCurrency: store.pendingCurrency ?? selectedCurrency,
    };
}

export default CurrencySelectorPhase5;
