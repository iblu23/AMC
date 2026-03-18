'use client';

import { useState, useCallback, useMemo, useRef, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Search, ChevronDown, Loader2, AlertCircle, Check } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { apiService } from '@/services/api';
import {
    normalizeDisplayCurrency,
    detectPreferredCurrencyFromBrowser,
    type DisplayCurrency,
} from '@/lib/currency';
import { logger } from '@/lib/client-logger';

const CURRENCY_STORAGE_KEY = 'amc-preferred-currency';

/**
 * Currency options with display information
 */
export interface CurrencyOption {
    code: DisplayCurrency;
    label: string;
    symbol: string;
    region: string;
    flag: string;
}

const CURRENCY_OPTIONS: CurrencyOption[] = [
    { code: 'PLN', label: 'Polish Złoty', symbol: 'zł', region: 'Poland', flag: '🇵🇱' },
    { code: 'EUR', label: 'Euro', symbol: '€', region: 'Eurozone', flag: '🇪🇺' },
    { code: 'USD', label: 'US Dollar', symbol: '$', region: 'United States', flag: '🇺🇸' },
];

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

    // Filter currencies based on search query
    const filteredCurrencies = useMemo(() => {
        if (!searchQuery.trim()) return CURRENCY_OPTIONS;

        const query = searchQuery.toLowerCase();
        return CURRENCY_OPTIONS.filter(
            (currency) =>
                currency.code.toLowerCase().includes(query) ||
                currency.label.toLowerCase().includes(query) ||
                currency.region.toLowerCase().includes(query) ||
                currency.symbol.toLowerCase().includes(query)
        );
    }, [searchQuery]);

    // Get current selected option
    const selectedOption = useMemo(
        () => CURRENCY_OPTIONS.find((opt) => opt.code === value) || CURRENCY_OPTIONS[0],
        [value]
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
                handleSelect(filteredCurrencies[0].code);
            } else if (e.key === 'ArrowDown' && !isOpen) {
                e.preventDefault();
                setIsOpen(true);
            }
        },
        [isOpen, filteredCurrencies]
    );

    // Handle currency selection
    const handleSelect = useCallback(
        async (currency: DisplayCurrency) => {
            if (currency === value) {
                setIsOpen(false);
                setSearchQuery('');
                return;
            }

            setIsUpdating(true);
            setError(null);

            try {
                // Persist to localStorage for immediate availability
                if (typeof window !== 'undefined') {
                    window.localStorage.setItem(CURRENCY_STORAGE_KEY, currency);
                }

                // Try to persist via API
                try {
                    await apiService.updateCurrencyPreference(currency);
                } catch (apiError) {
                    // Log but don't fail - localStorage provides fallback
                    logger.warn('Failed to persist currency preference', { error: apiError });
                }

                onChange(currency);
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

    return (
        <div ref={containerRef} className={`relative ${className}`}>
            {label && (
                <label className="block text-xs font-medium tracking-wider uppercase text-foreground/70 mb-1.5">
                    {label}
                </label>
            )}

            <button
                type="button"
                onClick={() => !disabled && !loading && !isUpdating && setIsOpen(!isOpen)}
                disabled={disabled || loading || isUpdating}
                className={`
                    w-full flex items-center justify-between gap-2 px-4 py-3 rounded-xl
                    text-sm text-foreground
                    bg-white/30 dark:bg-white/5 backdrop-blur-sm
                    border transition-all duration-200
                    focus:outline-none focus:ring-2 focus:ring-[var(--beige-richest-hex,#cea277)]/30
                    ${
                        disabled || loading || isUpdating
                            ? 'opacity-60 cursor-not-allowed border-foreground/10'
                            : 'hover:border-foreground/20 cursor-pointer border-foreground/10'
                    }
                    ${error ? 'border-red-300 dark:border-red-500/30' : ''}
                `}
                aria-haspopup="listbox"
                aria-expanded={isOpen}
                aria-label={`Select currency, currently ${selectedOption.code}`}
            >
                <span className="flex items-center gap-2">
                    <span className="text-base">{selectedOption.flag}</span>
                    <span className="font-medium">
                        {selectedOption.code}
                        <span className="text-foreground/60 ml-1">({selectedOption.symbol})</span>
                    </span>
                </span>

                {loading || isUpdating ? (
                    <Loader2 className="w-4 h-4 animate-spin text-foreground/60" />
                ) : (
                    <ChevronDown
                        className={`w-4 h-4 text-foreground/60 transition-transform duration-200 ${
                            isOpen ? 'rotate-180' : ''
                        }`}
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

            {/* Dropdown */}
            <AnimatePresence>
                {isOpen && (
                    <motion.div
                        initial={{ opacity: 0, y: -8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -8 }}
                        transition={{ duration: 0.15 }}
                        className="absolute z-50 w-full mt-2 py-1.5 rounded-xl
                            bg-white/95 dark:bg-[#1a1a1a]/95 backdrop-blur-xl
                            border border-foreground/10 shadow-xl
                            max-h-72 overflow-hidden"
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

                        {/* Currency options */}
                        <div className="max-h-48 overflow-y-auto py-1">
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
                                            w-full flex items-center justify-between gap-2 px-4 py-2.5
                                            text-sm transition-colors
                                            ${
                                                value === currency.code
                                                    ? 'bg-[var(--beige-richest-hex,#cea277)]/10 text-[var(--beige-richest-hex,#cea277)]'
                                                    : 'hover:bg-foreground/5'
                                            }
                                        `}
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
