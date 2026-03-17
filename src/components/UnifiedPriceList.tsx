'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { motion, AnimatePresence } from 'framer-motion';
import Image from 'next/image';
import { usePriceList } from '../hooks/useApi';
import { usePricingDoctors } from '../hooks/useDoctorPricing';
import { apiService, type PriceItem, type PricingDoctor } from '@/services/api';
import { logger } from '@/lib/client-logger';
import PriceDetailModal from './PriceDetailModal';
import SectionIntroBackground from './SectionIntroBackground';
import {
    detectPreferredCurrencyFromBrowser,
    normalizeDisplayCurrency,
    type DisplayCurrency,
} from '@/lib/currency';
import { User, ChevronDown, ChevronRight } from 'lucide-react';

const PREFERRED_CURRENCY_KEY = 'amc-preferred-currency';

/* ------------------------------------------------------------------ */
/*  Types                                                              */
/* ------------------------------------------------------------------ */

interface DoctorPrice {
    staffId: number | null;
    staffName: string;
    formattedPrice: string;
    pricePln: number;
    currency: DisplayCurrency;
    description: string | null;
}

interface UnifiedProcedureRow {
    id: number;
    slug: string | null;
    name: string;
    description: string | null;
    durationMinutes: number | null;
    /** The headline price displayed on the collapsed row. */
    displayPrice: string;
    /** PLN value used for comparing / sorting. */
    displayPricePln: number;
    /** true when more than one doctor offers this procedure. */
    isMultiDoctor: boolean;
    /** Per-doctor breakdown. */
    doctorPrices: DoctorPrice[];
    /** Original item for detail modal. */
    raw: PriceItem;
}

interface UnifiedCategory {
    category: string;
    procedures: UnifiedProcedureRow[];
}

/* ------------------------------------------------------------------ */
/*  Helpers                                                            */
/* ------------------------------------------------------------------ */

function buildUnifiedRows(item: PriceItem, allDoctors: PricingDoctor[]): UnifiedProcedureRow {
    const available = item.availablePrices ?? [];
    const doctorPrices: DoctorPrice[] = [];

    for (const ap of available) {
        if (ap.staffNames.length > 0) {
            for (const staffName of ap.staffNames) {
                const doctor = allDoctors.find((d) => d.name === staffName);
                doctorPrices.push({
                    staffId: doctor?.id ?? null,
                    staffName,
                    formattedPrice: ap.price,
                    pricePln: ap.pricePln,
                    currency: ap.currency as DisplayCurrency,
                    description: ap.description,
                });
            }
        } else if (available.length === 1) {
            // Single entry with no explicit staff – treat as default clinic price
            doctorPrices.push({
                staffId: item.staffId ?? null,
                staffName: item.staffName ?? '',
                formattedPrice: ap.price,
                pricePln: ap.pricePln,
                currency: ap.currency as DisplayCurrency,
                description: ap.description,
            });
        }
    }

    // Deduplicate by staffName + pricePln
    const seen = new Set<string>();
    const deduped: DoctorPrice[] = [];
    for (const dp of doctorPrices) {
        const key = `${dp.staffName}::${dp.pricePln}`;
        if (!seen.has(key)) {
            seen.add(key);
            deduped.push(dp);
        }
    }

    const sorted = deduped.sort((a, b) => a.pricePln - b.pricePln);
    const lowestPln = sorted[0]?.pricePln ?? item.pricePln ?? 0;
    const lowestFormatted = sorted[0]?.formattedPrice ?? item.price;
    const isMultiDoctor = sorted.filter((d) => d.staffName.length > 0).length > 1;

    return {
        id: item.id,
        slug: item.slug ?? null,
        name: item.name,
        description: item.description ?? null,
        durationMinutes: item.durationMinutes ?? null,
        displayPrice: lowestFormatted,
        displayPricePln: lowestPln,
        isMultiDoctor,
        doctorPrices: sorted,
        raw: item,
    };
}

/* ------------------------------------------------------------------ */
/*  Sub-components                                                     */
/* ------------------------------------------------------------------ */

function DoctorAvatar({
    name,
    imageUrl,
    size = 28,
}: {
    name: string;
    imageUrl?: string | null;
    size?: number;
}) {
    if (imageUrl) {
        return (
            <div
                className="rounded-full overflow-hidden shrink-0 ring-1 ring-primary/20"
                style={{ width: size, height: size }}
            >
                <Image
                    src={imageUrl}
                    alt={name}
                    width={size}
                    height={size}
                    className="object-cover w-full h-full"
                />
            </div>
        );
    }
    return (
        <div
            className="rounded-full flex items-center justify-center bg-violet-500/15 shrink-0"
            style={{ width: size, height: size }}
        >
            <User
                className="text-violet-600/60"
                style={{ width: size * 0.5, height: size * 0.5 }}
            />
        </div>
    );
}

function DoctorPriceRow({
    dp,
    allDoctors,
    isLowest,
    t,
}: {
    dp: DoctorPrice;
    allDoctors: PricingDoctor[];
    isLowest: boolean;
    t: (key: string, defaultOrOpts?: string | Record<string, unknown>) => string;
}) {
    const doctor = allDoctors.find((d) => d.id === dp.staffId);
    const displayName = dp.staffName || t('unifiedPricing.clinicDefault', 'Clinic default');

    return (
        <div className="flex items-center justify-between gap-4 py-2.5 px-4 rounded-lg transition-colors duration-200 hover:bg-white/6">
            <div className="flex items-center gap-3 min-w-0 flex-1">
                <DoctorAvatar name={displayName} imageUrl={doctor?.image_url} size={32} />
                <div className="min-w-0">
                    <span className="text-sm font-medium text-foreground/85 block truncate">
                        {displayName}
                    </span>
                    {doctor?.title && (
                        <span className="text-[11px] text-foreground/50 block truncate">
                            {doctor.title}
                        </span>
                    )}
                </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
                <span className="text-sm font-medium text-primary tracking-wide">
                    {dp.formattedPrice}
                </span>
                {isLowest && (
                    <span className="rounded-full bg-emerald-500/10 px-2 py-0.5 text-[9px] font-semibold uppercase tracking-[0.15em] text-emerald-600">
                        {t('unifiedPricing.lowestBadge', 'Lowest')}
                    </span>
                )}
            </div>
        </div>
    );
}

function ProcedureRow({
    procedure,
    allDoctors,
    onDetailClick,
    t,
    animDelay,
}: {
    procedure: UnifiedProcedureRow;
    allDoctors: PricingDoctor[];
    onDetailClick: (item: PriceItem) => void;
    t: (key: string, defaultOrOpts?: string | Record<string, unknown>) => string;
    animDelay: number;
}) {
    const [expanded, setExpanded] = useState(false);
    const namedDoctors = procedure.doctorPrices.filter((d) => d.staffName.length > 0);
    const hasExpandableContent = namedDoctors.length > 0;
    const lowestPln = procedure.doctorPrices[0]?.pricePln ?? procedure.displayPricePln;

    const singleDoctor =
        !procedure.isMultiDoctor && namedDoctors.length === 1 ? namedDoctors[0] : null;
    const doctor = singleDoctor ? allDoctors.find((d) => d.id === singleDoctor.staffId) : null;

    return (
        <motion.div
            initial={{ opacity: 0, x: 16 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.45, delay: animDelay, ease: [0.22, 1, 0.36, 1] }}
            className="group/proc"
        >
            {/* Collapsed row */}
            <div className="relative flex items-center gap-2">
                {/* Expand toggle */}
                {hasExpandableContent && procedure.isMultiDoctor && (
                    <button
                        type="button"
                        onClick={() => setExpanded((p) => !p)}
                        className="shrink-0 w-7 h-7 flex items-center justify-center rounded-lg transition-colors duration-200 hover:bg-white/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                        aria-label={
                            expanded
                                ? t('unifiedPricing.collapse', 'Collapse')
                                : t('unifiedPricing.expand', 'Expand')
                        }
                        aria-expanded={expanded}
                    >
                        <motion.div
                            animate={{ rotate: expanded ? 90 : 0 }}
                            transition={{ duration: 0.2 }}
                        >
                            <ChevronRight className="w-4 h-4 text-foreground/50" />
                        </motion.div>
                    </button>
                )}

                {/* Spacer for alignment when not multi-doctor */}
                {(!hasExpandableContent || !procedure.isMultiDoctor) && (
                    <div className="shrink-0 w-7" aria-hidden />
                )}

                {/* Main clickable area */}
                <button
                    type="button"
                    onClick={() => onDetailClick(procedure.raw)}
                    className="relative flex-1 flex items-center justify-between py-3.5 px-4 rounded-xl transition-all duration-300 hover:bg-white/8 hover:backdrop-blur-xl cursor-pointer text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:ring-offset-2 focus-visible:ring-offset-transparent min-w-0"
                    aria-label={`${procedure.name} — ${procedure.displayPrice}`}
                >
                    {/* Hover background */}
                    <div className="absolute inset-0 rounded-xl bg-gradient-to-r from-transparent via-white/3 to-transparent opacity-0 group-hover/proc:opacity-100 transition-opacity duration-300" />

                    {/* Left: name + single doctor info */}
                    <div className="relative z-10 min-w-0 flex-shrink pr-4">
                        <span className="text-base lg:text-lg font-light text-foreground/80 group-hover/proc:text-foreground/95 transition-colors duration-300 block truncate">
                            {procedure.name}
                        </span>

                        {/* Single doctor indicator */}
                        {singleDoctor && (
                            <div className="flex items-center gap-2 mt-1">
                                <DoctorAvatar
                                    name={singleDoctor.staffName}
                                    imageUrl={doctor?.image_url}
                                    size={20}
                                />
                                <span className="text-xs text-foreground/55 truncate">
                                    {singleDoctor.staffName}
                                </span>
                            </div>
                        )}

                        {/* Multi-doctor indicator */}
                        {procedure.isMultiDoctor && (
                            <div className="flex items-center gap-1.5 mt-1">
                                <div className="flex -space-x-1.5">
                                    {namedDoctors.slice(0, 3).map((dp) => {
                                        const d = allDoctors.find((doc) => doc.id === dp.staffId);
                                        return (
                                            <DoctorAvatar
                                                key={dp.staffId ?? dp.staffName}
                                                name={dp.staffName}
                                                imageUrl={d?.image_url}
                                                size={18}
                                            />
                                        );
                                    })}
                                    {namedDoctors.length > 3 && (
                                        <div className="w-[18px] h-[18px] rounded-full bg-white/30 backdrop-blur-md flex items-center justify-center text-[9px] font-medium text-foreground/60 ring-1 ring-white/20 shrink-0">
                                            +{namedDoctors.length - 3}
                                        </div>
                                    )}
                                </div>
                                <span className="text-[11px] text-foreground/50">
                                    {t('unifiedPricing.doctorCount', '{count} physicians').replace(
                                        '{count}',
                                        String(namedDoctors.length)
                                    )}
                                </span>
                            </div>
                        )}
                    </div>

                    {/* Connector line */}
                    <div className="flex-1 mx-4 h-px relative overflow-hidden hidden sm:block">
                        <div className="absolute inset-0 bg-gradient-to-r from-primary/12 via-primary/6 to-primary/12" />
                    </div>

                    {/* Right: price */}
                    <div className="relative z-10 flex shrink-0 flex-col items-end gap-1">
                        <div className="flex items-baseline gap-2">
                            {procedure.isMultiDoctor && (
                                <span className="text-[11px] font-medium uppercase tracking-[0.15em] text-foreground/50">
                                    {t('unifiedPricing.from', 'from')}
                                </span>
                            )}
                            <span className="text-lg lg:text-xl font-medium text-primary tracking-wide">
                                {procedure.displayPrice}
                            </span>
                        </div>
                        {procedure.isMultiDoctor && (
                            <button
                                type="button"
                                onClick={(e) => {
                                    e.stopPropagation();
                                    setExpanded((p) => !p);
                                }}
                                className="text-[10px] font-medium uppercase tracking-[0.18em] text-primary/70 hover:text-primary transition-colors flex items-center gap-1"
                            >
                                {expanded
                                    ? t('unifiedPricing.hidePrices', 'Hide prices')
                                    : t('unifiedPricing.comparePrices', 'Compare prices')}
                                <ChevronDown
                                    className={`w-3 h-3 transition-transform duration-200 ${expanded ? 'rotate-180' : ''}`}
                                />
                            </button>
                        )}
                    </div>
                </button>
            </div>

            {/* Expanded doctor prices */}
            <AnimatePresence>
                {expanded && procedure.isMultiDoctor && (
                    <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                        className="overflow-hidden"
                    >
                        <div className="ml-7 mr-2 mb-3 mt-1 rounded-xl border border-white/15 bg-white/5 backdrop-blur-lg overflow-hidden">
                            {/* Header */}
                            <div className="px-4 py-2.5 border-b border-white/10">
                                <span className="text-[11px] font-medium uppercase tracking-[0.18em] text-foreground/50">
                                    {t(
                                        'unifiedPricing.priceComparison',
                                        'Price comparison by physician'
                                    )}
                                </span>
                            </div>

                            {/* Doctor rows */}
                            <div className="divide-y divide-white/5">
                                {namedDoctors.map((dp) => (
                                    <DoctorPriceRow
                                        key={dp.staffId ?? dp.staffName}
                                        dp={dp}
                                        allDoctors={allDoctors}
                                        isLowest={dp.pricePln === lowestPln}
                                        t={t}
                                    />
                                ))}
                            </div>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </motion.div>
    );
}

/* ------------------------------------------------------------------ */
/*  Main component                                                     */
/* ------------------------------------------------------------------ */

export default function UnifiedPriceList() {
    const { t, i18n } = useTranslation();
    const [selectedCurrency, setSelectedCurrency] = useState<DisplayCurrency>('PLN');
    const activeLang = (i18n.resolvedLanguage || i18n.language || 'pl').split('-')[0];

    // Fetch the default (no-doctor) price list – this returns all procedures with
    // `availablePrices` populated with every doctor's individual price.
    const { data: prices, meta: priceListMeta, loading, error } = usePriceList(selectedCurrency);
    const { doctors: pricingDoctors, loading: doctorsLoading } = usePricingDoctors();

    /* ---- currency preference ---- */
    useEffect(() => {
        const loadPreference = async () => {
            const storedCurrency =
                typeof window !== 'undefined'
                    ? normalizeDisplayCurrency(window.localStorage.getItem(PREFERRED_CURRENCY_KEY))
                    : null;
            try {
                const response = await apiService.getCurrencyPreference();
                const apiCurrency = normalizeDisplayCurrency(response.data?.currency);
                setSelectedCurrency(
                    apiCurrency ?? storedCurrency ?? detectPreferredCurrencyFromBrowser()
                );
            } catch (err) {
                logger.warn('Failed to load preferred currency', { error: err });
                setSelectedCurrency(storedCurrency ?? detectPreferredCurrencyFromBrowser());
            }
        };
        void loadPreference();
    }, []);

    const handleCurrencyChange = useCallback(async (currency: DisplayCurrency) => {
        setSelectedCurrency(currency);
        if (typeof window !== 'undefined') {
            window.localStorage.setItem(PREFERRED_CURRENCY_KEY, currency);
        }
        try {
            await apiService.updateCurrencyPreference(currency);
        } catch (err) {
            logger.warn('Failed to persist currency preference', {
                error: err,
                selectedCurrency: currency,
            });
        }
    }, []);

    /* ---- build unified data model ---- */
    const unifiedCategories = useMemo<UnifiedCategory[]>(() => {
        if (!prices || prices.length === 0) return [];
        return prices.map((cat) => ({
            category: cat.category,
            procedures: cat.items.map((item) => buildUnifiedRows(item, pricingDoctors)),
        }));
    }, [prices, pricingDoctors]);

    const totalProcedures = useMemo(
        () => unifiedCategories.reduce((sum, c) => sum + c.procedures.length, 0),
        [unifiedCategories]
    );

    const effectiveCurrency = useMemo<DisplayCurrency>(() => {
        if (!prices || prices.length === 0) return selectedCurrency;
        const first = prices[0]?.items?.[0]?.currency;
        return normalizeDisplayCurrency(first) ?? selectedCurrency;
    }, [prices, selectedCurrency]);

    const usingFallbackCurrency =
        priceListMeta?.fallbackApplied ?? selectedCurrency !== effectiveCurrency;

    /* ---- detail modal ---- */
    const [selectedProcedureId, setSelectedProcedureId] = useState<number | null>(null);
    const [selectedProcedureName, setSelectedProcedureName] = useState('');
    const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);

    const handleItemClick = useCallback((item: PriceItem) => {
        setSelectedProcedureId(item.id);
        setSelectedProcedureName(item.name);
        setIsDetailModalOpen(true);
    }, []);

    const handleCloseDetailModal = useCallback(() => {
        setIsDetailModalOpen(false);
        setSelectedProcedureId(null);
    }, []);

    useEffect(() => {
        if (error) {
            logger.error('Unified price list request failed', {
                error: new Error(error),
                selectedCurrency,
                activeLang,
            });
        }
    }, [error, selectedCurrency, activeLang]);

    const isLoading = loading || doctorsLoading;

    /* ------------------------------------------------------------------ */
    /*  Render                                                             */
    /* ------------------------------------------------------------------ */

    return (
        <section id="unified-price-list" className="py-6 bg-transparent relative">
            <div className="max-w-[1600px] mx-auto px-4 sm:px-12 lg:px-20 xl:px-32">
                {/* ─── Intro & Mission Section ─── */}
                <section
                    data-bp="pricing-intro"
                    className="relative pt-12 pb-16 overflow-visible bg-transparent"
                >
                    <SectionIntroBackground pageKey="price-list" />
                    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 text-center relative z-10">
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
                                            {/* Logo */}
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
                                                    <div
                                                        className="absolute inset-0 -z-10 w-full h-full rounded-full blur-2xl"
                                                        style={{
                                                            background:
                                                                'radial-gradient(circle, rgba(139, 92, 246, 0.15) 0%, transparent 70%)',
                                                        }}
                                                    />
                                                </div>
                                            </motion.div>

                                            {/* Title */}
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

                                            {/* Decorative line */}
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

                                            {/* Subtitle */}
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

                {/* ─── Controls bar ─── */}
                <div className="flex flex-wrap items-end justify-between gap-4 mb-8 mt-20">
                    {/* Stats */}
                    <div className="flex flex-wrap items-center gap-3">
                        <span className="rounded-full border border-primary/20 bg-primary/10 px-3 py-1 text-[11px] font-medium uppercase tracking-[0.18em] text-primary">
                            {t('unifiedPricing.badge', 'Unified Price List')}
                        </span>
                        <span className="rounded-full border border-white/25 bg-white/20 px-3 py-1 text-[11px] font-medium uppercase tracking-[0.18em] text-foreground/70">
                            {t('pricing.visibleItems', '{count} listed procedures').replace(
                                '{count}',
                                String(totalProcedures)
                            )}
                        </span>
                        <span className="rounded-full border border-white/25 bg-white/20 px-3 py-1 text-[11px] font-medium uppercase tracking-[0.18em] text-foreground/70">
                            {t('pricing.visibleCategories', '{count} categories').replace(
                                '{count}',
                                String(unifiedCategories.length)
                            )}
                        </span>
                    </div>

                    {/* Currency selector */}
                    <div>
                        <label
                            htmlFor="unified-currency-select"
                            className="mb-1 block text-sm text-foreground/70"
                        >
                            {t('pricing.currencyLabel')}
                        </label>
                        <select
                            id="unified-currency-select"
                            value={selectedCurrency}
                            onChange={(e) =>
                                handleCurrencyChange(e.target.value as DisplayCurrency)
                            }
                            className="w-full min-w-[180px] rounded-xl border border-white/30 bg-white/25 px-4 py-2.5 text-sm text-foreground backdrop-blur-xl focus:outline-none focus:ring-2 focus:ring-primary/40"
                        >
                            <option value="PLN">{t('pricing.currencyOptions.PLN')}</option>
                            <option value="EUR">{t('pricing.currencyOptions.EUR')}</option>
                            <option value="USD">{t('pricing.currencyOptions.USD')}</option>
                        </select>
                    </div>
                </div>

                {/* Summary line */}
                <div className="rounded-[1.5rem] border border-white/20 bg-white/15 p-5 backdrop-blur-2xl shadow-[0_16px_40px_-28px_rgba(45,32,44,0.5)] mb-8">
                    <p className="text-sm leading-7 text-foreground/70">
                        {t(
                            'unifiedPricing.summary',
                            'All procedures are listed below with the lowest available price shown first. Expand any multi-physician procedure to compare individual pricing.'
                        )}
                    </p>
                </div>

                {/* Rate meta */}
                {priceListMeta && (
                    <div className="text-right text-xs text-foreground/60 space-y-1 mb-6">
                        <div>
                            {t('pricing.rateMeta', {
                                source:
                                    priceListMeta.rateSource ?? t('pricing.rateSourceUnavailable'),
                                margin: (priceListMeta.marginBps / 100).toFixed(2),
                                currency: priceListMeta.effectiveCurrency,
                            })}
                        </div>
                        {priceListMeta.ratesStale && <div>{t('pricing.staleRateWarning')}</div>}
                    </div>
                )}

                {usingFallbackCurrency && (
                    <div className="text-right text-xs text-foreground/60 mb-6">
                        {t('pricing.currencyFallbackNotice')}
                    </div>
                )}

                {/* Loading */}
                {isLoading && (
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

                {/* Error */}
                {error && (
                    <div className="text-center py-16">
                        <div className="inline-block px-6 py-4 bg-red-50/80 backdrop-blur-xl border border-red-200/50 rounded-2xl text-red-600">
                            {error}
                        </div>
                    </div>
                )}

                {/* Empty */}
                {!isLoading && !error && totalProcedures === 0 && (
                    <div className="rounded-[1.75rem] border border-white/20 bg-white/15 px-8 py-12 text-center backdrop-blur-2xl shadow-[0_20px_48px_-30px_rgba(45,32,44,0.45)]">
                        <p className="text-lg font-light text-foreground/85">
                            {t('pricing.emptyState')}
                        </p>
                    </div>
                )}

                {/* ─── Category cards ─── */}
                <div className="space-y-8">
                    {unifiedCategories.map((cat, catIdx) => (
                        <motion.div
                            key={cat.category}
                            initial={{ opacity: 0, y: 40 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            viewport={{ once: true }}
                            transition={{
                                duration: 0.7,
                                delay: catIdx * 0.08,
                                ease: [0.22, 1, 0.36, 1],
                            }}
                            className="relative group"
                        >
                            {/* Ambient glow */}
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

                            {/* Glassmorphism card */}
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
                                    {/* Category header */}
                                    <motion.div
                                        className="flex items-center justify-between mb-8 pb-6"
                                        initial={{ opacity: 0, x: -20 }}
                                        whileInView={{ opacity: 1, x: 0 }}
                                        viewport={{ once: true }}
                                        transition={{ duration: 0.6, delay: catIdx * 0.08 + 0.15 }}
                                    >
                                        <h3 className="text-2xl lg:text-3xl font-light tracking-wide text-foreground/90 mr-4">
                                            {cat.category}
                                        </h3>
                                        <div className="flex-1 h-px relative overflow-hidden ml-6">
                                            <div
                                                className="absolute inset-0"
                                                style={{
                                                    background:
                                                        'linear-gradient(90deg, transparent 0%, rgba(139, 92, 246, 0.3) 20%, rgba(206, 162, 119, 0.4) 50%, rgba(139, 92, 246, 0.3) 80%, transparent 100%)',
                                                }}
                                            />
                                        </div>
                                        <div className="flex items-center gap-2 ml-6">
                                            <span className="rounded-full bg-white/30 px-2.5 py-0.5 text-[10px] font-medium uppercase tracking-[0.15em] text-foreground/60">
                                                {cat.procedures.length}
                                            </span>
                                            <div className="w-2 h-2 rounded-full bg-primary/40 group-hover:bg-primary/60 transition-colors duration-300" />
                                        </div>
                                    </motion.div>

                                    {/* Procedure rows */}
                                    <div className="grid gap-1">
                                        {cat.procedures.map((proc, procIdx) => (
                                            <ProcedureRow
                                                key={proc.id}
                                                procedure={proc}
                                                allDoctors={pricingDoctors}
                                                onDetailClick={handleItemClick}
                                                t={t}
                                                animDelay={catIdx * 0.08 + procIdx * 0.04 + 0.25}
                                            />
                                        ))}
                                    </div>
                                </div>

                                {/* Bottom accent */}
                                <div className="absolute bottom-0 inset-x-0 h-px bg-gradient-to-r from-transparent via-primary/10 to-transparent" />
                            </div>
                        </motion.div>
                    ))}
                </div>

                {/* Disclaimer */}
                {!isLoading && totalProcedures > 0 && (
                    <motion.p
                        className="mt-10 text-center text-xs text-foreground/50"
                        initial={{ opacity: 0 }}
                        whileInView={{ opacity: 1 }}
                        viewport={{ once: true }}
                        transition={{ duration: 0.6, delay: 0.3 }}
                    >
                        {t('pricing.disclaimer')}
                    </motion.p>
                )}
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
}
