'use client';

import { useCallback as _useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { motion, AnimatePresence } from 'framer-motion';
import Image from 'next/image';
import { useVirtualizer } from '@tanstack/react-virtual';
import { usePriceList } from '../hooks/useApi';
import { usePricingDoctors } from '../hooks/useDoctorPricing';
import { apiService, type PriceItem } from '@/services/api';
import { logger } from '@/lib/client-logger';
import SectionIntroBackground from './SectionIntroBackground';
import PriceDetailModal from './PriceDetailModal';
import {
    detectPreferredCurrencyFromBrowser,
    formatCurrencyValue,
    normalizeDisplayCurrency,
    type DisplayCurrency,
} from '@/lib/currency';
import { User, X as CloseIcon, ChevronDown } from 'lucide-react';

const PREFERRED_CURRENCY_KEY = 'amc-preferred-currency';

/** Item count per category above which the items grid is virtualized. */
const VIRTUALIZE_ITEMS_THRESHOLD = 20;

/** Max visible height (px) of the virtualized items container. */
const VIRTUALIZED_MAX_HEIGHT = 600;

/** Estimated single-item height (px) for initial virtualizer layout. */
const ITEM_ESTIMATE_HEIGHT = 72;

/* ---------- Virtualized category items sub-component ---------- */

interface VirtualizedCategoryItemsProps {
    items: PriceItem[];
    categoryIdx: number;
    formatDisplayedPrice: (item: {
        price: string;
        pricePln: number | null;
        currency: DisplayCurrency;
    }) => string;
    getSupplementalAvailablePrices: (item: PriceItem) => Array<{
        description: string | null;
        price: string;
        pricePln: number;
        currency: 'PLN' | 'EUR' | 'USD';
        staffNames: string[];
    }>;
    handleItemClick: (item: PriceItem) => void;
    t: (key: string, defaultOrOpts?: string | Record<string, unknown>) => string;
}

function VirtualizedCategoryItems({
    items,
    categoryIdx: _categoryIdx,
    formatDisplayedPrice,
    getSupplementalAvailablePrices,
    handleItemClick,
    t,
}: VirtualizedCategoryItemsProps) {
    const parentRef = useRef<HTMLDivElement>(null);

    const virtualizer = useVirtualizer({
        count: items.length,
        getScrollElement: () => parentRef.current,
        estimateSize: () => ITEM_ESTIMATE_HEIGHT,
        overscan: 5,
        getItemKey: (index) => items[index].id ?? index,
    });

    return (
        <div
            ref={parentRef}
            className="overflow-y-auto scrollbar-thin scrollbar-thumb-primary/20 scrollbar-track-transparent"
            style={{ maxHeight: VIRTUALIZED_MAX_HEIGHT }}
        >
            <div
                style={{
                    height: `${virtualizer.getTotalSize()}px`,
                    width: '100%',
                    position: 'relative',
                }}
            >
                {virtualizer.getVirtualItems().map((virtualRow) => {
                    const item = items[virtualRow.index];
                    const supplementalPrices = getSupplementalAvailablePrices(item);

                    return (
                        <div
                            key={virtualRow.key}
                            ref={virtualizer.measureElement}
                            data-index={virtualRow.index}
                            style={{
                                position: 'absolute',
                                top: 0,
                                left: 0,
                                width: '100%',
                                transform: `translateY(${virtualRow.start}px)`,
                            }}
                            className="group/item relative"
                        >
                            <button
                                type="button"
                                onClick={() => handleItemClick(item)}
                                className="relative w-full flex items-center justify-between py-4 px-6 rounded-xl transition-all duration-300 hover:bg-white/8 hover:backdrop-blur-xl cursor-pointer text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:ring-offset-2 focus-visible:ring-offset-transparent"
                                aria-label={`${item.name} — ${formatDisplayedPrice(item)}`}
                            >
                                <div className="absolute inset-0 rounded-xl bg-gradient-to-r from-transparent via-white/3 to-transparent opacity-0 group-hover/item:opacity-100 transition-opacity duration-300" />

                                <span className="text-base lg:text-lg font-light text-foreground/75 group-hover/item:text-foreground/90 transition-colors duration-300 flex-shrink-0 pr-6 relative z-10">
                                    {item.name}
                                </span>

                                <div className="flex-1 mx-6 h-px relative overflow-hidden">
                                    <div className="absolute inset-0 bg-gradient-to-r from-primary/15 via-primary/8 to-primary/15" />
                                </div>

                                <div className="relative z-10 flex shrink-0 flex-col items-end gap-2">
                                    <span className="text-lg lg:text-xl font-medium text-primary group-hover/item:text-primary/80 transition-colors duration-300 tracking-wide">
                                        {formatDisplayedPrice(item)}
                                    </span>
                                    <span
                                        className={`rounded-full px-3 py-1 text-[10px] font-medium uppercase tracking-[0.18em] ${item.priceSource === 'doctor' ? 'bg-primary/10 text-primary' : 'bg-white/45 text-foreground/65'}`}
                                    >
                                        {item.priceSource === 'doctor'
                                            ? t('pricing.priceSourceDoctor')
                                            : t('pricing.priceSourceDefault')}
                                    </span>
                                </div>
                            </button>

                            {item.pricingSummary &&
                                (item.pricingSummary.hasAdditionalOptions ||
                                    item.pricingSummary.hasRecurringCharges ||
                                    item.pricingSummary.pricingNote) && (
                                    <div className="px-6 pb-2 pt-1">
                                        <div className="flex flex-wrap items-center gap-2">
                                            {item.pricingSummary.hasAdditionalOptions && (
                                                <span className="rounded-full bg-white/45 px-3 py-1 text-[11px] font-medium tracking-[0.08em] text-foreground/75 backdrop-blur-md">
                                                    {t('pricing.badges.additionalOptions')}
                                                </span>
                                            )}
                                            {item.pricingSummary.hasRecurringCharges && (
                                                <span className="rounded-full bg-white/45 px-3 py-1 text-[11px] font-medium tracking-[0.08em] text-foreground/75 backdrop-blur-md">
                                                    {t('pricing.badges.recurringCharges')}
                                                </span>
                                            )}
                                            {item.pricingSummary.startingAt && (
                                                <span className="rounded-full bg-primary/10 px-3 py-1 text-[11px] font-medium tracking-[0.08em] text-primary">
                                                    {t('pricing.badges.startingAt', {
                                                        price: item.pricingSummary.startingAt,
                                                    })}
                                                </span>
                                            )}
                                        </div>
                                        {item.pricingSummary.pricingNote && (
                                            <p className="mt-2 text-xs leading-relaxed text-foreground/60">
                                                {item.pricingSummary.pricingNote}
                                            </p>
                                        )}
                                    </div>
                                )}

                            {supplementalPrices.length > 0 && (
                                <div className="px-6 pb-3 pt-1">
                                    <div className="flex flex-wrap items-center gap-2">
                                        {supplementalPrices.map((availablePrice) => {
                                            const description =
                                                availablePrice.description &&
                                                availablePrice.description.trim().length > 0
                                                    ? availablePrice.description
                                                    : t(
                                                          'pricing.badges.availablePrice',
                                                          'Available price'
                                                      );
                                            const doctorsLabel =
                                                availablePrice.staffNames.length > 0
                                                    ? ` • ${availablePrice.staffNames.join(', ')}`
                                                    : '';

                                            return (
                                                <span
                                                    key={`${item.id}-${description}-${availablePrice.pricePln}`}
                                                    className="rounded-full bg-white/45 px-3 py-1 text-[11px] font-medium tracking-[0.08em] text-foreground/75 backdrop-blur-md"
                                                >
                                                    {`${description}: ${availablePrice.price}${doctorsLabel}`}
                                                </span>
                                            );
                                        })}
                                    </div>
                                </div>
                            )}
                        </div>
                    );
                })}
            </div>
        </div>
    );
}

const Pricing = () => {
    const { t, i18n } = useTranslation();
    const [selectedCurrency, setSelectedCurrency] = useState<DisplayCurrency>('PLN');
    const [selectedDoctorId, setSelectedDoctorId] = useState<number | undefined>(undefined);
    const [isDoctorDropdownOpen, setIsDoctorDropdownOpen] = useState(false);
    const doctorDropdownRef = useRef<HTMLDivElement>(null);
    const activeLang = (i18n.resolvedLanguage || i18n.language || 'pl').split('-')[0];
    const {
        data: prices,
        meta: priceListMeta,
        loading,
        error,
    } = usePriceList(selectedCurrency, selectedDoctorId);
    const { doctors: pricingDoctors, loading: doctorsLoading } = usePricingDoctors();

    const selectedDoctor = useMemo(
        () => pricingDoctors.find((d) => d.id === selectedDoctorId) ?? null,
        [pricingDoctors, selectedDoctorId]
    );

    // Close dropdown when clicking outside
    useEffect(() => {
        const handleClickOutside = (e: MouseEvent) => {
            if (
                doctorDropdownRef.current &&
                !doctorDropdownRef.current.contains(e.target as Node)
            ) {
                setIsDoctorDropdownOpen(false);
            }
        };
        if (isDoctorDropdownOpen) {
            document.addEventListener('mousedown', handleClickOutside);
        }
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, [isDoctorDropdownOpen]);

    const handleDoctorSelect = (doctorId: number | undefined) => {
        setSelectedDoctorId(doctorId);
        setIsDoctorDropdownOpen(false);
    };

    useEffect(() => {
        const loadPreference = async () => {
            const storedCurrency =
                typeof window !== 'undefined'
                    ? normalizeDisplayCurrency(window.localStorage.getItem(PREFERRED_CURRENCY_KEY))
                    : null;

            try {
                const response = await apiService.getCurrencyPreference();
                const apiCurrency = normalizeDisplayCurrency(response.data?.currency);
                const resolvedCurrency =
                    apiCurrency ?? storedCurrency ?? detectPreferredCurrencyFromBrowser();
                setSelectedCurrency(resolvedCurrency);
            } catch (loadPreferenceError) {
                logger.warn(
                    'Failed to load preferred currency, falling back to browser/local value',
                    {
                        error: loadPreferenceError,
                    }
                );
                setSelectedCurrency(storedCurrency ?? detectPreferredCurrencyFromBrowser());
            }
        };

        void loadPreference();
    }, []);

    const effectiveCurrency = useMemo<DisplayCurrency>(() => {
        if (!prices || prices.length === 0) {
            return selectedCurrency;
        }

        const firstCurrency = prices[0]?.items?.[0]?.currency;
        return normalizeDisplayCurrency(firstCurrency) ?? selectedCurrency;
    }, [prices, selectedCurrency]);

    const usingFallbackCurrency =
        priceListMeta?.fallbackApplied ?? selectedCurrency !== effectiveCurrency;

    const displayedPrices = prices;

    const visibleProcedureCount = useMemo(
        () => displayedPrices?.reduce((total, category) => total + category.items.length, 0) ?? 0,
        [displayedPrices]
    );

    const visibleCategoryCount = displayedPrices?.length ?? 0;

    const [selectedProcedureId, setSelectedProcedureId] = useState<number | null>(null);
    const [selectedProcedureName, setSelectedProcedureName] = useState('');
    const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);

    const handleItemClick = (item: PriceItem) => {
        setSelectedProcedureId(item.id);
        setSelectedProcedureName(item.name);
        setIsDetailModalOpen(true);
    };

    const handleCloseDetailModal = () => {
        setIsDetailModalOpen(false);
        setSelectedProcedureId(null);
    };

    const isLoadingPrices = loading;

    const handleCurrencyChange = async (currency: DisplayCurrency) => {
        setSelectedCurrency(currency);
        if (typeof window !== 'undefined') {
            window.localStorage.setItem(PREFERRED_CURRENCY_KEY, currency);
        }

        try {
            await apiService.updateCurrencyPreference(currency);
        } catch (updatePreferenceError) {
            logger.warn('Failed to persist currency preference', {
                error: updatePreferenceError,
                selectedCurrency: currency,
            });
        }
    };

    useEffect(() => {
        if (!error) {
            return;
        }

        logger.error('Price list request failed', {
            error: new Error(error),
            selectedCurrency,
            activeLang,
        });
    }, [error, selectedCurrency, activeLang]);

    const formatDisplayedPrice = (item: {
        price: string;
        pricePln: number | null;
        currency: DisplayCurrency;
    }): string => {
        if (item.price && item.price.trim().length > 0) {
            return item.price;
        }

        if (item.pricePln != null) {
            return formatCurrencyValue(item.pricePln, 'PLN');
        }

        return formatCurrencyValue(0, item.currency);
    };

    const getSupplementalAvailablePrices = (item: PriceItem) => {
        if (!item.availablePrices || item.availablePrices.length === 0) {
            return [];
        }

        const unique = new Map<
            string,
            {
                description: string | null;
                price: string;
                pricePln: number;
                currency: 'PLN' | 'EUR' | 'USD';
                staffNames: string[];
            }
        >();

        item.availablePrices.forEach((availablePrice) => {
            const normalizedDescription = (availablePrice.description ?? '').trim();
            const normalizedStaffNames = [...availablePrice.staffNames]
                .map((staffName) => staffName.trim())
                .filter(Boolean)
                .sort();

            const isMatchingPrimaryValue =
                item.pricePln != null &&
                availablePrice.pricePln === item.pricePln &&
                availablePrice.currency === item.currency;

            const isMatchingPrimaryContext = item.staffName
                ? normalizedStaffNames.includes(item.staffName)
                : normalizedStaffNames.length === 0;

            if (isMatchingPrimaryValue && isMatchingPrimaryContext) {
                return;
            }

            const dedupeKey = [
                normalizedDescription,
                availablePrice.price,
                availablePrice.pricePln,
                availablePrice.currency,
                normalizedStaffNames.join('|'),
            ].join('::');

            if (!unique.has(dedupeKey)) {
                unique.set(dedupeKey, {
                    ...availablePrice,
                    description: normalizedDescription || null,
                    staffNames: normalizedStaffNames,
                });
            }
        });

        return Array.from(unique.values());
    };

    return (
        <section id="cennik" className="py-6 bg-transparent relative">
            <div className="max-w-[1600px] mx-auto px-4 sm:px-12 lg:px-20 xl:px-32">
                {/* Intro & Mission Section */}
                <section
                    data-bp="pricing-intro"
                    className="relative pt-12 pb-16 overflow-visible bg-transparent"
                >
                    <SectionIntroBackground pageKey="price-list" />
                    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 text-center relative z-10">
                        {/* Outer ambient glow */}
                        <div className="relative max-w-4xl mx-auto">
                            {/* Layer 0: Deep ambient glow */}
                            <div
                                className="absolute -inset-8 rounded-[3rem] blur-3xl"
                                style={{
                                    background:
                                        'radial-gradient(ellipse at center, rgba(139, 92, 246, 0.15) 0%, rgba(139, 92, 246, 0.05) 40%, transparent 70%)',
                                }}
                            />

                            {/* Layer 1: Secondary warmth glow */}
                            <div
                                className="absolute -inset-4 rounded-[2.5rem] blur-2xl"
                                style={{
                                    background:
                                        'radial-gradient(ellipse at 30% 20%, rgba(206, 162, 119, 0.12) 0%, transparent 50%)',
                                }}
                            />

                            {/* Main Glass Panel Container */}
                            <motion.div
                                className="relative group"
                                initial={{ opacity: 0, y: 40 }}
                                whileInView={{ opacity: 1, y: 0 }}
                                viewport={{ once: true }}
                                transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
                            >
                                {/* Glass panel frame with gradient border */}
                                <div className="relative rounded-[2rem] overflow-hidden">
                                    {/* Gradient border effect */}
                                    <div className="absolute inset-0 rounded-[2rem] p-px">
                                        <div
                                            className="w-full h-full rounded-[2rem]"
                                            style={{
                                                background:
                                                    'linear-gradient(135deg, rgba(255,255,255,0.4) 0%, rgba(255,255,255,0.1) 50%, rgba(206, 162, 119, 0.3) 100%)',
                                            }}
                                        />
                                    </div>

                                    {/* Glass background layers */}
                                    <div
                                        className="relative rounded-[2rem] bg-gradient-to-br from-white/40 via-white/25 to-white/35 dark:from-white/10 dark:via-white/5 dark:to-white/15 backdrop-blur-xl"
                                        style={{
                                            boxShadow:
                                                '0 8px 32px rgba(0,0,0,0.08), inset 0 1px 0 rgba(255,255,255,0.3)',
                                        }}
                                    >
                                        {/* Subtle inner glow */}
                                        <div
                                            className="absolute inset-0 rounded-[2rem] pointer-events-none"
                                            style={{
                                                background:
                                                    'radial-gradient(ellipse at 50% 0%, rgba(255,255,255,0.2) 0%, transparent 60%)',
                                            }}
                                        />

                                        {/* Content */}
                                        <div className="relative z-10 px-6 py-10 md:px-12 md:py-14">
                                            {/* Top decorative element - logo */}
                                            <motion.div
                                                className="flex justify-center mb-8"
                                                initial={{ opacity: 0, scale: 0.8 }}
                                                whileInView={{ opacity: 1, scale: 1 }}
                                                viewport={{ once: true }}
                                                transition={{ duration: 0.6, delay: 0.2 }}
                                            >
                                                <div className="relative w-12 h-12 md:w-14 md:h-14">
                                                    <Image
                                                        src="/Kwiatek.png"
                                                        alt="Art Medical Center"
                                                        fill
                                                        className="object-contain p-1"
                                                        sizes="(max-width: 768px) 48px, 56px"
                                                    />
                                                    {/* Subtle glow behind logo */}
                                                    <div
                                                        className="absolute inset-0 -z-10 w-full h-full rounded-full blur-2xl"
                                                        style={{
                                                            background:
                                                                'radial-gradient(circle, rgba(139, 92, 246, 0.15) 0%, transparent 70%)',
                                                        }}
                                                    />
                                                </div>
                                            </motion.div>

                                            {/* Main title - elegant typography */}
                                            <motion.h1
                                                className="font-script text-3xl sm:text-4xl md:text-5xl font-semibold tracking-tight leading-[1.25] text-center mb-8"
                                                initial={{ opacity: 0, y: 25 }}
                                                whileInView={{ opacity: 1, y: 0 }}
                                                viewport={{ once: true }}
                                                transition={{ duration: 0.7, delay: 0.4 }}
                                            >
                                                <span className="text-foreground">
                                                    {t('pricing.title')}{' '}
                                                    {t('pricing.titleHighlight')}
                                                </span>
                                            </motion.h1>

                                            {/* Decorative line with gradient */}
                                            <motion.div
                                                className="flex justify-center mb-8"
                                                initial={{ opacity: 0, scaleX: 0 }}
                                                whileInView={{ opacity: 1, scaleX: 1 }}
                                                viewport={{ once: true }}
                                                transition={{ duration: 0.8, delay: 0.5 }}
                                            >
                                                <div className="h-px w-24 relative overflow-hidden">
                                                    <div
                                                        className="absolute inset-0"
                                                        style={{
                                                            background:
                                                                'linear-gradient(90deg, transparent 0%, rgba(139, 92, 246, 0.5) 30%, rgba(206, 162, 119, 0.5) 70%, transparent 100%)',
                                                        }}
                                                    />
                                                </div>
                                            </motion.div>

                                            {/* Subtitle - elegant typography */}
                                            <motion.p
                                                className="text-sm sm:text-base md:text-lg max-w-2xl mx-auto leading-relaxed text-center"
                                                initial={{ opacity: 0, y: 20 }}
                                                whileInView={{ opacity: 1, y: 0 }}
                                                viewport={{ once: true }}
                                                transition={{ duration: 0.7, delay: 0.6 }}
                                            >
                                                <span className="text-foreground/85">
                                                    {t('pricing.subtitle')}
                                                </span>
                                            </motion.p>

                                            {/* Bottom decorative element */}
                                            <motion.div
                                                className="flex justify-center mt-10"
                                                initial={{ opacity: 0 }}
                                                whileInView={{ opacity: 1 }}
                                                viewport={{ once: true }}
                                                transition={{ duration: 0.6, delay: 0.7 }}
                                            >
                                                <div className="flex items-center gap-3">
                                                    <div className="h-px w-8 bg-gradient-to-r from-transparent to-primary/30" />
                                                    <div className="w-1.5 h-1.5 rounded-full bg-primary/40" />
                                                    <div className="h-px w-8 bg-gradient-to-l from-transparent to-primary/30" />
                                                </div>
                                            </motion.div>
                                        </div>
                                    </div>
                                </div>
                            </motion.div>
                        </div>
                    </div>
                </section>

                <div data-bp="pricing-list" className="space-y-8 mt-20">
                    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
                        <div className="rounded-[1.5rem] border border-white/20 bg-white/15 p-5 backdrop-blur-2xl shadow-[0_16px_40px_-28px_rgba(45,32,44,0.5)]">
                            <div className="flex flex-wrap items-center gap-3">
                                <span className="rounded-full border border-primary/20 bg-primary/10 px-3 py-1 text-[11px] font-medium uppercase tracking-[0.18em] text-primary">
                                    {t('pricing.menuBadge')}
                                </span>
                                <span className="rounded-full border border-white/25 bg-white/20 px-3 py-1 text-[11px] font-medium uppercase tracking-[0.18em] text-foreground/70">
                                    {t('pricing.visibleItems', { count: visibleProcedureCount })}
                                </span>
                                <span className="rounded-full border border-white/25 bg-white/20 px-3 py-1 text-[11px] font-medium uppercase tracking-[0.18em] text-foreground/70">
                                    {t('pricing.visibleCategories', {
                                        count: visibleCategoryCount,
                                    })}
                                </span>
                            </div>
                            <p className="mt-4 text-sm leading-7 text-foreground/70">
                                {selectedDoctor
                                    ? `${t('pricing.doctorSummary', 'Showing pricing for procedures performed by')} ${selectedDoctor.name}.`
                                    : t(
                                          'pricing.lowestSummary',
                                          'Showing the lowest available price for each procedure.'
                                      )}
                            </p>
                        </div>

                        <div className="grid gap-3 sm:grid-cols-1 lg:grid-cols-1 xl:grid-cols-1">
                            {/* Doctor Filter */}
                            {pricingDoctors.length > 0 && (
                                <div ref={doctorDropdownRef} className="relative">
                                    <label className="mb-2 block text-sm text-foreground/70">
                                        {t('pricing.doctorLabel', 'Filter by physician')}
                                    </label>
                                    <button
                                        type="button"
                                        onClick={() => setIsDoctorDropdownOpen((prev) => !prev)}
                                        className="w-full flex items-center gap-3 rounded-xl border border-white/30 bg-white/25 px-4 py-3 text-sm text-foreground backdrop-blur-xl focus:outline-none focus:ring-2 focus:ring-primary/40 text-left transition-all duration-200 hover:bg-white/35"
                                        disabled={doctorsLoading}
                                    >
                                        {selectedDoctor ? (
                                            <>
                                                <div className="w-7 h-7 rounded-full overflow-hidden shrink-0 ring-1 ring-primary/20">
                                                    {selectedDoctor.image_url ? (
                                                        <Image
                                                            src={selectedDoctor.image_url}
                                                            alt={selectedDoctor.name}
                                                            width={28}
                                                            height={28}
                                                            className="object-cover w-full h-full"
                                                        />
                                                    ) : (
                                                        <div className="w-full h-full flex items-center justify-center bg-violet-500/15">
                                                            <User className="w-3.5 h-3.5 text-violet-600/60" />
                                                        </div>
                                                    )}
                                                </div>
                                                <span className="flex-1 truncate font-medium">
                                                    {selectedDoctor.name}
                                                </span>
                                                <button
                                                    type="button"
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        handleDoctorSelect(undefined);
                                                    }}
                                                    className="p-1 rounded-full hover:bg-white/30 transition-colors"
                                                    aria-label={t(
                                                        'pricing.clearDoctor',
                                                        'Clear filter'
                                                    )}
                                                >
                                                    <CloseIcon className="w-3.5 h-3.5 text-foreground/50" />
                                                </button>
                                            </>
                                        ) : (
                                            <>
                                                <User className="w-4 h-4 text-foreground/40 shrink-0" />
                                                <span className="flex-1 text-foreground/50">
                                                    {t('pricing.allDoctors', 'All physicians')}
                                                </span>
                                                <ChevronDown
                                                    className={`w-4 h-4 text-foreground/40 transition-transform duration-200 ${isDoctorDropdownOpen ? 'rotate-180' : ''}`}
                                                />
                                            </>
                                        )}
                                    </button>

                                    {/* Doctor Dropdown */}
                                    <AnimatePresence>
                                        {isDoctorDropdownOpen && (
                                            <motion.div
                                                initial={{ opacity: 0, y: -8, scale: 0.97 }}
                                                animate={{ opacity: 1, y: 0, scale: 1 }}
                                                exit={{ opacity: 0, y: -8, scale: 0.97 }}
                                                transition={{
                                                    duration: 0.2,
                                                    ease: [0.22, 1, 0.36, 1],
                                                }}
                                                className="absolute z-50 mt-2 w-full rounded-2xl overflow-hidden shadow-2xl"
                                            >
                                                {/* Frosted glass dropdown */}
                                                <div className="relative">
                                                    <div
                                                        className="absolute inset-0 backdrop-blur-2xl"
                                                        style={{
                                                            background:
                                                                'linear-gradient(135deg, rgba(255,255,255,0.85) 0%, rgba(255,255,255,0.7) 50%, rgba(var(--beige-richest-rgb, 206,162,119), 0.1) 100%)',
                                                        }}
                                                    />
                                                    <div className="absolute inset-0 border border-white/40 rounded-2xl pointer-events-none" />

                                                    <div className="relative z-10 py-2 max-h-64 overflow-y-auto scrollbar-thin scrollbar-thumb-primary/20 scrollbar-track-transparent">
                                                        {/* "All physicians" option */}
                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                handleDoctorSelect(undefined)
                                                            }
                                                            className={`w-full flex items-center gap-3 px-4 py-3 text-left transition-all duration-200 ${
                                                                !selectedDoctorId
                                                                    ? 'bg-primary/8 text-foreground/90'
                                                                    : 'text-foreground/70 hover:bg-white/40'
                                                            }`}
                                                        >
                                                            <div className="w-8 h-8 rounded-full flex items-center justify-center bg-gradient-to-br from-primary/20 to-primary/10 shrink-0">
                                                                <User className="w-4 h-4 text-primary/60" />
                                                            </div>
                                                            <div className="flex-1 min-w-0">
                                                                <span className="text-sm font-medium">
                                                                    {t(
                                                                        'pricing.allDoctors',
                                                                        'All physicians'
                                                                    )}
                                                                </span>
                                                                <p className="text-[11px] text-foreground/45 mt-0.5">
                                                                    {t(
                                                                        'pricing.lowestPriceAcross',
                                                                        'Lowest price across all'
                                                                    )}
                                                                </p>
                                                            </div>
                                                        </button>

                                                        {/* Separator */}
                                                        <div className="mx-4 h-px bg-gradient-to-r from-transparent via-primary/10 to-transparent" />

                                                        {/* Doctor options */}
                                                        {pricingDoctors.map((doctor) => (
                                                            <button
                                                                key={doctor.id}
                                                                type="button"
                                                                onClick={() =>
                                                                    handleDoctorSelect(doctor.id)
                                                                }
                                                                className={`w-full flex items-center gap-3 px-4 py-3 text-left transition-all duration-200 ${
                                                                    selectedDoctorId === doctor.id
                                                                        ? 'bg-primary/8 text-foreground/90'
                                                                        : 'text-foreground/70 hover:bg-white/40'
                                                                }`}
                                                            >
                                                                <div className="w-8 h-8 rounded-full overflow-hidden shrink-0 ring-1 ring-white/30">
                                                                    {doctor.image_url ? (
                                                                        <Image
                                                                            src={doctor.image_url}
                                                                            alt={doctor.name}
                                                                            width={32}
                                                                            height={32}
                                                                            className="object-cover w-full h-full"
                                                                        />
                                                                    ) : (
                                                                        <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-violet-500/20 to-violet-500/10">
                                                                            <User className="w-4 h-4 text-violet-600/60" />
                                                                        </div>
                                                                    )}
                                                                </div>
                                                                <div className="flex-1 min-w-0">
                                                                    <span className="text-sm font-medium truncate block">
                                                                        {doctor.name}
                                                                    </span>
                                                                    {doctor.title && (
                                                                        <p className="text-[11px] text-foreground/45 mt-0.5 truncate">
                                                                            {doctor.title}
                                                                        </p>
                                                                    )}
                                                                </div>
                                                                {doctor.procedure_count != null &&
                                                                    doctor.procedure_count > 0 && (
                                                                        <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-medium text-primary shrink-0">
                                                                            {doctor.procedure_count}
                                                                        </span>
                                                                    )}
                                                            </button>
                                                        ))}
                                                    </div>
                                                </div>
                                            </motion.div>
                                        )}
                                    </AnimatePresence>
                                </div>
                            )}

                            {/* Active doctor filter indicator */}
                            {selectedDoctor && (
                                <motion.div
                                    initial={{ opacity: 0, y: -4 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={{ opacity: 0, y: -4 }}
                                    className="rounded-xl border border-violet-500/20 bg-violet-500/5 backdrop-blur-xl px-4 py-2.5"
                                >
                                    <div className="flex items-center gap-2 text-sm">
                                        <User className="w-3.5 h-3.5 text-violet-600/70" />
                                        <span className="text-foreground/60">
                                            {t('pricing.filteringByDoctor', 'Showing prices for')}
                                        </span>
                                        <span className="font-medium text-violet-700">
                                            {selectedDoctor.name}
                                        </span>
                                    </div>
                                </motion.div>
                            )}

                            {/* Currency selector */}
                            <div>
                                <label
                                    htmlFor="currency-select"
                                    className="mb-2 block text-sm text-foreground/70"
                                >
                                    {t('pricing.currencyLabel')}
                                </label>
                                <select
                                    id="currency-select"
                                    value={selectedCurrency}
                                    onChange={(event) =>
                                        handleCurrencyChange(event.target.value as DisplayCurrency)
                                    }
                                    className="w-full rounded-xl border border-white/30 bg-white/25 px-4 py-3 text-sm text-foreground backdrop-blur-xl focus:outline-none focus:ring-2 focus:ring-primary/40"
                                >
                                    <option value="PLN">{t('pricing.currencyOptions.PLN')}</option>
                                    <option value="EUR">{t('pricing.currencyOptions.EUR')}</option>
                                    <option value="USD">{t('pricing.currencyOptions.USD')}</option>
                                </select>
                            </div>
                        </div>
                    </div>

                    {usingFallbackCurrency && (
                        <div className="text-right text-xs text-foreground/60">
                            {t('pricing.currencyFallbackNotice')}
                        </div>
                    )}

                    {priceListMeta && (
                        <div className="text-right text-xs text-foreground/60 space-y-1">
                            <div>
                                {t('pricing.rateMeta', {
                                    source:
                                        priceListMeta.rateSource ??
                                        t('pricing.rateSourceUnavailable'),
                                    margin: (priceListMeta.marginBps / 100).toFixed(2),
                                    currency: priceListMeta.effectiveCurrency,
                                })}
                            </div>
                            {priceListMeta.ratesStale && <div>{t('pricing.staleRateWarning')}</div>}
                        </div>
                    )}

                    {isLoadingPrices && (
                        <div className="text-center py-16">
                            <motion.div
                                className="inline-flex items-center justify-center"
                                initial={{ opacity: 0, scale: 0.8 }}
                                animate={{ opacity: 1, scale: 1 }}
                                transition={{ duration: 0.5 }}
                            >
                                <div className="relative">
                                    <div className="w-12 h-12 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
                                    <div className="absolute inset-0 w-12 h-12 border-2 border-transparent border-t-primary/20 rounded-full animate-spinner-reverse" />
                                </div>
                            </motion.div>
                        </div>
                    )}
                    {error && (
                        <div className="text-center py-16">
                            <div className="inline-block px-6 py-4 bg-red-50/80 backdrop-blur-xl border border-red-200/50 rounded-2xl text-red-600">
                                {error}
                            </div>
                        </div>
                    )}
                    {!isLoadingPrices && !error && visibleProcedureCount === 0 && (
                        <div className="rounded-[1.75rem] border border-white/20 bg-white/15 px-8 py-12 text-center backdrop-blur-2xl shadow-[0_20px_48px_-30px_rgba(45,32,44,0.45)]">
                            <p className="text-lg font-light text-foreground/85">
                                {t('pricing.emptyState')}
                            </p>
                        </div>
                    )}
                    {displayedPrices &&
                        displayedPrices.map((cat, idx) => (
                            <motion.div
                                key={idx}
                                initial={{ opacity: 0, y: 40 }}
                                whileInView={{ opacity: 1, y: 0 }}
                                viewport={{ once: true }}
                                transition={{
                                    duration: 0.7,
                                    delay: idx * 0.1,
                                    ease: [0.22, 1, 0.36, 1],
                                }}
                                className="relative group"
                            >
                                {/* Category Card with Premium Glassmorphism */}
                                <div className="relative">
                                    {/* Ambient glow layers */}
                                    <div
                                        className="absolute -inset-4 rounded-[2.5rem] blur-2xl opacity-0 group-hover:opacity-100 transition-all duration-700"
                                        style={{
                                            background:
                                                'radial-gradient(ellipse at center, rgba(139, 92, 246, 0.08) 0%, rgba(206, 162, 119, 0.05) 50%, transparent 70%)',
                                        }}
                                    />
                                    <div
                                        className="absolute -inset-2 rounded-[2rem] blur-xl opacity-60 group-hover:opacity-80 transition-all duration-500"
                                        style={{
                                            background:
                                                'linear-gradient(135deg, rgba(255,255,255,0.1) 0%, rgba(206, 162, 119, 0.08) 40%, rgba(139, 92, 246, 0.06) 100%)',
                                        }}
                                    />

                                    {/* Main glassmorphism container */}
                                    <div className="relative overflow-hidden rounded-[1.75rem] bg-gradient-to-br from-white/20 via-white/10 to-white/25 dark:from-white/8 dark:via-white/4 dark:to-white/12 backdrop-blur-2xl border border-white/20 dark:border-white/10 shadow-2xl">
                                        {/* Inner highlights */}
                                        <div
                                            className="absolute inset-0 rounded-[1.75rem] pointer-events-none"
                                            style={{
                                                background: `
                                                    radial-gradient(ellipse at 20% 0%, rgba(255,255,255,0.15) 0%, transparent 50%),
                                                    radial-gradient(ellipse at 80% 100%, rgba(206, 162, 119, 0.06) 0%, transparent 40%)
                                                `,
                                            }}
                                        />

                                        <div className="relative z-10 p-8 lg:p-10">
                                            {/* Category Header with Refined Typography */}
                                            <motion.div
                                                className="flex items-center justify-between mb-8 pb-6"
                                                initial={{ opacity: 0, x: -20 }}
                                                whileInView={{ opacity: 1, x: 0 }}
                                                viewport={{ once: true }}
                                                transition={{
                                                    duration: 0.6,
                                                    delay: idx * 0.1 + 0.2,
                                                }}
                                            >
                                                <h3 className="text-2xl lg:text-3xl font-light tracking-wide text-foreground/90 mr-4">
                                                    {cat.category}
                                                </h3>

                                                {/* Elegant separator line */}
                                                <div className="flex-1 h-px relative overflow-hidden ml-6">
                                                    <div
                                                        className="absolute inset-0"
                                                        style={{
                                                            background:
                                                                'linear-gradient(90deg, transparent 0%, rgba(139, 92, 246, 0.3) 20%, rgba(206, 162, 119, 0.4) 50%, rgba(139, 92, 246, 0.3) 80%, transparent 100%)',
                                                        }}
                                                    />
                                                </div>

                                                {/* Decorative accent */}
                                                <div className="w-2 h-2 rounded-full bg-primary/40 ml-6 group-hover:bg-primary/60 transition-colors duration-300" />
                                            </motion.div>

                                            {/* Premium Items Grid */}
                                            {cat.items.length > VIRTUALIZE_ITEMS_THRESHOLD ? (
                                                <VirtualizedCategoryItems
                                                    items={cat.items}
                                                    categoryIdx={idx}
                                                    formatDisplayedPrice={formatDisplayedPrice}
                                                    getSupplementalAvailablePrices={
                                                        getSupplementalAvailablePrices
                                                    }
                                                    handleItemClick={handleItemClick}
                                                    t={t}
                                                />
                                            ) : (
                                                <div className="grid gap-4 lg:gap-5">
                                                    {cat.items.map((item, i) => {
                                                        const supplementalPrices =
                                                            getSupplementalAvailablePrices(item);

                                                        return (
                                                            <motion.div
                                                                key={item.id ?? i}
                                                                initial={{ opacity: 0, x: 20 }}
                                                                whileInView={{ opacity: 1, x: 0 }}
                                                                viewport={{ once: true }}
                                                                transition={{
                                                                    duration: 0.5,
                                                                    delay:
                                                                        idx * 0.1 + i * 0.05 + 0.3,
                                                                }}
                                                                className="group/item relative"
                                                            >
                                                                {/* Item Row — clickable for detail modal */}
                                                                <button
                                                                    type="button"
                                                                    onClick={() =>
                                                                        handleItemClick(item)
                                                                    }
                                                                    className="relative w-full flex items-center justify-between py-4 px-6 rounded-xl transition-all duration-300 hover:bg-white/8 hover:backdrop-blur-xl cursor-pointer text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:ring-offset-2 focus-visible:ring-offset-transparent"
                                                                    aria-label={`${item.name} — ${formatDisplayedPrice(item)}`}
                                                                >
                                                                    {/* Background hover effect */}
                                                                    <div className="absolute inset-0 rounded-xl bg-gradient-to-r from-transparent via-white/3 to-transparent opacity-0 group-hover/item:opacity-100 transition-opacity duration-300" />

                                                                    {/* Service name */}
                                                                    <span className="text-base lg:text-lg font-light text-foreground/75 group-hover/item:text-foreground/90 transition-colors duration-300 flex-shrink-0 pr-6 relative z-10">
                                                                        {item.name}
                                                                    </span>

                                                                    {/* Connecting line - sophisticated design */}
                                                                    <div className="flex-1 mx-6 h-px relative overflow-hidden">
                                                                        <div className="absolute inset-0 bg-gradient-to-r from-primary/15 via-primary/8 to-primary/15" />
                                                                        <motion.div
                                                                            className="absolute inset-0 bg-gradient-to-r from-primary/30 via-primary/20 to-primary/30 origin-left"
                                                                            initial={{ scaleX: 0 }}
                                                                            whileInView={{
                                                                                scaleX: 1,
                                                                            }}
                                                                            viewport={{
                                                                                once: true,
                                                                            }}
                                                                            transition={{
                                                                                duration: 0.8,
                                                                                delay:
                                                                                    idx * 0.1 +
                                                                                    i * 0.05 +
                                                                                    0.5,
                                                                                ease: [
                                                                                    0.22, 1, 0.36,
                                                                                    1,
                                                                                ],
                                                                            }}
                                                                        />
                                                                    </div>

                                                                    {/* Price with enhanced typography */}
                                                                    <div className="relative z-10 flex shrink-0 flex-col items-end gap-2">
                                                                        <span className="text-lg lg:text-xl font-medium text-primary group-hover/item:text-primary/80 transition-colors duration-300 tracking-wide">
                                                                            {formatDisplayedPrice(
                                                                                item
                                                                            )}
                                                                        </span>
                                                                        <span
                                                                            className={`rounded-full px-3 py-1 text-[10px] font-medium uppercase tracking-[0.18em] ${item.priceSource === 'doctor' ? 'bg-primary/10 text-primary' : 'bg-white/45 text-foreground/65'}`}
                                                                        >
                                                                            {item.priceSource ===
                                                                            'doctor'
                                                                                ? t(
                                                                                      'pricing.priceSourceDoctor'
                                                                                  )
                                                                                : t(
                                                                                      'pricing.priceSourceDefault'
                                                                                  )}
                                                                        </span>
                                                                    </div>
                                                                </button>

                                                                {item.pricingSummary &&
                                                                    (item.pricingSummary
                                                                        .hasAdditionalOptions ||
                                                                        item.pricingSummary
                                                                            .hasRecurringCharges ||
                                                                        item.pricingSummary
                                                                            .pricingNote) && (
                                                                        <div className="px-6 pb-2 pt-1">
                                                                            <div className="flex flex-wrap items-center gap-2">
                                                                                {item.pricingSummary
                                                                                    .hasAdditionalOptions && (
                                                                                    <span className="rounded-full bg-white/45 px-3 py-1 text-[11px] font-medium tracking-[0.08em] text-foreground/75 backdrop-blur-md">
                                                                                        {t(
                                                                                            'pricing.badges.additionalOptions'
                                                                                        )}
                                                                                    </span>
                                                                                )}
                                                                                {item.pricingSummary
                                                                                    .hasRecurringCharges && (
                                                                                    <span className="rounded-full bg-white/45 px-3 py-1 text-[11px] font-medium tracking-[0.08em] text-foreground/75 backdrop-blur-md">
                                                                                        {t(
                                                                                            'pricing.badges.recurringCharges'
                                                                                        )}
                                                                                    </span>
                                                                                )}
                                                                                {item.pricingSummary
                                                                                    .startingAt && (
                                                                                    <span className="rounded-full bg-primary/10 px-3 py-1 text-[11px] font-medium tracking-[0.08em] text-primary">
                                                                                        {t(
                                                                                            'pricing.badges.startingAt',
                                                                                            {
                                                                                                price: item
                                                                                                    .pricingSummary
                                                                                                    .startingAt,
                                                                                            }
                                                                                        )}
                                                                                    </span>
                                                                                )}
                                                                            </div>
                                                                            {item.pricingSummary
                                                                                .pricingNote && (
                                                                                <p className="mt-2 text-xs leading-relaxed text-foreground/60">
                                                                                    {
                                                                                        item
                                                                                            .pricingSummary
                                                                                            .pricingNote
                                                                                    }
                                                                                </p>
                                                                            )}
                                                                        </div>
                                                                    )}

                                                                {supplementalPrices.length > 0 && (
                                                                    <div className="px-6 pb-3 pt-1">
                                                                        <div className="flex flex-wrap items-center gap-2">
                                                                            {supplementalPrices.map(
                                                                                (
                                                                                    availablePrice
                                                                                ) => {
                                                                                    const description =
                                                                                        availablePrice.description &&
                                                                                        availablePrice.description.trim()
                                                                                            .length >
                                                                                            0
                                                                                            ? availablePrice.description
                                                                                            : t(
                                                                                                  'pricing.badges.availablePrice',
                                                                                                  'Available price'
                                                                                              );
                                                                                    const doctorsLabel =
                                                                                        availablePrice
                                                                                            .staffNames
                                                                                            .length >
                                                                                        0
                                                                                            ? ` • ${availablePrice.staffNames.join(', ')}`
                                                                                            : '';

                                                                                    return (
                                                                                        <span
                                                                                            key={`${item.id}-${description}-${availablePrice.pricePln}`}
                                                                                            className="rounded-full bg-white/45 px-3 py-1 text-[11px] font-medium tracking-[0.08em] text-foreground/75 backdrop-blur-md"
                                                                                        >
                                                                                            {`${description}: ${availablePrice.price}${doctorsLabel}`}
                                                                                        </span>
                                                                                    );
                                                                                }
                                                                            )}
                                                                        </div>
                                                                    </div>
                                                                )}
                                                            </motion.div>
                                                        );
                                                    })}
                                                </div>
                                            )}
                                        </div>

                                        {/* Bottom accent line */}
                                        <div className="absolute bottom-0 inset-x-0 h-px bg-gradient-to-r from-transparent via-primary/10 to-transparent" />
                                    </div>
                                </div>
                            </motion.div>
                        ))}
                </div>

                {/* Premium CTA Section */}
                <motion.div
                    data-bp="pricing-cta"
                    className="mt-20 text-center relative"
                    initial={{ opacity: 0, y: 30 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.8, delay: 0.3 }}
                >
                    {/* Ambient glow for CTA */}
                    <div
                        className="absolute inset-0 -mx-20 -my-10 rounded-full blur-3xl opacity-30"
                        style={{
                            background:
                                'radial-gradient(ellipse at center, rgba(var(--beige-richest-rgb), 0.18) 0%, rgba(255, 255, 255, 0.2) 45%, transparent 72%)',
                        }}
                    />

                    <div className="relative z-10">
                        <motion.button
                            className="group relative overflow-hidden px-12 py-5 rounded-full font-light text-lg tracking-wide transition-all duration-500 hover:scale-105 active:scale-95 border border-white/40"
                            whileHover={{ y: -2 }}
                            whileTap={{ scale: 0.98 }}
                            style={{
                                background:
                                    'linear-gradient(135deg, rgba(255,255,255,0.88) 0%, rgba(var(--beige-richest-rgb), 0.34) 100%)',
                                boxShadow: `
                                    0 16px 30px -14px rgba(var(--beige-richest-rgb), 0.32),
                                    0 8px 20px -12px rgba(var(--warm-rgb), 0.2),
                                    inset 0 1px 0 rgba(255,255,255,0.7)
                                `,
                            }}
                        >
                            {/* Button background effects */}
                            <div className="absolute inset-0 bg-gradient-to-r from-white/20 via-transparent to-white/20 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                            <div className="absolute inset-0 bg-gradient-to-br from-transparent via-white/15 to-transparent group-hover:via-white/25 transition-all duration-300" />

                            <span className="relative z-10 text-foreground font-medium">
                                {t('pricing.downloadButton')}
                            </span>

                            {/* Shine effect */}
                            <motion.div
                                className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent -skew-x-12 opacity-0 group-hover:opacity-100"
                                initial={{ x: '-100%' }}
                                whileHover={{ x: '200%' }}
                                transition={{ duration: 0.6, ease: 'easeInOut' }}
                            />
                        </motion.button>

                        {/* Decorative elements around button */}
                        <div className="flex justify-center items-center mt-8 gap-4">
                            <div
                                className="h-px w-12"
                                style={{
                                    background:
                                        'linear-gradient(90deg, transparent 0%, rgba(var(--beige-richest-rgb), 0.35) 100%)',
                                }}
                            />
                            <div
                                className="w-1.5 h-1.5 rounded-full"
                                style={{ background: 'rgba(var(--beige-richest-rgb), 0.45)' }}
                            />
                            <div
                                className="h-px w-12"
                                style={{
                                    background:
                                        'linear-gradient(270deg, transparent 0%, rgba(var(--beige-richest-rgb), 0.35) 100%)',
                                }}
                            />
                        </div>
                    </div>
                </motion.div>
            </div>

            <PriceDetailModal
                isOpen={isDetailModalOpen}
                onClose={handleCloseDetailModal}
                procedureId={selectedProcedureId}
                procedureName={selectedProcedureName}
                currency={selectedCurrency}
                lang={activeLang}
            />
        </section>
    );
};

export default Pricing;
