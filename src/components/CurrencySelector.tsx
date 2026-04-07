'use client';

import { useState, useCallback, useMemo, useRef, useEffect } from 'react';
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
import { SkeletonTextLine } from '@/components/SkeletonLoader';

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
    /** Show loading indicator */
    loading?: boolean;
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
 * Enhanced Currency Selector with search functionality
 * Provides visual feedback during data fetching and graceful degradation
 * Dynamically fetches currencies from NBP API
 */
export function CurrencySelector({
    value,
    onChange,
    loading = false,
    disabled = false,
    className = '',
    label,
    searchable = true,
}: CurrencySelectorProps) {
    const { t } = useTranslation();
    const [isOpen, setIsOpen] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [isUpdating, setIsUpdating] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const inputRef = useRef<HTMLInputElement>(null);
    const containerRef = useRef<HTMLDivElement>(null);

    // Fetch exchange rates from NBP API
    const { rates, isLoading: ratesLoading, isError: ratesError, refresh } = useExchangeRates();

    // Convert API rates to CurrencyOption format
    const currencyOptions = useMemo<CurrencyOption[]>(() => {
        const options = rates.rates.map((rate) => getCurrencyOption(rate));

        // Sort by priority (PLN, EUR, USD first) then alphabetically
        options.sort((a, b) => {
            const aPriority = PRIORITY_CURRENCIES.indexOf(a.code);
            const bPriority = PRIORITY_CURRENCIES.indexOf(b.code);

            if (aPriority !== -1 && bPriority !== -1) {
                return aPriority - bPriority;
            }
            if (aPriority !== -1) return -1;
            if (bPriority !== -1) return 1;

            return a.code.localeCompare(b.code);
        });

        return options;
    }, [rates.rates]);

    // Use API currencies or fallback
    const availableCurrencies =
        currencyOptions.length > 0 ? currencyOptions : DEFAULT_CURRENCY_OPTIONS;

    // Filter currencies based on search query
    const filteredCurrencies = useMemo(() => {
        if (!searchQuery.trim()) return availableCurrencies;

        const query = searchQuery.toLowerCase();
        return availableCurrencies.filter(
            (currency) =>
                currency.code.toLowerCase().includes(query) ||
                currency.label.toLowerCase().includes(query) ||
                currency.region.toLowerCase().includes(query) ||
                currency.symbol.toLowerCase().includes(query)
        );
    }, [searchQuery, availableCurrencies]);

    // Get current selected option
    const selectedOption = useMemo(
        () => availableCurrencies.find((opt) => opt.code === value) || availableCurrencies[0],
        [value, availableCurrencies]
    );

    // Handle click outside to close dropdown
    useEffect(() => {
        function handleClickOutside(event: MouseEvent) {
            if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
                setIsOpen(false);
                setSearchQuery('');
            }
        }

        if (isOpen) {
            document.addEventListener('mousedown', handleClickOutside);
            // Focus search input when dropdown opens
            setTimeout(() => inputRef.current?.focus(), 50);
        }

        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, [isOpen]);

    // Handle keyboard navigation
    const handleKeyDown = useCallback(
        (e: React.KeyboardEvent) => {
            if (e.key === 'Escape') {
                setIsOpen(false);
                setSearchQuery('');
            } else if (e.key === 'Enter' && isOpen && filteredCurrencies.length > 0) {
                handleSelect(filteredCurrencies[0].code as DisplayCurrency);
            } else if (e.key === 'ArrowDown' && !isOpen) {
                e.preventDefault();
                setIsOpen(true);
            }
        },
        [isOpen, filteredCurrencies]
    );

    // Handle currency selection
    const handleSelect = useCallback(
        async (currency: string) => {
            const normalizedCurrency = normalizeDisplayCurrency(currency);
            if (!normalizedCurrency) {
                setError('Invalid currency selected');
                return;
            }

            if (normalizedCurrency === value) {
                setIsOpen(false);
                setSearchQuery('');
                return;
            }

            setIsUpdating(true);
            setError(null);

            try {
                // Persist to localStorage for immediate availability
                if (typeof window !== 'undefined') {
                    window.localStorage.setItem(CURRENCY_STORAGE_KEY, normalizedCurrency);
                }

                // Try to persist via API
                try {
                    await apiService.updateCurrencyPreference(normalizedCurrency);
                } catch (apiError) {
                    // Log but don't fail - localStorage provides fallback
                    logger.warn('Failed to persist currency preference', { error: apiError });
                }

                onChange(normalizedCurrency);
                setIsOpen(false);
                setSearchQuery('');
            } catch (err) {
                const message = err instanceof Error ? err.message : 'Failed to update currency';
                setError(message);
                logger.error('Currency selection failed', { error: err, currency });
            } finally {
                setIsUpdating(false);
            }
        },
        [value, onChange]
    );

    const isLoading = loading || ratesLoading;

    return (
        <div ref={containerRef} className={`relative ${className}`}>
            {label && (
                <label className="block text-xs font-medium tracking-wider uppercase text-foreground/70 mb-1.5">
                    {label}
                </label>
            )}

            <button
                type="button"
                onClick={() => !disabled && !isLoading && !isUpdating && setIsOpen(!isOpen)}
                disabled={disabled || isLoading || isUpdating}
                className={`
                    w-full flex items-center justify-between gap-2 px-4 py-3 rounded-xl
                    text-sm text-foreground
                    transition-all duration-200
                    focus:outline-none focus:ring-2 focus:ring-[var(--beige-richest-hex,#cea277)]/30
                    ${
                        disabled || isLoading || isUpdating
                            ? 'opacity-60 cursor-not-allowed'
                            : 'cursor-pointer'
                    }
                    ${error ? 'border-red-300 dark:border-red-500/30' : ''}
                `}
                style={createCurrencyPillStyle(isOpen)}
                aria-haspopup="listbox"
                aria-expanded={isOpen}
                aria-busy={isLoading || isUpdating}
                aria-label={`Select currency, currently ${selectedOption.code}`}
            >
                <motion.span
                    className="absolute inset-0 rounded-xl"
                    style={currencyGlassGlowStyle}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: isOpen ? 1 : 0 }}
                    transition={{
                        duration: 0.35,
                        ease: [0.22, 1, 0.36, 1],
                    }}
                />
                <span
                    className="absolute inset-x-3 top-0 h-px rounded-full pointer-events-none"
                    style={currencyGlassEdgeStyle}
                />
                <span className="relative z-10 flex items-center gap-2">
                    <span className="text-base">{selectedOption.flag}</span>
                    <span className="font-medium">
                        {selectedOption.code}
                        <span className="text-foreground/60 ml-1">({selectedOption.symbol})</span>
                    </span>
                </span>

                {isLoading || isUpdating ? (
                    <span className="relative z-10 inline-flex" aria-hidden="true">
                        <SkeletonTextLine className="h-3 w-8 rounded-full" />
                    </span>
                ) : (
                    <ChevronDown
                        className={`relative z-10 w-4 h-4 transition-all duration-400 ${isOpen ? 'rotate-180 text-beige-plum' : 'text-beige-plum/70'}`}
                    />
                )}
            </button>

            {/* Error message */}
            {error && (
                <motion.div
                    initial={{ opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="flex items-center gap-1 mt-1.5 text-xs text-red-500"
                >
                    <AlertCircle className="w-3 h-3" />
                    <span>{error}</span>
                </motion.div>
            )}

            {/* Rate source info */}
            {ratesError && (
                <motion.div
                    initial={{ opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="flex items-center gap-1 mt-1.5 text-xs text-amber-600"
                >
                    <AlertCircle className="w-3 h-3" />
                    <span>{t('pricing.ratesUsingFallback', 'Using fallback rates')}</span>
                    <button
                        type="button"
                        onClick={() => refresh()}
                        className="flex items-center gap-1 hover:underline"
                    >
                        <RefreshCw className="w-3 h-3" />
                        <span>{t('pricing.retry', 'Retry')}</span>
                    </button>
                </motion.div>
            )}

            {/* Dropdown */}
            <AnimatePresence>
                {isOpen && (
                    <motion.div
                        initial={{ opacity: 0, y: 8, scale: 0.96 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 8, scale: 0.96 }}
                        transition={{
                            duration: 0.3,
                            ease: [0.22, 1, 0.36, 1],
                        }}
                        className="absolute z-50 w-full mt-3 py-2 rounded-xl overflow-hidden"
                        style={currencyDropdownStyle}
                        role="listbox"
                    >
                        {/* Search input */}
                        {searchable && (
                            <div className="px-3 pb-2 border-b border-foreground/5">
                                <div className="relative">
                                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-foreground/40" />
                                    <input
                                        ref={inputRef}
                                        type="text"
                                        value={searchQuery}
                                        onChange={(e) => setSearchQuery(e.target.value)}
                                        onKeyDown={handleKeyDown}
                                        placeholder={t(
                                            'pricing.searchCurrency',
                                            'Search currency...'
                                        )}
                                        className="w-full pl-9 pr-3 py-2 text-sm rounded-lg
                                            bg-foreground/5 border-foreground/10
                                            focus:outline-none focus:ring-2 focus:ring-[var(--beige-richest-hex,#cea277)]/20
                                            placeholder:text-foreground/40"
                                    />
                                </div>
                            </div>
                        )}

                        {/* Currency options count */}
                        <div className="px-4 py-2 text-xs text-foreground/50 border-b border-foreground/5">
                            {availableCurrencies.length}{' '}
                            {t('pricing.currenciesAvailable', 'currencies available')}
                        </div>

                        {/* Currency options */}
                        <div className="max-h-64 overflow-y-auto py-1">
                            {filteredCurrencies.length === 0 ? (
                                <div className="px-4 py-6 text-center text-sm text-foreground/50">
                                    {t('pricing.noCurrencies', 'No currencies found')}
                                </div>
                            ) : (
                                filteredCurrencies.map((currency) => (
                                    <button
                                        key={currency.code}
                                        type="button"
                                        onClick={() => handleSelect(currency.code)}
                                        className={`
                                            mx-2 flex w-[calc(100%-1rem)] items-center justify-between gap-2 px-4 py-2.5 rounded-full
                                            text-sm transition-all duration-300 hover:-translate-y-px
                                            ${
                                                value === currency.code
                                                    ? 'text-beige-ebony font-medium'
                                                    : 'text-foreground/70 hover:text-beige-ebony'
                                            }
                                        `}
                                        style={createCurrencySubtleStyle(value === currency.code)}
                                        role="option"
                                        aria-selected={value === currency.code}
                                    >
                                        <span className="flex items-center gap-3">
                                            <span className="text-base">{currency.flag}</span>
                                            <span className="text-left">
                                                <span className="font-medium block">
                                                    {currency.code}
                                                </span>
                                                <span className="text-xs text-foreground/60">
                                                    {currency.label}
                                                </span>
                                            </span>
                                        </span>

                                        {value === currency.code && (
                                            <Check className="w-4 h-4 text-[var(--beige-richest-hex,#cea277)]" />
                                        )}
                                    </button>
                                ))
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
