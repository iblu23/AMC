'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { motion, AnimatePresence } from 'framer-motion';
import Image from 'next/image';
import { usePriceList } from '../hooks/useApi';
import { usePricingDoctors } from '../hooks/useDoctorPricing';
import {
    useExchangeRates,
    convertFromPln,
    formatConvertedAmount,
    type ExchangeRate,
} from '@/hooks/useExchangeRates';
import { apiService, type PricingDoctor } from '@/services/api';
import { logger } from '@/lib/client-logger';
import SectionIntroBackground from './SectionIntroBackground';
import CurrencySelector from './CurrencySelector';
import {
    detectPreferredCurrencyFromBrowser,
    normalizeDisplayCurrency,
    formatCurrencyValue,
    type DisplayCurrency,
} from '@/lib/currency';
import { resolvePrimaryDisplayPrice } from '@/lib/pricing/displayPrice';
import { User, ChevronDown, ChevronRight, Clock, Info } from 'lucide-react';
import {
    groupDuplicateProcedures,
    type DoctorPrice,
    type UnifiedProcedureRow,
} from '@/lib/pricing/unifiedProcedureGrouping';
import {
    usePricelistAnimations,
    type PricelistAnimationConfig,
} from '@/hooks/usePricelistAnimations';

const PREFERRED_CURRENCY_KEY = 'amc-preferred-currency';

/**
 * Parse PLN amounts embedded in free-text strings (e.g. "2500 zł", "2 500 PLN")
 * and replace them with the converted + formatted target currency value.
 */
function convertPlnTextToTargetCurrency(
    value: string,
    targetCurrency: DisplayCurrency,
    rates: ExchangeRate[]
): string {
    if (targetCurrency === 'PLN') return value;

    const plnPattern = /(\d[\d\s]*(?:[.,]\d{1,2})?)\s*(?:zł|PLN)/gi;

    return value.replace(plnPattern, (match, rawAmount: string) => {
        const cleaned = rawAmount.replace(/\s/g, '').replace(',', '.');
        const amountPln = Number.parseFloat(cleaned);
        if (!Number.isFinite(amountPln) || amountPln < 0) return match;

        const converted = convertFromPln(amountPln, targetCurrency, rates);
        if (converted === null) return match;

        return formatConvertedAmount(converted, targetCurrency);
    });
}

function convertAdditionalFieldsClient(
    fields: Record<string, string> | null,
    targetCurrency: DisplayCurrency,
    rates: ExchangeRate[]
): Record<string, string> | null {
    if (!fields || targetCurrency === 'PLN') return fields;

    const converted: Record<string, string> = {};
    for (const [key, val] of Object.entries(fields)) {
        converted[key] = convertPlnTextToTargetCurrency(String(val), targetCurrency, rates);
    }
    return converted;
}

/* ------------------------------------------------------------------ */
/*  Types                                                              */
/* ------------------------------------------------------------------ */

interface UnifiedCategory {
    category: string;
    procedures: UnifiedProcedureRow[];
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
    t,
}: {
    dp: DoctorPrice;
    allDoctors: PricingDoctor[];
    t: (key: string, defaultOrOpts?: string | Record<string, unknown>) => string;
}) {
    const doctor = allDoctors.find((d) => d.id === dp.staffId);
    const displayName = dp.staffName || t('unifiedPricing.clinicDefault', 'Clinic default');
    const customDisplayPrice =
        typeof dp.description === 'string' && dp.description.trim().length > 0
            ? dp.description.trim()
            : null;

    return (
        <div className="flex items-center justify-between gap-4 py-3 px-4 rounded-lg transition-colors duration-200 hover:bg-white/6">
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
                <span
                    className="text-sm font-medium text-primary tracking-wide"
                    style={{ fontVariantNumeric: 'tabular-nums' }}
                >
                    {customDisplayPrice ?? dp.formattedPrice}
                </span>
            </div>
        </div>
    );
}

function ProcedureRow({
    procedure,
    allDoctors,
    t,
    catIndex,
    procIndex,
    selectedCurrency,
    animConfig,
}: {
    procedure: UnifiedProcedureRow;
    allDoctors: PricingDoctor[];
    t: (key: string, defaultOrOpts?: string | Record<string, unknown>) => string;
    catIndex: number;
    procIndex: number;
    selectedCurrency: DisplayCurrency;
    animConfig: PricelistAnimationConfig;
}) {
    const [expanded, setExpanded] = useState(false);
    const namedDoctors = procedure.doctorPrices.filter((d) => d.staffName.length > 0);
    const subcategory = procedure.subcategory?.trim() ?? '';
    const shortDescription = procedure.shortDescription?.trim() ?? '';
    const description = procedure.description?.trim() ?? '';
    const additionalFieldEntries = Object.entries(procedure.additionalFields ?? {}).filter(
        ([key, value]) => key.trim().length > 0 && String(value).trim().length > 0
    );
    const additionalCostEntries = (procedure.additionalCosts ?? []).filter(
        (cost) => cost.label.trim().length > 0
    );
    const hasExpandableContent =
        namedDoctors.length > 0 ||
        shortDescription.length > 0 ||
        description.length > 0 ||
        additionalFieldEntries.length > 0 ||
        additionalCostEntries.length > 0;
    const hasMultipleDoctors = namedDoctors.length > 1;
    const duplicateDetected = procedure.duplicateCount > 1;
    const { primaryDisplayPrice, rangeDisplayPrice } = resolvePrimaryDisplayPrice({
        displayPrice: procedure.displayPrice,
        priceRangeMin: procedure.priceRangeMin,
        priceRangeMax: procedure.priceRangeMax,
        currency: selectedCurrency,
    });
    const hasPriceRange = rangeDisplayPrice != null;

    const entrance = animConfig.procedureEntrance(catIndex, procIndex);

    return (
        <motion.div
            {...entrance}
            className="group/proc"
            style={animConfig.gpuStyle}
            whileHover={animConfig.procedureHover}
        >
            {/* Collapsed row */}
            <div className="relative flex items-start gap-2">
                {/* Expand toggle */}
                {hasExpandableContent ? (
                    <button
                        type="button"
                        onClick={() => setExpanded((p) => !p)}
                        className="shrink-0 w-7 h-7 mt-3 flex items-center justify-center rounded-lg transition-colors duration-200 hover:bg-white/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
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
                ) : (
                    <div className="shrink-0 w-7 mt-3" aria-hidden />
                )}

                {/* Procedure info row */}
                <div
                    className="relative flex-1 flex items-start justify-between py-3.5 px-4 rounded-xl transition-all duration-300 hover:bg-white/8 hover:backdrop-blur-xl text-left min-w-0"
                    aria-label={`${procedure.name} — ${primaryDisplayPrice}`}
                >
                    {/* Hover background */}
                    <div className="absolute inset-0 rounded-xl bg-gradient-to-r from-transparent via-white/3 to-transparent opacity-0 group-hover/proc:opacity-100 transition-opacity duration-300" />

                    {/* Left: name + meta */}
                    <div className="relative z-10 min-w-0 flex-shrink pr-4">
                        <span className="text-base lg:text-[17px] font-light text-foreground/80 group-hover/proc:text-foreground/95 transition-colors duration-300 block leading-snug">
                            {procedure.name}
                        </span>

                        {/* Meta row: subcategory + duration */}
                        {(subcategory || procedure.durationMinutes) && (
                            <div className="flex items-center gap-3 mt-1.5 flex-wrap">
                                {subcategory && (
                                    <span className="inline-flex rounded-full bg-violet-500/10 px-2.5 py-0.5 text-[10px] font-medium tracking-wide text-violet-600/80">
                                        {subcategory}
                                    </span>
                                )}
                                {procedure.durationMinutes && (
                                    <span className="inline-flex items-center gap-1 text-[11px] text-foreground/50">
                                        <Clock className="w-3 h-3" />
                                        {procedure.durationMinutes} min
                                    </span>
                                )}
                            </div>
                        )}

                        {/* Short description */}
                        {shortDescription && (
                            <p className="mt-1.5 text-[12px] leading-relaxed text-foreground/55 line-clamp-2">
                                {shortDescription}
                            </p>
                        )}

                        {duplicateDetected && (
                            <span className="inline-flex mt-1 rounded-full bg-amber-500/15 px-2 py-0.5 text-[9px] font-semibold uppercase tracking-[0.14em] text-amber-700">
                                {t('unifiedPricing.comparePrices', 'Compare prices')}
                            </span>
                        )}

                        {/* Physician indicator */}
                        {namedDoctors.length > 0 && (
                            <div className="flex items-center gap-1.5 mt-1.5">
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
                                    {hasMultipleDoctors
                                        ? t(
                                              'unifiedPricing.doctorCount',
                                              '{count} physicians'
                                          ).replace('{count}', String(namedDoctors.length))
                                        : namedDoctors[0].staffName}
                                </span>
                            </div>
                        )}
                    </div>

                    {/* Connector line */}
                    <div className="flex-1 mx-4 h-px relative overflow-hidden hidden sm:block mt-3">
                        <div
                            className="absolute inset-0"
                            style={{
                                background:
                                    'linear-gradient(90deg, rgba(139, 92, 246, 0.12) 0%, rgba(206, 162, 119, 0.1) 40%, rgba(139, 92, 246, 0.08) 60%, rgba(139, 92, 246, 0.12) 100%)',
                            }}
                        />
                    </div>

                    {/* Right: price */}
                    <div className="relative z-10 flex shrink-0 flex-col items-end gap-1 mt-0.5">
                        <div className="flex items-baseline gap-2">
                            {hasMultipleDoctors && (
                                <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-foreground/45">
                                    {t('unifiedPricing.from', 'from')}
                                </span>
                            )}
                            <span
                                className="text-lg lg:text-xl font-medium text-primary tracking-wide"
                                style={{
                                    fontVariantNumeric: 'tabular-nums',
                                    fontFeatureSettings: '"tnum" 1, "liga" 1',
                                }}
                            >
                                {primaryDisplayPrice}
                            </span>
                        </div>
                        {procedure.exactPrice != null && !hasPriceRange && (
                            <span
                                className="text-[10px] text-foreground/40"
                                style={{ fontVariantNumeric: 'tabular-nums' }}
                            >
                                {formatCurrencyValue(procedure.exactPrice, selectedCurrency)}
                            </span>
                        )}
                        {hasExpandableContent && (
                            <button
                                type="button"
                                onClick={(e) => {
                                    e.stopPropagation();
                                    setExpanded((p) => !p);
                                }}
                                className="text-[10px] font-medium uppercase tracking-[0.18em] text-primary/70 hover:text-primary transition-colors flex items-center gap-1"
                            >
                                {expanded
                                    ? t('unifiedPricing.hidePrices', 'Hide details')
                                    : hasMultipleDoctors
                                      ? t('unifiedPricing.comparePrices', 'Compare prices')
                                      : t('unifiedPricing.viewDetails', 'View details')}
                                <ChevronDown
                                    className={`w-3 h-3 transition-transform duration-200 ${expanded ? 'rotate-180' : ''}`}
                                />
                            </button>
                        )}
                    </div>
                </div>
            </div>

            {/* Expanded details */}
            <AnimatePresence>
                {expanded && hasExpandableContent && (
                    <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={animConfig.expandTransition}
                        className="overflow-hidden"
                    >
                        <div className="ml-7 mr-2 mb-3 mt-1 rounded-xl border border-white/12 bg-white/[0.04] backdrop-blur-xl overflow-hidden shadow-[0_4px_24px_-8px_rgba(45,32,44,0.15)]">
                            {/* Description section */}
                            {description && (
                                <div className="px-5 py-4 border-b border-white/8">
                                    <p className="text-[12px] leading-[1.7] text-foreground/65 tracking-[0.01em]">
                                        {description}
                                    </p>
                                </div>
                            )}

                            {/* Unified additional information & costs section */}
                            {(additionalFieldEntries.length > 0 ||
                                additionalCostEntries.length > 0) && (
                                <div className="relative px-5 py-5 border-b border-white/8 overflow-hidden">
                                    {/* Multi-layer accent background */}
                                    <div
                                        className="absolute inset-0 pointer-events-none"
                                        style={{
                                            background:
                                                'linear-gradient(135deg, rgba(206, 162, 119, 0.05) 0%, rgba(139, 92, 246, 0.03) 50%, rgba(206, 162, 119, 0.04) 100%)',
                                        }}
                                    />
                                    {/* Left accent edge */}
                                    <div
                                        className="absolute left-0 top-3 bottom-3 w-[2px] rounded-full pointer-events-none"
                                        style={{
                                            background:
                                                'linear-gradient(180deg, transparent 0%, rgba(139, 92, 246, 0.4) 30%, rgba(139, 92, 246, 0.3) 70%, transparent 100%)',
                                        }}
                                    />

                                    {/* Header */}
                                    <div className="relative z-10 flex items-center gap-2.5 mb-4">
                                        <div className="flex items-center justify-center w-5 h-5 rounded-md bg-gradient-to-br from-primary/15 to-primary/8">
                                            <Info className="w-3 h-3 text-primary/70" />
                                        </div>
                                        <span className="text-[10px] font-bold uppercase tracking-[0.24em] text-foreground">
                                            {t(
                                                'unifiedPricing.additionalInfo',
                                                'Additional information'
                                            )}
                                        </span>
                                        <div className="flex-1 h-px bg-gradient-to-r from-primary/10 to-transparent" />
                                    </div>

                                    {/* Info field rows */}
                                    {additionalFieldEntries.length > 0 && (
                                        <div className="relative z-10 grid gap-1 mb-1">
                                            {additionalFieldEntries.map(([key, value]) => (
                                                <div
                                                    key={key}
                                                    className="flex items-baseline justify-between gap-3 py-1.5 px-3 rounded-lg hover:bg-white/5 transition-colors duration-200"
                                                >
                                                    <span className="text-[11px] text-foreground/60 shrink-0 tracking-wide">
                                                        {key}
                                                    </span>
                                                    <div className="flex-1 h-px mx-1 mt-2">
                                                        <div className="w-full h-full bg-gradient-to-r from-white/5 via-white/10 to-white/5" />
                                                    </div>
                                                    <span
                                                        className="text-[12px] font-semibold tracking-wide shrink-0 text-foreground"
                                                        style={{
                                                            fontVariantNumeric: 'tabular-nums',
                                                            fontFeatureSettings: '"tnum" 1',
                                                        }}
                                                    >
                                                        {String(value).trim()}
                                                    </span>
                                                </div>
                                            ))}
                                        </div>
                                    )}

                                    {/* Cost rows */}
                                    {additionalCostEntries.length > 0 && (
                                        <div className="relative z-10 grid gap-1">
                                            {additionalCostEntries.map((cost, index) => (
                                                <div
                                                    key={`cost-${index}`}
                                                    className="flex items-baseline justify-between gap-3 py-1.5 px-3 rounded-lg hover:bg-white/5 transition-colors duration-200"
                                                >
                                                    <span className="text-[11px] text-foreground/60 shrink-0 tracking-wide">
                                                        {cost.label.trim()}
                                                    </span>
                                                    <div className="flex-1 h-px mx-1 mt-2">
                                                        <div className="w-full h-full bg-gradient-to-r from-white/5 via-white/10 to-white/5" />
                                                    </div>
                                                    <span
                                                        className="text-[12px] font-semibold tracking-wide shrink-0 text-primary"
                                                        style={{
                                                            fontVariantNumeric: 'tabular-nums',
                                                            fontFeatureSettings: '"tnum" 1',
                                                        }}
                                                    >
                                                        {cost.formattedAmount}
                                                    </span>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            )}

                            {/* Physician pricing header */}
                            {namedDoctors.length > 0 && (
                                <>
                                    <div className="px-5 py-3 border-b border-white/10">
                                        <div className="flex items-center gap-2">
                                            <div className="flex items-center justify-center w-4 h-4 rounded-sm bg-violet-500/8">
                                                <User className="w-2.5 h-2.5 text-violet-500/50" />
                                            </div>
                                            <span className="text-[10px] font-semibold uppercase tracking-[0.22em] text-foreground/50">
                                                {hasMultipleDoctors
                                                    ? t(
                                                          'unifiedPricing.priceComparison',
                                                          'Price comparison by physician'
                                                      )
                                                    : t(
                                                          'unifiedPricing.physicianPricing',
                                                          'Physician pricing'
                                                      )}
                                            </span>
                                        </div>
                                    </div>

                                    {/* Doctor rows */}
                                    <div className="divide-y divide-white/5">
                                        {namedDoctors.map((dp) => (
                                            <DoctorPriceRow
                                                key={dp.staffId ?? dp.staffName}
                                                dp={dp}
                                                allDoctors={allDoctors}
                                                t={t}
                                            />
                                        ))}
                                    </div>
                                </>
                            )}
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </motion.div>
    );
}

/* ------------------------------------------------------------------ */
/*  Lazy Category Card — defers rendering until near viewport          */
/* ------------------------------------------------------------------ */

function LazyCategoryCard({
    cat,
    catIdx,
    pricingDoctors,
    t,
    selectedCurrency,
    animConfig,
}: {
    cat: UnifiedCategory;
    catIdx: number;
    pricingDoctors: PricingDoctor[];
    t: (key: string, defaultOrOpts?: string | Record<string, unknown>) => string;
    selectedCurrency: DisplayCurrency;
    animConfig: PricelistAnimationConfig;
}) {
    const sentinelRef = useRef<HTMLDivElement>(null);
    const [isVisible, setIsVisible] = useState(false);
    const [categoryExpanded, setCategoryExpanded] = useState(false);

    useEffect(() => {
        const el = sentinelRef.current;
        if (!el) return;

        const observer = new IntersectionObserver(
            ([entry]) => {
                if (entry.isIntersecting) {
                    setIsVisible(true);
                    observer.disconnect();
                }
            },
            { rootMargin: animConfig.preloadMargin }
        );

        observer.observe(el);
        return () => observer.disconnect();
    }, [animConfig.preloadMargin]);

    const entrance = animConfig.categoryEntrance(catIdx);

    if (!isVisible) {
        return <div ref={sentinelRef} className="min-h-[120px]" aria-hidden />;
    }

    return (
        <motion.div
            ref={sentinelRef}
            {...entrance}
            className="relative group"
            style={animConfig.gpuStyle}
        >
            {/* Ambient glow (conditionally rendered for performance) */}
            {animConfig.showGlowLayers && (
                <>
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
                </>
            )}

            {/* Glassmorphism card (adaptive glass classes) */}
            <div
                className={`relative overflow-hidden rounded-[1.75rem] ${animConfig.glassClasses.card}`}
            >
                {/* Inner highlights */}
                {animConfig.showGlowLayers && (
                    <div
                        className="absolute inset-0 rounded-[1.75rem] pointer-events-none"
                        style={{
                            background: `
                                radial-gradient(ellipse at 20% 0%, rgba(255,255,255,0.15) 0%, transparent 50%),
                                radial-gradient(ellipse at 80% 100%, rgba(206, 162, 119, 0.06) 0%, transparent 40%)
                            `,
                        }}
                    />
                )}

                <div className="relative z-10 p-8 lg:p-10">
                    {/* Category header — clickable to expand/collapse */}
                    <button
                        type="button"
                        onClick={() => setCategoryExpanded((p) => !p)}
                        className={`w-full flex items-center justify-between ${categoryExpanded ? 'mb-8 pb-6' : 'pb-0'} text-left cursor-pointer transition-all duration-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 rounded-lg -mx-2 px-2`}
                        aria-expanded={categoryExpanded}
                    >
                        <div className="flex items-center gap-3 min-w-0 mr-4">
                            <motion.div
                                animate={{ rotate: categoryExpanded ? 90 : 0 }}
                                transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
                                className="shrink-0"
                            >
                                <ChevronRight className="w-5 h-5 text-primary/60" />
                            </motion.div>
                            <h3 className="text-2xl lg:text-3xl font-light tracking-wide text-foreground/90">
                                {cat.category}
                            </h3>
                        </div>
                        {animConfig.showDecorativeLines && (
                            <div className="flex-1 h-px relative overflow-hidden ml-6 hidden sm:block">
                                <div
                                    className="absolute inset-0"
                                    style={{
                                        background:
                                            'linear-gradient(90deg, transparent 0%, rgba(139, 92, 246, 0.3) 20%, rgba(206, 162, 119, 0.4) 50%, rgba(139, 92, 246, 0.3) 80%, transparent 100%)',
                                    }}
                                />
                            </div>
                        )}
                        <div className="flex items-center gap-2 ml-6 shrink-0">
                            <span className="rounded-full bg-white/30 px-2.5 py-0.5 text-[10px] font-medium uppercase tracking-[0.15em] text-foreground/60">
                                {cat.procedures.length}
                            </span>
                            <div className="w-2 h-2 rounded-full bg-primary/40 group-hover:bg-primary/60 transition-colors duration-300" />
                        </div>
                    </button>

                    {/* Procedure rows — expandable */}
                    <AnimatePresence initial={false}>
                        {categoryExpanded && (
                            <motion.div
                                key="procedures"
                                initial={{ height: 0, opacity: 0 }}
                                animate={{ height: 'auto', opacity: 1 }}
                                exit={{ height: 0, opacity: 0 }}
                                transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                                className="overflow-hidden"
                            >
                                <div className="grid gap-1">
                                    {cat.procedures.map((proc, procIdx) => (
                                        <ProcedureRow
                                            key={proc.id}
                                            procedure={proc}
                                            allDoctors={pricingDoctors}
                                            t={t}
                                            catIndex={catIdx}
                                            procIndex={procIdx}
                                            selectedCurrency={selectedCurrency}
                                            animConfig={animConfig}
                                        />
                                    ))}
                                </div>
                            </motion.div>
                        )}
                    </AnimatePresence>
                </div>

                {/* Bottom accent */}
                {animConfig.showDecorativeLines && (
                    <div className="absolute bottom-0 inset-x-0 h-px bg-gradient-to-r from-transparent via-primary/10 to-transparent" />
                )}
            </div>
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

    // Adaptive performance system — GPU detection + FPS monitoring
    const animConfig = usePricelistAnimations();

    // Always fetch prices in PLN (base currency) for client-side conversion
    const { data: prices, loading, error } = usePriceList('PLN');
    const { doctors: pricingDoctors, loading: doctorsLoading } = usePricingDoctors();

    // Fetch exchange rates from NBP API for real-time conversion
    const {
        rates: exchangeRates,
        isLoading: ratesLoading,
        isError: ratesError,
    } = useExchangeRates();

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

    const _convertPrice = useCallback(
        (pricePln: number | null): { converted: number | null; formatted: string } => {
            if (pricePln === null) {
                return { converted: null, formatted: '-' };
            }
            if (selectedCurrency === 'PLN') {
                return { converted: pricePln, formatted: formatCurrencyValue(pricePln, 'PLN') };
            }
            const converted = convertFromPln(pricePln, selectedCurrency, exchangeRates.rates);
            if (converted === null) {
                return { converted: null, formatted: formatCurrencyValue(pricePln, 'PLN') };
            }
            const formatted = formatConvertedAmount(converted, selectedCurrency);
            return { converted, formatted };
        },
        [selectedCurrency, exchangeRates.rates]
    );

    /* ---- build unified data model ---- */
    const unifiedCategories = useMemo<UnifiedCategory[]>(() => {
        if (!prices || prices.length === 0) return [];
        return prices.map((cat) => ({
            category: cat.category,
            procedures: groupDuplicateProcedures(cat.items, pricingDoctors),
        }));
    }, [prices, pricingDoctors]);

    // Build display prices with real-time conversion
    const categoriesWithConvertedPrices = useMemo<UnifiedCategory[]>(() => {
        if (!unifiedCategories.length || selectedCurrency === 'PLN') {
            return unifiedCategories;
        }

        const convert = (pricePln: number | null): string => {
            if (pricePln === null) return '-';
            const converted = convertFromPln(pricePln, selectedCurrency, exchangeRates.rates);
            if (converted === null) return formatCurrencyValue(pricePln, 'PLN');
            return formatConvertedAmount(converted, selectedCurrency);
        };

        return unifiedCategories.map((cat) => ({
            ...cat,
            procedures: cat.procedures.map((proc) => ({
                ...proc,
                displayPrice: convert(proc.displayPricePln),
                exactPrice:
                    proc.exactPrice != null
                        ? (convertFromPln(proc.exactPrice, selectedCurrency, exchangeRates.rates) ??
                          proc.exactPrice)
                        : null,
                priceRangeMin:
                    proc.priceRangeMin != null
                        ? (convertFromPln(
                              proc.priceRangeMin,
                              selectedCurrency,
                              exchangeRates.rates
                          ) ?? proc.priceRangeMin)
                        : null,
                priceRangeMax:
                    proc.priceRangeMax != null
                        ? (convertFromPln(
                              proc.priceRangeMax,
                              selectedCurrency,
                              exchangeRates.rates
                          ) ?? proc.priceRangeMax)
                        : null,
                doctorPrices: proc.doctorPrices.map((dp) => ({
                    ...dp,
                    formattedPrice:
                        dp.priceRangeMaxPln > dp.priceRangeMinPln
                            ? `${convert(dp.priceRangeMinPln)} – ${convert(dp.priceRangeMaxPln)}`
                            : convert(dp.pricePln),
                })),
                additionalFields: convertAdditionalFieldsClient(
                    proc.additionalFields,
                    selectedCurrency,
                    exchangeRates.rates
                ),
                additionalCosts:
                    proc.additionalCosts?.map((cost) => {
                        const outputCurrency = selectedCurrency as 'PLN' | 'EUR' | 'USD';
                        const amountMinPln =
                            typeof cost.amountMinPln === 'number' ? cost.amountMinPln : null;
                        const amountMaxPln =
                            typeof cost.amountMaxPln === 'number' ? cost.amountMaxPln : null;
                        const isRange =
                            cost.amountMode === 'range' &&
                            amountMinPln !== null &&
                            amountMaxPln !== null;

                        if (isRange) {
                            const convertedMin =
                                convertFromPln(
                                    amountMinPln,
                                    selectedCurrency,
                                    exchangeRates.rates
                                ) ?? amountMinPln;
                            const convertedMax =
                                convertFromPln(
                                    amountMaxPln,
                                    selectedCurrency,
                                    exchangeRates.rates
                                ) ?? amountMaxPln;

                            return {
                                ...cost,
                                amountMode: 'range' as const,
                                amount: convertedMin,
                                amountMin: convertedMin,
                                amountMax: convertedMax,
                                formattedAmount: `${formatConvertedAmount(convertedMin, selectedCurrency)} – ${formatConvertedAmount(convertedMax, selectedCurrency)}`,
                                currency: outputCurrency,
                            };
                        }

                        const converted = convertFromPln(
                            cost.amountPln,
                            selectedCurrency,
                            exchangeRates.rates
                        );

                        return {
                            ...cost,
                            amountMode: 'exact' as const,
                            amount: converted ?? cost.amountPln,
                            formattedAmount:
                                converted !== null
                                    ? formatConvertedAmount(converted, selectedCurrency)
                                    : cost.formattedAmount,
                            currency: outputCurrency,
                        };
                    }) ?? null,
            })),
        }));
    }, [unifiedCategories, selectedCurrency, exchangeRates.rates]);

    const totalProcedures = useMemo(
        () => categoriesWithConvertedPrices.reduce((sum, c) => sum + c.procedures.length, 0),
        [categoriesWithConvertedPrices]
    );

    // For client-side conversion, we always use the selected currency
    const usingFallbackCurrency = ratesError;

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
                            {animConfig.showGlowLayers && (
                                <div
                                    className="absolute -inset-8 rounded-[3rem] blur-3xl"
                                    style={{
                                        background:
                                            'radial-gradient(ellipse at center, rgba(139, 92, 246, 0.15) 0%, rgba(139, 92, 246, 0.05) 40%, transparent 70%)',
                                    }}
                                />
                            )}

                            {/* Layer 1: Secondary warmth glow */}
                            {animConfig.showGlowLayers && (
                                <div
                                    className="absolute -inset-4 rounded-[2.5rem] blur-2xl"
                                    style={{
                                        background:
                                            'radial-gradient(ellipse at 30% 20%, rgba(206, 162, 119, 0.12) 0%, transparent 50%)',
                                    }}
                                />
                            )}

                            {/* Main Glass Panel Container */}
                            <motion.div
                                className="relative group"
                                style={animConfig.gpuStyle}
                                initial={
                                    animConfig.perf.disableAnimations
                                        ? { opacity: 1, y: 0 }
                                        : { opacity: 0, y: 40 }
                                }
                                whileInView={{ opacity: 1, y: 0 }}
                                viewport={{ once: true }}
                                transition={{
                                    duration: animConfig.perf.disableAnimations
                                        ? 0
                                        : 0.9 * animConfig.perf.durationScale,
                                    ease: [0.22, 1, 0.36, 1],
                                }}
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
                                        className={`relative rounded-[2rem] bg-gradient-to-br from-white/40 via-white/25 to-white/35 dark:from-white/10 dark:via-white/5 dark:to-white/15 ${animConfig.perf.enableBackdropBlur ? 'backdrop-blur-xl' : ''}`}
                                        style={{
                                            boxShadow:
                                                '0 8px 32px rgba(0,0,0,0.08), inset 0 1px 0 rgba(255,255,255,0.3)',
                                        }}
                                    >
                                        {/* Subtle inner glow */}
                                        {animConfig.showGlowLayers && (
                                            <div
                                                className="absolute inset-0 rounded-[2rem] pointer-events-none"
                                                style={{
                                                    background:
                                                        'radial-gradient(ellipse at 50% 0%, rgba(255,255,255,0.2) 0%, transparent 60%)',
                                                }}
                                            />
                                        )}

                                        {/* Content */}
                                        <div className="relative z-10 px-6 py-10 md:px-12 md:py-14">
                                            {/* Logo */}
                                            <motion.div
                                                className="flex justify-center mb-8"
                                                initial={
                                                    animConfig.perf.disableAnimations
                                                        ? { opacity: 1, scale: 1 }
                                                        : { opacity: 0, scale: 0.8 }
                                                }
                                                whileInView={{ opacity: 1, scale: 1 }}
                                                viewport={{ once: true }}
                                                transition={{
                                                    duration: animConfig.perf.disableAnimations
                                                        ? 0
                                                        : 0.6,
                                                    delay: animConfig.perf.disableAnimations
                                                        ? 0
                                                        : 0.2,
                                                }}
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
                                                initial={
                                                    animConfig.perf.disableAnimations
                                                        ? { opacity: 1, y: 0 }
                                                        : { opacity: 0, y: 25 }
                                                }
                                                whileInView={{ opacity: 1, y: 0 }}
                                                viewport={{ once: true }}
                                                transition={{
                                                    duration: animConfig.perf.disableAnimations
                                                        ? 0
                                                        : 0.7,
                                                    delay: animConfig.perf.disableAnimations
                                                        ? 0
                                                        : 0.4,
                                                }}
                                            >
                                                <span className="text-foreground">
                                                    {t('pricing.title')}{' '}
                                                    {t('pricing.titleHighlight')}
                                                </span>
                                            </motion.h1>

                                            {/* Decorative line */}
                                            <motion.div
                                                className="flex justify-center mb-8"
                                                initial={
                                                    animConfig.perf.disableAnimations
                                                        ? { opacity: 1, scaleX: 1 }
                                                        : { opacity: 0, scaleX: 0 }
                                                }
                                                whileInView={{ opacity: 1, scaleX: 1 }}
                                                viewport={{ once: true }}
                                                transition={{
                                                    duration: animConfig.perf.disableAnimations
                                                        ? 0
                                                        : 0.8,
                                                    delay: animConfig.perf.disableAnimations
                                                        ? 0
                                                        : 0.5,
                                                }}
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
                                                initial={
                                                    animConfig.perf.disableAnimations
                                                        ? { opacity: 1, y: 0 }
                                                        : { opacity: 0, y: 20 }
                                                }
                                                whileInView={{ opacity: 1, y: 0 }}
                                                viewport={{ once: true }}
                                                transition={{
                                                    duration: animConfig.perf.disableAnimations
                                                        ? 0
                                                        : 0.7,
                                                    delay: animConfig.perf.disableAnimations
                                                        ? 0
                                                        : 0.6,
                                                }}
                                            >
                                                <span className="text-foreground/85">
                                                    {t('pricing.subtitle')}
                                                </span>
                                            </motion.p>

                                            {/* Bottom decorative element */}
                                            <motion.div
                                                className="flex justify-center mt-10"
                                                initial={
                                                    animConfig.perf.disableAnimations
                                                        ? { opacity: 1 }
                                                        : { opacity: 0 }
                                                }
                                                whileInView={{ opacity: 1 }}
                                                viewport={{ once: true }}
                                                transition={{
                                                    duration: animConfig.perf.disableAnimations
                                                        ? 0
                                                        : 0.6,
                                                    delay: animConfig.perf.disableAnimations
                                                        ? 0
                                                        : 0.7,
                                                }}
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
                <div className="flex flex-wrap items-end justify-end gap-4 mb-8 mt-20">
                    {/* Currency selector */}
                    <div className="w-full sm:w-auto">
                        <CurrencySelector
                            value={selectedCurrency}
                            onChange={handleCurrencyChange}
                            loading={ratesLoading}
                            label={t('pricing.currencyLabel')}
                            searchable={true}
                        />
                    </div>
                </div>

                {/* Rate source (when non-PLN currency selected) */}
                {selectedCurrency !== 'PLN' && (
                    <div className="text-right text-xs text-foreground/60 mb-6">
                        {t('pricing.rateSource', {
                            source:
                                exchangeRates.source === 'nbp'
                                    ? 'NBP ' + exchangeRates.effectiveDate
                                    : t('pricing.rateSourceUnavailable'),
                        })}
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
                    {categoriesWithConvertedPrices.map((cat, catIdx) => (
                        <LazyCategoryCard
                            key={cat.category}
                            cat={cat}
                            catIdx={catIdx}
                            pricingDoctors={pricingDoctors}
                            t={t}
                            selectedCurrency={selectedCurrency}
                            animConfig={animConfig}
                        />
                    ))}
                </div>

                {/* Disclaimer */}
                {!isLoading && totalProcedures > 0 && (
                    <motion.p
                        className="mt-10 text-center text-xs text-foreground/50"
                        initial={
                            animConfig.perf.disableAnimations ? { opacity: 1 } : { opacity: 0 }
                        }
                        whileInView={{ opacity: 1 }}
                        viewport={{ once: true }}
                        transition={{
                            duration: animConfig.perf.disableAnimations ? 0 : 0.6,
                            delay: animConfig.perf.disableAnimations ? 0 : 0.3,
                        }}
                    >
                        {t('pricing.disclaimer')}
                    </motion.p>
                )}
            </div>
        </section>
    );
}
