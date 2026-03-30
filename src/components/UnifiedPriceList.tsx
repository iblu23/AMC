'use client';

import { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { motion, AnimatePresence } from 'framer-motion';
import Image from 'next/image';
import { usePriceList } from '../hooks/useApi';
import { usePricingDoctors } from '../hooks/useDoctorPricing';
import { apiService, type PricingDoctor } from '@/services/api';
import { adminApi, type ProcedureCategory as DbProcedureCategory } from '@/services/adminApi';
import { logger } from '@/lib/client-logger';
import SectionIntroBackground from './SectionIntroBackground';
import SectionIntroPanel from './SectionIntroPanel';
import CurrencySelector from './CurrencySelector';
import ProcedureSearchBar from './ProcedureSearchBar';
import {
    detectPreferredCurrencyFromBrowser,
    normalizeDisplayCurrency,
    formatCurrencyValue,
    type DisplayCurrency,
} from '@/lib/currency';
import { resolvePrimaryDisplayPrice } from '@/lib/pricing/displayPrice';
import { User, ChevronDown, ChevronRight, Clock, Info, Search, ListCollapse } from 'lucide-react';
import {
    groupDuplicateProcedures,
    type DoctorPrice,
    type UnifiedProcedureRow,
} from '@/lib/pricing/unifiedProcedureGrouping';
import {
    usePricelistAnimations,
    type PricelistAnimationConfig,
} from '@/hooks/usePricelistAnimations';
import { findProcedureCategoryVisual } from '@/lib/procedureCategoryVisuals';

const PREFERRED_CURRENCY_KEY = 'amc-preferred-currency';
const PRICELIST_CONTENT_SHELL_CLASS = 'mx-auto w-full max-w-[1120px]';

function toValidCurrency(currency: DisplayCurrency | null | undefined): DisplayCurrency {
    if (currency && typeof currency === 'string' && currency.length === 3) {
        return currency;
    }
    return 'PLN';
}

/* ------------------------------------------------------------------ */
/*  Types                                                              */
/* ------------------------------------------------------------------ */

interface UnifiedCategory {
    category: string;
    iconUrl?: string;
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
                className="rounded-full overflow-hidden shrink-0 ring-1 ring-[#3F212E]/10"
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
            className="rounded-full flex items-center justify-center bg-[#f0e8df] shrink-0"
            style={{ width: size, height: size }}
        >
            <User className="text-[#5B3B4A]" style={{ width: size * 0.5, height: size * 0.5 }} />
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
        <div className="flex items-center justify-between gap-4 py-4 px-5 rounded-xl transition-colors duration-200 hover:bg-[#f5ede4]/50">
            <div className="flex items-center gap-3.5 min-w-0 flex-1">
                <DoctorAvatar name={displayName} imageUrl={doctor?.image_url} size={36} />
                <div className="min-w-0">
                    <span className="text-base font-medium text-[#3F212E] block truncate">
                        {displayName}
                    </span>
                    {doctor?.title && (
                        <span className="text-sm text-[#866877] block truncate">
                            {doctor.title}
                        </span>
                    )}
                </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
                <span
                    className="text-lg font-semibold text-[#3F212E] tracking-wide"
                    style={{ fontVariantNumeric: 'tabular-nums' }}
                >
                    {customDisplayPrice ?? dp.formattedPrice}
                </span>
            </div>
        </div>
    );
}

/* ------------------------------------------------------------------ */
/*  Doctor filter dropdown                                              */
/* ------------------------------------------------------------------ */

function DoctorFilterDropdown({
    doctors,
    selectedDoctorId,
    onSelect,
    t,
}: {
    doctors: PricingDoctor[];
    selectedDoctorId: number | null;
    onSelect: (doctorId: number | null) => void;
    t: (key: string, defaultOrOpts?: string | Record<string, unknown>) => string;
}) {
    const [open, setOpen] = useState(false);
    const containerRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        function handleClickOutside(e: MouseEvent) {
            if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
                setOpen(false);
            }
        }
        if (open) {
            document.addEventListener('mousedown', handleClickOutside);
        }
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, [open]);

    const selectedDoctor = doctors.find((d) => d.id === selectedDoctorId);
    const label = selectedDoctor ? selectedDoctor.name : t('pricing.allDoctors', 'All doctors');

    return (
        <div ref={containerRef} className="relative">
            <button
                type="button"
                onClick={() => setOpen((p) => !p)}
                className="flex items-center gap-2 rounded-xl border border-[#775262]/20 bg-[#faf8f5] px-4 py-3 text-sm font-medium text-[#5B3B4A] shadow-[0_2px_12px_-4px_rgba(0,0,0,0.04)] transition-all duration-200 hover:bg-[#f0e8df] hover:border-[#775262]/30 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#3F212E]/15 max-w-[260px]"
                aria-expanded={open}
                aria-haspopup="listbox"
            >
                <User className="w-4 h-4 shrink-0" />
                <span className="truncate">{label}</span>
                <ChevronDown
                    className={`w-4 h-4 shrink-0 transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
                />
            </button>

            <AnimatePresence>
                {open && (
                    <motion.div
                        initial={{ opacity: 0, y: -4 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -4 }}
                        transition={{ duration: 0.15 }}
                        role="listbox"
                        aria-label={t('pricing.filterByDoctor', 'Filter by doctor')}
                        className="absolute left-0 top-full z-50 mt-2 w-72 max-h-72 overflow-y-auto rounded-xl border border-[#775262]/20 bg-[#faf8f5] shadow-[0_8px_24px_-6px_rgba(0,0,0,0.10)] py-1"
                    >
                        {/* All doctors option */}
                        <button
                            type="button"
                            role="option"
                            aria-selected={selectedDoctorId === null}
                            onClick={() => {
                                onSelect(null);
                                setOpen(false);
                            }}
                            className={`w-full flex items-center gap-3 px-4 py-3 text-sm transition-colors duration-150 ${
                                selectedDoctorId === null
                                    ? 'bg-[#f0e8df] font-semibold text-[#3F212E]'
                                    : 'text-[#5B3B4A] hover:bg-[#f0e8df]/60'
                            }`}
                        >
                            <div className="w-7 h-7 rounded-full flex items-center justify-center bg-[#f0e8df] shrink-0">
                                <User className="w-3.5 h-3.5 text-[#5B3B4A]" />
                            </div>
                            <span>{t('pricing.allDoctors', 'All doctors')}</span>
                        </button>

                        {/* Divider */}
                        <div className="mx-3 my-1 h-px bg-[#775262]/15" />

                        {/* Doctor options */}
                        {doctors.map((doctor) => (
                            <button
                                key={doctor.id}
                                type="button"
                                role="option"
                                aria-selected={doctor.id === selectedDoctorId}
                                onClick={() => {
                                    onSelect(doctor.id);
                                    setOpen(false);
                                }}
                                className={`w-full flex items-center gap-3 px-4 py-3 text-sm transition-colors duration-150 ${
                                    doctor.id === selectedDoctorId
                                        ? 'bg-[#f0e8df] font-semibold text-[#3F212E]'
                                        : 'text-[#5B3B4A] hover:bg-[#f0e8df]/60'
                                }`}
                            >
                                <DoctorAvatar
                                    name={doctor.name}
                                    imageUrl={doctor.image_url}
                                    size={28}
                                />
                                <div className="min-w-0 text-left">
                                    <span className="block truncate">{doctor.name}</span>
                                    {doctor.title && (
                                        <span className="block text-xs text-[#866877] truncate">
                                            {doctor.title}
                                        </span>
                                    )}
                                </div>
                            </button>
                        ))}
                    </motion.div>
                )}
            </AnimatePresence>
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
    const doctorKeyFor = (dp: DoctorPrice, index: number): string => {
        const staffKey = dp.staffId != null ? String(dp.staffId) : 'no-staff-id';
        const nameKey = dp.staffName.trim().toLowerCase() || 'no-staff-name';
        const priceKey =
            (typeof dp.description === 'string' && dp.description.trim().length > 0
                ? dp.description.trim()
                : dp.formattedPrice) || 'no-price';
        return `${procedure.id}-${staffKey}-${nameKey}-${priceKey}-${index}`;
    };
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
                        className="shrink-0 w-7 h-7 mt-3 flex items-center justify-center rounded-lg transition-colors duration-200 hover:bg-[#f0e8df] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#3F212E]/20"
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
                            <ChevronRight className="w-4 h-4 text-[#5B3B4A]" />
                        </motion.div>
                    </button>
                ) : (
                    <div className="shrink-0 w-7 mt-3" aria-hidden />
                )}

                {/* Procedure info row */}
                <div
                    className="relative flex-1 flex items-start justify-between py-5 px-5 rounded-xl transition-all duration-300 hover:bg-[#f5ede4]/40 text-left min-w-0"
                    aria-label={`${procedure.name} — ${primaryDisplayPrice}`}
                >
                    {/* Hover background */}
                    <div className="absolute inset-0 rounded-xl bg-gradient-to-r from-transparent via-[#f5ede4]/30 to-transparent opacity-0 group-hover/proc:opacity-100 transition-opacity duration-300" />

                    {/* Left: name + meta */}
                    <div className="relative z-10 min-w-0 flex-shrink pr-4">
                        <span className="text-lg lg:text-xl font-medium text-[#3F212E] group-hover/proc:text-[#3F212E] transition-colors duration-300 block leading-snug">
                            {procedure.name}
                        </span>

                        {/* Meta row: subcategory + duration */}
                        {(subcategory || procedure.durationMinutes) && (
                            <div className="flex items-center gap-3 mt-1.5 flex-wrap">
                                {subcategory && (
                                    <span className="inline-flex rounded-full bg-[#f0e8df] px-3 py-0.5 text-xs font-medium tracking-wide text-[#866877]">
                                        {subcategory}
                                    </span>
                                )}
                                {procedure.durationMinutes && (
                                    <span className="inline-flex items-center gap-1.5 text-xs text-[#5B3B4A]">
                                        <Clock className="w-3 h-3" />
                                        {procedure.durationMinutes} min
                                    </span>
                                )}
                            </div>
                        )}

                        {/* Short description */}
                        {shortDescription && (
                            <p className="mt-2 text-sm leading-relaxed text-[#866877] line-clamp-2">
                                {shortDescription}
                            </p>
                        )}

                        {duplicateDetected && (
                            <span className="inline-flex mt-1.5 rounded-full bg-[#f0e8df] px-2.5 py-0.5 text-xs font-semibold uppercase tracking-[0.14em] text-[#866877]">
                                {t('unifiedPricing.comparePrices', 'Compare prices')}
                            </span>
                        )}

                        {/* Physician indicator */}
                        {namedDoctors.length > 0 && (
                            <div className="flex items-center gap-1.5 mt-1.5">
                                <div className="flex -space-x-1.5">
                                    {namedDoctors.slice(0, 3).map((dp, idx) => {
                                        const d = allDoctors.find((doc) => doc.id === dp.staffId);
                                        return (
                                            <DoctorAvatar
                                                key={doctorKeyFor(dp, idx)}
                                                name={dp.staffName}
                                                imageUrl={d?.image_url}
                                                size={22}
                                            />
                                        );
                                    })}
                                    {namedDoctors.length > 3 && (
                                        <div className="w-[22px] h-[22px] rounded-full bg-[#f0e8df] flex items-center justify-center text-xs font-medium text-[#866877] ring-1 ring-[#3F212E]/10 shrink-0">
                                            +{namedDoctors.length - 3}
                                        </div>
                                    )}
                                </div>
                                <span className="text-xs text-[#866877]">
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
                                    'linear-gradient(90deg, transparent 0%, rgba(119, 82, 98, 0.15) 30%, rgba(119, 82, 98, 0.20) 50%, rgba(119, 82, 98, 0.15) 70%, transparent 100%)',
                            }}
                        />
                    </div>

                    {/* Right: price */}
                    <div className="relative z-10 flex shrink-0 flex-col items-end gap-1 mt-0.5">
                        <div className="flex items-baseline gap-2">
                            {hasMultipleDoctors && (
                                <span className="text-xs font-semibold uppercase tracking-[0.2em] text-[#866877]">
                                    {t('unifiedPricing.from', 'from')}
                                </span>
                            )}
                            <span
                                className="text-2xl lg:text-3xl font-semibold text-[#3F212E] tracking-wide"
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
                                className="text-xs text-[#866877]"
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
                                className="text-xs font-medium uppercase tracking-[0.18em] text-[#866877] hover:text-[#3F212E] transition-colors flex items-center gap-1"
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
                        <div className="ml-7 mr-2 mb-3 mt-1 rounded-xl border border-[#775262]/25 bg-[#faf8f5] overflow-hidden shadow-[0_2px_12px_-4px_rgba(0,0,0,0.06)]">
                            {/* Description section */}
                            {description && (
                                <div className="px-6 py-5 border-b border-[#775262]/25">
                                    <p className="text-base leading-relaxed text-[#3F212E] tracking-[0.01em]">
                                        {description}
                                    </p>
                                </div>
                            )}

                            {/* Unified additional information & costs section */}
                            {(additionalFieldEntries.length > 0 ||
                                additionalCostEntries.length > 0) && (
                                <div className="relative px-6 py-6 border-b border-[#775262]/25 overflow-hidden">
                                    {/* Left accent edge */}
                                    <div className="absolute left-0 top-4 bottom-4 w-[2px] rounded-full pointer-events-none bg-[#775262]/40" />

                                    {/* Header */}
                                    <div className="relative z-10 flex items-center gap-3 mb-5">
                                        {/* Icon container */}
                                        <div className="flex items-center justify-center w-7 h-7 rounded-lg shrink-0 bg-[#f0e8df]">
                                            <Info className="w-3.5 h-3.5 text-[#5B3B4A]" />
                                        </div>
                                        {/* Label */}
                                        <span className="text-sm font-bold uppercase tracking-[0.26em] text-[#5B3B4A]">
                                            {t(
                                                'unifiedPricing.additionalInfo',
                                                'Additional information'
                                            )}
                                        </span>
                                        {/* Count badge */}
                                        {additionalFieldEntries.length +
                                            additionalCostEntries.length >
                                            0 && (
                                            <span className="inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full text-xs font-semibold shrink-0 bg-[#f0e8df] text-[#5B3B4A] border border-[#775262]/20">
                                                {additionalFieldEntries.length +
                                                    additionalCostEntries.length}
                                            </span>
                                        )}
                                        {/* Fade rule */}
                                        <div className="flex-1 h-px ml-1 bg-[#775262]/25" />
                                    </div>

                                    {/* Info field rows */}
                                    {additionalFieldEntries.length > 0 && (
                                        <div className="relative z-10 space-y-0.5 mb-1">
                                            {additionalFieldEntries.map(([key, value], idx) => (
                                                <div
                                                    key={key}
                                                    className="group/row flex items-center justify-between gap-4 py-2.5 px-3.5 rounded-xl transition-all duration-200 hover:bg-[#f0e8df]/40"
                                                    style={
                                                        idx % 2 === 0
                                                            ? {
                                                                  background:
                                                                      'rgba(240, 232, 223, 0.25)',
                                                              }
                                                            : undefined
                                                    }
                                                >
                                                    {/* Key label with dot */}
                                                    <div className="flex items-center gap-2 min-w-0 shrink-0 max-w-[55%]">
                                                        <div className="w-1.5 h-1.5 rounded-full shrink-0 bg-[#775262]/35" />
                                                        <span className="text-xs font-medium text-[#866877] tracking-wide truncate">
                                                            {key}
                                                        </span>
                                                    </div>
                                                    {/* Hover-reveal connector */}
                                                    <div className="flex-1 h-px mx-2 opacity-0 group-hover/row:opacity-100 transition-opacity duration-300 bg-[#775262]/25" />
                                                    {/* Value */}
                                                    <span
                                                        className="text-sm font-semibold text-[#3F212E] shrink-0"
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

                                    {/* Divider between info fields and cost entries */}
                                    {additionalFieldEntries.length > 0 &&
                                        additionalCostEntries.length > 0 && (
                                            <div className="relative z-10 my-3.5 mx-1">
                                                <div className="h-px bg-[#775262]/25" />
                                            </div>
                                        )}

                                    {/* Cost rows */}
                                    {additionalCostEntries.length > 0 && (
                                        <div className="relative z-10 space-y-0.5">
                                            {additionalCostEntries.map((cost, index) => (
                                                <div
                                                    key={`cost-${index}`}
                                                    className="group/costrow flex items-center justify-between gap-4 py-2.5 px-3.5 rounded-xl transition-all duration-200 hover:bg-[#f0e8df]/40"
                                                >
                                                    {/* Label with dot */}
                                                    <div className="flex items-center gap-2 min-w-0 shrink-0 max-w-[55%]">
                                                        <div className="w-1.5 h-1.5 rounded-full shrink-0 bg-[#775262]/35" />
                                                        <span className="text-sm font-medium text-[#3F212E] tracking-wide truncate">
                                                            {cost.label.trim()}
                                                        </span>
                                                    </div>
                                                    {/* Hover-reveal connector */}
                                                    <div className="flex-1 h-px mx-2 opacity-0 group-hover/costrow:opacity-100 transition-opacity duration-300 bg-[#775262]/25" />
                                                    {/* Amount */}
                                                    <span
                                                        className="text-base font-semibold text-[#3F212E] shrink-0"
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
                                    <div className="px-5 py-4 border-b border-[#775262]/25">
                                        <div className="flex items-center gap-2.5">
                                            <div className="flex items-center justify-center w-5 h-5 rounded-sm bg-[#f0e8df]">
                                                <User className="w-3 h-3 text-[#5B3B4A]" />
                                            </div>
                                            <span className="text-xs font-semibold uppercase tracking-[0.22em] text-[#5B3B4A]">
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
                                    <div className="divide-y divide-[#775262]/25">
                                        {namedDoctors.map((dp, idx) => (
                                            <DoctorPriceRow
                                                key={doctorKeyFor(dp, idx)}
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
    allExpanded,
}: {
    cat: UnifiedCategory;
    catIdx: number;
    pricingDoctors: PricingDoctor[];
    t: (key: string, defaultOrOpts?: string | Record<string, unknown>) => string;
    selectedCurrency: DisplayCurrency;
    animConfig: PricelistAnimationConfig;
    allExpanded: boolean;
}) {
    const sentinelRef = useRef<HTMLDivElement>(null);
    const [isVisible, setIsVisible] = useState(false);
    const [categoryExpanded, setCategoryExpanded] = useState(false);
    const [userToggled, setUserToggled] = useState(false);

    // Sync with allExpanded unless user manually toggled
    useEffect(() => {
        if (!userToggled) {
            setCategoryExpanded(allExpanded);
        }
    }, [allExpanded, userToggled]);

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
            {/* Warm beige card panel */}
            <div className="relative overflow-hidden rounded-2xl border border-[#775262]/20 bg-[#faf8f5] shadow-[0_2px_16px_-6px_rgba(0,0,0,0.06)]">
                <div className="relative z-10 p-10 lg:p-12">
                    {/* Category header — clickable to expand/collapse */}
                    <button
                        type="button"
                        onClick={() => {
                            setUserToggled(true);
                            setCategoryExpanded((p) => !p);
                        }}
                        className={`w-full flex items-center justify-between ${categoryExpanded ? 'mb-10 pb-7 border-b border-[#775262]/25' : 'pb-0'} text-left cursor-pointer transition-all duration-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#3F212E]/15 rounded-lg -mx-2 px-2`}
                        aria-expanded={categoryExpanded}
                    >
                        <div className="flex items-center gap-3.5 min-w-0 mr-4">
                            {cat.iconUrl && (
                                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-[#e8e0d8] bg-[#f5ede4] shadow-sm">
                                    <Image
                                        src={cat.iconUrl}
                                        alt=""
                                        width={28}
                                        height={28}
                                        className="h-7 w-7 object-contain"
                                    />
                                </div>
                            )}
                            <motion.div
                                animate={{ rotate: categoryExpanded ? 90 : 0 }}
                                transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
                                className="shrink-0"
                            >
                                <ChevronRight className="w-6 h-6 text-[#5B3B4A]" />
                            </motion.div>
                            <h3 className="text-3xl lg:text-4xl font-bold tracking-wide text-[#3F212E]">
                                {cat.category}
                            </h3>
                        </div>
                        {animConfig.showDecorativeLines && (
                            <div className="flex-1 h-px relative overflow-hidden ml-6 hidden sm:block">
                                <div className="absolute inset-0 bg-[#775262]/20" />
                            </div>
                        )}
                        <div className="flex items-center gap-2 ml-6 shrink-0">
                            <span className="rounded-full bg-[#f0e8df] px-3 py-1 text-xs font-medium uppercase tracking-[0.15em] text-[#866877]">
                                {cat.procedures.length}
                            </span>
                            <div className="w-2 h-2 rounded-full bg-[#775262]/35 group-hover:bg-[#775262]/50 transition-colors duration-300" />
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
                    <div className="absolute bottom-0 inset-x-0 h-px bg-gradient-to-r from-transparent via-[#775262]/30 to-transparent" />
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
    const [hasHydrated, setHasHydrated] = useState(false);
    const [selectedCurrency, setSelectedCurrency] = useState<DisplayCurrency>('PLN');
    const [procedureCategories, setProcedureCategories] = useState<DbProcedureCategory[]>([]);
    const [searchQuery, setSearchQuery] = useState('');
    const [allExpanded, setAllExpanded] = useState(false);
    const [selectedDoctorId, setSelectedDoctorId] = useState<number | null>(null);
    const deferredSearchQuery = useDeferredValue(searchQuery);
    const activeLang = (i18n.resolvedLanguage || i18n.language || 'pl').split('-')[0];

    // Adaptive performance system — GPU detection + FPS monitoring
    const animConfig = usePricelistAnimations();

    const {
        data: prices,
        meta: priceListMeta,
        loading,
        error,
    } = usePriceList(selectedCurrency, undefined, deferredSearchQuery.trim() || undefined);
    const { doctors: pricingDoctors, loading: doctorsLoading } = usePricingDoctors();

    useEffect(() => {
        setHasHydrated(true);
    }, []);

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
                    toValidCurrency(
                        apiCurrency ?? storedCurrency ?? detectPreferredCurrencyFromBrowser()
                    )
                );
            } catch (err) {
                logger.warn('Failed to load preferred currency', { error: err });
                setSelectedCurrency(
                    toValidCurrency(storedCurrency ?? detectPreferredCurrencyFromBrowser())
                );
            }
        };
        void loadPreference();
    }, []);

    useEffect(() => {
        let isCancelled = false;

        const loadProcedureCategories = async () => {
            try {
                const response = await adminApi.getProcedureCategories(true);
                if (!isCancelled) {
                    setProcedureCategories(response.data ?? []);
                }
            } catch (err) {
                logger.warn('Failed to load procedure category visuals for price list', {
                    error: err,
                });
            }
        };

        void loadProcedureCategories();

        return () => {
            isCancelled = true;
        };
    }, []);

    const handleCurrencyChange = useCallback(async (currency: DisplayCurrency) => {
        const normalized = toValidCurrency(currency);
        setSelectedCurrency(normalized);
        if (typeof window !== 'undefined') {
            window.localStorage.setItem(PREFERRED_CURRENCY_KEY, normalized);
        }
        try {
            await apiService.updateCurrencyPreference(normalized);
        } catch (err) {
            logger.warn('Failed to persist currency preference', {
                error: err,
                selectedCurrency: normalized,
            });
        }
    }, []);

    /* ---- build unified data model ---- */
    const unifiedCategories = useMemo<UnifiedCategory[]>(() => {
        if (!prices || prices.length === 0) return [];
        return prices.map((cat) => ({
            category: cat.category,
            iconUrl: findProcedureCategoryVisual(cat.category, procedureCategories)?.iconUrl,
            procedures: groupDuplicateProcedures(cat.items, pricingDoctors),
        }));
    }, [prices, pricingDoctors, procedureCategories]);

    /* ---- doctor filter ---- */
    const filteredCategories = useMemo<UnifiedCategory[]>(() => {
        if (selectedDoctorId === null) return unifiedCategories;
        return unifiedCategories
            .map((cat) => ({
                ...cat,
                procedures: cat.procedures.filter((proc) =>
                    proc.doctorPrices.some((dp) => dp.staffId === selectedDoctorId)
                ),
            }))
            .filter((cat) => cat.procedures.length > 0);
    }, [unifiedCategories, selectedDoctorId]);

    const totalProcedures = useMemo(
        () => filteredCategories.reduce((sum, c) => sum + c.procedures.length, 0),
        [filteredCategories]
    );

    const usingFallbackCurrency =
        selectedCurrency !== 'PLN' && (priceListMeta?.fallbackApplied ?? false);

    const rateSourceLabel = useMemo(() => {
        if (selectedCurrency === 'PLN') {
            return null;
        }

        if (!priceListMeta?.rateSource) {
            return t('pricing.rateSourceUnavailable');
        }

        const dateSuffix = priceListMeta.ratesFetchedAt
            ? ` ${priceListMeta.ratesFetchedAt.slice(0, 10)}`
            : '';

        return `${priceListMeta.rateSource}${dateSuffix}`;
    }, [selectedCurrency, priceListMeta, t]);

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

    if (!hasHydrated) {
        return (
            <section id="unified-price-list" className="py-6 bg-transparent relative" aria-busy>
                <div className="max-w-[1600px] mx-auto px-4 sm:px-12 lg:px-20 xl:px-32">
                    <div className="text-center py-16">
                        <div className="inline-flex items-center justify-center">
                            <div className="relative">
                                <div className="w-12 h-12 border-2 border-[#3F212E]/15 border-t-[#3F212E]/60 rounded-full animate-spin" />
                                <div className="absolute inset-0 w-12 h-12 border-2 border-transparent border-t-[#3F212E]/10 rounded-full animate-spinner-reverse" />
                            </div>
                        </div>
                    </div>
                </div>
            </section>
        );
    }

    return (
        <section id="unified-price-list" className="py-6 bg-transparent relative">
            <div className="max-w-[1600px] mx-auto px-4 sm:px-12 lg:px-20 xl:px-32">
                {/* ─── Intro & Mission Section ─── */}
                <section
                    data-bp="pricing-intro"
                    className="relative pt-12 pb-16 overflow-visible bg-transparent"
                >
                    <SectionIntroBackground pageKey="price-list" />
                    <SectionIntroPanel
                        title={
                            <span
                                style={{
                                    background:
                                        'linear-gradient(140deg, rgb(174, 145, 157) 0%, rgb(174, 145, 159) 14%, rgb(151, 124, 137) 28%, rgb(143, 116, 129) 42%, rgb(134, 104, 119) 58%, rgb(119, 82, 98) 74%, rgb(91, 59, 74) 88%, rgb(63, 33, 46) 100%)',
                                    WebkitBackgroundClip: 'text',
                                    WebkitTextFillColor: 'transparent',
                                    backgroundClip: 'text',
                                }}
                            >
                                {`${t('pricing.title')} ${t('pricing.titleHighlight')}`}
                            </span>
                        }
                    />
                </section>

                <div className={PRICELIST_CONTENT_SHELL_CLASS}>
                    {/* ─── Controls row ─── */}
                    <div className="mb-8 mt-20 flex flex-col gap-4">
                        {/* Search bar – full width to match price list */}
                        <div className="group/controls relative min-w-0 w-full overflow-hidden rounded-2xl border border-[#775262]/20 bg-[#faf8f5] px-6 py-5 shadow-[0_2px_12px_-4px_rgba(0,0,0,0.04)]">
                            <ProcedureSearchBar
                                value={searchQuery}
                                onChange={setSearchQuery}
                                className="w-full"
                            />
                        </div>

                        {/* Currency selector + Expand all – compact row */}
                        <div className="flex items-end gap-3">
                            {/* Currency selector – compact */}
                            <div className="relative w-[160px] shrink-0">
                                <CurrencySelector
                                    value={selectedCurrency}
                                    onChange={handleCurrencyChange}
                                    loading={loading}
                                    label={t('pricing.currencyLabel')}
                                    searchable={true}
                                />
                            </div>

                            {/* Expand / Collapse all */}
                            <button
                                type="button"
                                onClick={() => setAllExpanded((p) => !p)}
                                className="flex items-center gap-2 rounded-xl border border-[#775262]/20 bg-[#faf8f5] px-4 py-3 text-sm font-medium text-[#5B3B4A] shadow-[0_2px_12px_-4px_rgba(0,0,0,0.04)] transition-all duration-200 hover:bg-[#f0e8df] hover:border-[#775262]/30 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#3F212E]/15"
                                aria-label={
                                    allExpanded
                                        ? t('pricing.collapseAll', 'Collapse all')
                                        : t('pricing.expandAll', 'Expand all')
                                }
                            >
                                <ListCollapse
                                    className={`w-4 h-4 transition-transform duration-200 ${allExpanded ? 'rotate-180' : ''}`}
                                />
                                <span>
                                    {allExpanded
                                        ? t('pricing.collapseAll', 'Collapse all')
                                        : t('pricing.expandAll', 'Expand all')}
                                </span>
                            </button>

                            {/* Filter by doctor */}
                            <DoctorFilterDropdown
                                doctors={pricingDoctors}
                                selectedDoctorId={selectedDoctorId}
                                onSelect={setSelectedDoctorId}
                                t={t}
                            />
                        </div>
                    </div>

                    {/* Rate source (when non-PLN currency selected) */}
                    {selectedCurrency !== 'PLN' && (
                        <div className="mb-6 text-center text-sm text-[#866877]">
                            {t('pricing.rateSource', {
                                source: rateSourceLabel ?? t('pricing.rateSourceUnavailable'),
                            })}
                        </div>
                    )}

                    {usingFallbackCurrency && (
                        <div className="mb-6 text-center text-sm text-[#866877]">
                            {t('pricing.currencyFallbackNotice')}
                        </div>
                    )}

                    {/* Loading */}
                    {isLoading && (
                        <div className="py-16 text-center">
                            <motion.div
                                className="inline-flex items-center justify-center"
                                initial={{ opacity: 0, scale: 0.8 }}
                                animate={{ opacity: 1, scale: 1 }}
                                transition={{ duration: 0.5 }}
                            >
                                <div className="relative">
                                    <div className="h-12 w-12 animate-spin rounded-full border-2 border-[#3F212E]/15 border-t-[#3F212E]/60" />
                                    <div className="absolute inset-0 h-12 w-12 animate-spinner-reverse rounded-full border-2 border-transparent border-t-[#3F212E]/10" />
                                </div>
                            </motion.div>
                        </div>
                    )}

                    {/* Error */}
                    {error && (
                        <div className="py-16 text-center">
                            <div className="inline-block rounded-2xl border border-red-200 bg-red-50 px-6 py-4 text-red-600">
                                {error}
                            </div>
                        </div>
                    )}

                    {/* Empty */}
                    {!isLoading &&
                        !error &&
                        totalProcedures === 0 &&
                        searchQuery.trim().length === 0 &&
                        selectedDoctorId === null && (
                            <div className="rounded-2xl border border-[#775262]/20 bg-[#faf8f5] px-8 py-12 text-center shadow-sm">
                                <p className="text-lg font-light text-[#866877]">
                                    {t('pricing.emptyState')}
                                </p>
                            </div>
                        )}

                    {/* No results (search or doctor filter active) */}
                    {!isLoading &&
                        !error &&
                        totalProcedures === 0 &&
                        (searchQuery.trim().length > 0 || selectedDoctorId !== null) && (
                            <div className="rounded-2xl border border-[#775262]/20 bg-[#faf8f5] px-8 py-12 text-center shadow-sm">
                                <Search className="mx-auto mb-3 h-8 w-8 text-[#866877]" />
                                <p className="text-lg font-light text-[#866877]">
                                    {t(
                                        'pricing.noSearchResults',
                                        'No procedures match your search.'
                                    )}
                                </p>
                                <button
                                    type="button"
                                    onClick={() => {
                                        setSearchQuery('');
                                        setSelectedDoctorId(null);
                                    }}
                                    className="mt-4 text-sm text-[#866877] underline underline-offset-2 transition-colors duration-150 hover:text-[#3F212E]"
                                >
                                    {t('pricing.clearFilters', 'Clear filters')}
                                </button>
                            </div>
                        )}

                    {/* ─── Category cards ─── */}
                    <div className="space-y-10">
                        {filteredCategories.map((cat, catIdx) => (
                            <LazyCategoryCard
                                key={cat.category}
                                cat={cat}
                                catIdx={catIdx}
                                pricingDoctors={pricingDoctors}
                                t={t}
                                selectedCurrency={selectedCurrency}
                                animConfig={animConfig}
                                allExpanded={allExpanded}
                            />
                        ))}
                    </div>
                </div>

                {/* Disclaimer */}
                {!isLoading && totalProcedures > 0 && (
                    <motion.p
                        className="mt-12 text-center text-sm text-[#866877]"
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
