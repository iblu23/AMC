'use client';

import {
    type ReactNode,
    useCallback,
    useDeferredValue,
    useEffect,
    useMemo,
    useRef,
    useState,
} from 'react';
import { useTranslation } from 'react-i18next';
import { motion, AnimatePresence } from 'framer-motion';
import Image from 'next/image';
import { useSuspensePriceList } from '../hooks/useApi';
import { useSuspensePricingDoctors } from '../hooks/useDoctorPricing';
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
import { SkeletonBox } from '@/components/SkeletonLoader';
import { markComponentReveal, markComponentSkeleton } from '@/lib/performance/perceivedTimingMarks';

// ─────────────────────────────────────────────
// Design tokens (project palette)
// ─────────────────────────────────────────────
// (174,145,157) #AE919D — light muted pink
// (134,104,119) #866877 — dusty mauve
// (119, 82, 98) #775262 — darker mauve
// (174,145,159) #AE919F — very similar light pink
// ( 63, 33, 46) #3F212E — deep plum
// ( 91, 59, 74) #5B3B4A — medium plum
// (151,124,137) #977C89 — soft rose
// (143,116,129) #8F7481 — grayish pink
// Neutrals: #FAF8F5 off-white warm · #F5EDE4 warm beige · #F0E8DF deeper beige

const PREFERRED_CURRENCY_KEY = 'amc-preferred-currency';
const PRICELIST_CONTENT_SHELL_CLASS = 'mx-auto w-full max-w-[1120px]';

const procedureDisplayFontFamily = "'Proxima Nova', var(--font-body), sans-serif";
const procedureAndCategoryNameFontFamily =
    "var(--font-josefin-sans), 'Josefin Sans', 'Proxima Nova', var(--font-body), sans-serif";
const pricingMonoFontFamily =
    "var(--font-montserrat), 'Montserrat', var(--font-ibm-plex-mono), ui-monospace, SFMono-Regular, Menlo, monospace";

function toValidCurrency(currency: DisplayCurrency | null | undefined): DisplayCurrency {
    if (currency && typeof currency === 'string' && currency.length === 3) return currency;
    return 'PLN';
}

/* ------------------------------------------------------------------ */
/*  Types                                                               */
/* ------------------------------------------------------------------ */

interface UnifiedCategory {
    category: string;
    iconUrl?: string;
    procedures: UnifiedProcedureRow[];
}

interface UnifiedSubcategoryGroup {
    key: string;
    label: string;
    procedures: UnifiedProcedureRow[];
    isFallback: boolean;
}

function groupProceduresBySubcategory(procedures: UnifiedProcedureRow[]): UnifiedSubcategoryGroup[] {
    const groups = new Map<string, UnifiedSubcategoryGroup>();
    const fallbackKey = '__uncategorized__';

    for (const procedure of procedures) {
        const normalizedLabel = procedure.subcategory?.trim() ?? '';
        const isFallback = normalizedLabel.length === 0;
        const key = isFallback ? fallbackKey : normalizedLabel.toLocaleLowerCase('pl-PL');
        const label = isFallback ? 'Pozostałe zabiegi' : normalizedLabel;

        const existing = groups.get(key);
        if (existing) {
            existing.procedures.push(procedure);
            continue;
        }

        groups.set(key, {
            key,
            label,
            procedures: [procedure],
            isFallback,
        });
    }

    return [...groups.values()].sort((left, right) => {
        if (left.isFallback !== right.isFallback) {
            return left.isFallback ? 1 : -1;
        }
        return left.label.localeCompare(right.label, 'pl', { sensitivity: 'base' });
    });
}

/* ------------------------------------------------------------------ */
/*  Shared CSS injected once into <head>                               */
/* ------------------------------------------------------------------ */

const STYLE_TAG_ID = 'amc-pricelist-styles';

function injectStyles() {
    if (typeof document === 'undefined') return;
    if (document.getElementById(STYLE_TAG_ID)) return;
    const el = document.createElement('style');
    el.id = STYLE_TAG_ID;
    el.textContent = `
        /* Noise grain overlay ─ subtle luxury texture */
        @keyframes grain { 0%,100%{transform:translate(0,0)} 10%{transform:translate(-2%,-3%)} 30%{transform:translate(3%,2%)} 50%{transform:translate(-1%,4%)} 70%{transform:translate(2%,-2%)} 90%{transform:translate(-3%,1%)} }
        .amc-grain { transform: translateZ(0); }
        .amc-grain::after { content:''; position:absolute; inset:-50%; width:200%; height:200%; background-image:url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='0.04'/%3E%3C/svg%3E"); pointer-events:none; opacity:.5; animation:grain 8s steps(1) infinite; }
        /* Dotted price connector */
        .amc-connector { flex:1; min-width:24px; height:1px; background-image:repeating-linear-gradient(90deg,rgba(119,82,98,0.25) 0,rgba(119,82,98,0.25) 4px,transparent 4px,transparent 10px); }
        /* Price shimmer on hover */
        .amc-price-shimmer { background: linear-gradient(135deg,#3F212E 0%,#775262 50%,#3F212E 100%); background-size:200% auto; -webkit-background-clip:text; -webkit-text-fill-color:transparent; background-clip:text; transition:background-position .4s ease; }
        .group/proc:hover .amc-price-shimmer { background-position:right center; }
        /* Separator shimmer */
        .amc-sep { height:1px; background:linear-gradient(90deg,transparent 0%,rgba(119,82,98,0.22) 20%,rgba(174,145,157,0.35) 50%,rgba(119,82,98,0.22) 80%,transparent 100%); }
        /* Glass card */
        .amc-glass { backdrop-filter:blur(12px) saturate(160%); -webkit-backdrop-filter:blur(12px) saturate(160%); }
        /* Pill */
        .amc-pill { background:linear-gradient(135deg,rgba(240,232,223,0.9) 0%,rgba(245,237,228,0.7) 100%); border:1px solid rgba(119,82,98,0.18); }
        /* Category gradient header band */
        .amc-cat-band { background:linear-gradient(135deg,rgba(63,33,46,0.04) 0%,rgba(119,82,98,0.06) 40%,rgba(174,145,157,0.08) 100%); }
        /* Scrollbar */
        .amc-scroll::-webkit-scrollbar{width:4px} .amc-scroll::-webkit-scrollbar-track{background:transparent} .amc-scroll::-webkit-scrollbar-thumb{background:rgba(119,82,98,0.3);border-radius:99px}
    `;
    document.head.appendChild(el);
}

/* ------------------------------------------------------------------ */
/*  Sub-components                                                      */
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
                className="rounded-full overflow-hidden shrink-0"
                style={{
                    width: size,
                    height: size,
                    boxShadow: '0 0 0 2px rgba(174,145,157,0.35), 0 0 0 1px rgba(119,82,98,0.15)',
                }}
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
            className="rounded-full flex items-center justify-center shrink-0"
            style={{
                width: size,
                height: size,
                background: 'linear-gradient(135deg,#f5ede4 0%,#efe4da 100%)',
                boxShadow: '0 0 0 1.5px rgba(119,82,98,0.18)',
            }}
        >
            <User className="text-[#775262]" style={{ width: size * 0.48, height: size * 0.48 }} />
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
        <div
            className="relative grid gap-3 px-3.5 py-3.5 transition-all duration-200 group/drow sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center sm:gap-4 sm:px-5"
            style={{ background: 'transparent' }}
        >
            {/* Hover background */}
            <div
                className="pointer-events-none absolute inset-0 opacity-0 group-hover/drow:opacity-100 transition-opacity duration-300"
                style={{
                    background:
                        'linear-gradient(90deg,rgba(240,232,223,0.55) 0%,rgba(245,237,228,0.3) 100%)',
                }}
            />
            <div className="relative flex items-start gap-3 min-w-0 flex-1 sm:gap-3.5">
                <DoctorAvatar name={displayName} imageUrl={doctor?.image_url} size={37} />
                <div className="min-w-0 space-y-1">
                    <span
                        className="text-[14px] sm:text-[16px] font-semibold text-[#3F212E] block truncate tracking-[-0.01em]"
                        style={{ fontFamily: procedureDisplayFontFamily }}
                    >
                        {displayName}
                    </span>
                    {doctor?.title && (
                        <span
                            className="text-xs text-[#5B3B4A] block truncate font-medium tracking-wide"
                            style={{ fontFamily: procedureDisplayFontFamily }}
                        >
                            {doctor.title}
                        </span>
                    )}
                </div>
            </div>
            <div className="relative flex items-center justify-between gap-3 pl-[49px] sm:justify-end sm:pl-0">
                <div className="amc-connector hidden sm:block sm:w-16 lg:w-24" />
                <div
                    className="inline-flex min-h-[48px] items-center justify-center rounded-full px-4 py-2.5 sm:px-5"
                    style={{
                        background:
                            'linear-gradient(135deg,rgba(255,253,250,0.95) 0%,rgba(245,237,228,0.82) 100%)',
                        border: '1px solid rgba(119,82,98,0.16)',
                        boxShadow:
                            'inset 0 1px 0 rgba(255,255,255,0.75), 0 4px 12px rgba(63,33,46,0.06)',
                    }}
                >
                    <span
                        className="text-base sm:text-lg font-bold text-[#3F212E] tracking-wide"
                        style={{
                            fontFamily: pricingMonoFontFamily,
                            fontVariantNumeric: 'tabular-nums',
                            fontFeatureSettings: '"tnum" 1',
                        }}
                    >
                        {customDisplayPrice ?? dp.formattedPrice}
                    </span>
                </div>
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
            if (containerRef.current && !containerRef.current.contains(e.target as Node))
                setOpen(false);
        }
        if (open) document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, [open]);

    const selectedDoctor = doctors.find((d) => d.id === selectedDoctorId);
    const label = selectedDoctor ? selectedDoctor.name : t('pricing.allDoctors', 'All doctors');

    return (
        <div ref={containerRef} className="relative z-50 w-full sm:w-auto">
            <button
                type="button"
                onClick={() => setOpen((p) => !p)}
                className="flex w-full items-center justify-between gap-2.5 rounded-xl px-4 py-2.5 text-[13px] font-semibold text-[#5B3B4A] transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#775262]/30 max-w-full sm:max-w-[260px] tracking-wide min-h-[44px]"
                style={ctrlBtnInlineStyle}
                aria-expanded={open}
                aria-haspopup="listbox"
            >
                <User className="w-3.5 h-3.5 shrink-0 text-[#775262]" />
                <span className="truncate">{label}</span>
                <ChevronDown
                    className={`w-3.5 h-3.5 shrink-0 transition-transform duration-200 text-[#977C89] ${open ? 'rotate-180' : ''}`}
                />
            </button>

            <AnimatePresence>
                {open && (
                    <motion.div
                        initial={{ opacity: 0, y: -6, scale: 0.97 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: -6, scale: 0.97 }}
                        transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                        role="listbox"
                        aria-label={t('pricing.filterByDoctor', 'Filter by doctor')}
                        className="absolute left-0 sm:left-0 right-0 sm:right-auto top-full z-50 mt-2 w-auto sm:w-72 max-h-72 overflow-y-auto rounded-2xl py-1.5 amc-glass amc-scroll"
                        style={{
                            background: 'rgba(250,248,245,0.92)',
                            border: '1px solid rgba(174,145,157,0.3)',
                            boxShadow:
                                '0 16px 40px -8px rgba(63,33,46,0.18), 0 4px 12px -4px rgba(63,33,46,0.08), inset 0 1px 0 rgba(255,255,255,0.7)',
                        }}
                    >
                        <button
                            type="button"
                            role="option"
                            aria-selected={selectedDoctorId === null}
                            onClick={() => {
                                onSelect(null);
                                setOpen(false);
                            }}
                            className={`w-full flex items-center gap-3 px-4 py-2.5 text-sm transition-all duration-150 rounded-xl mx-1 ${selectedDoctorId === null ? 'font-bold text-[#3F212E]' : 'text-[#5B3B4A] hover:text-[#3F212E]'}`}
                            style={
                                selectedDoctorId === null
                                    ? {
                                          background:
                                              'linear-gradient(90deg,rgba(240,232,223,0.9) 0%,rgba(245,237,228,0.6) 100%)',
                                      }
                                    : {}
                            }
                        >
                            <div
                                className="w-7 h-7 rounded-full flex items-center justify-center shrink-0"
                                style={{
                                    background: 'linear-gradient(135deg,#f0e8df 0%,#ebe0d5 100%)',
                                    boxShadow: '0 0 0 1px rgba(119,82,98,0.15)',
                                }}
                            >
                                <User className="w-3.5 h-3.5 text-[#775262]" />
                            </div>
                            <span>{t('pricing.allDoctors', 'All doctors')}</span>
                        </button>

                        <div className="amc-sep mx-3 my-1.5" />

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
                                className={`w-full flex items-center gap-3 px-4 py-2.5 text-sm transition-all duration-150 ${doctor.id === selectedDoctorId ? 'font-bold text-[#3F212E]' : 'text-[#3F212E] hover:text-[#3F212E]'}`}
                                style={
                                    doctor.id === selectedDoctorId
                                        ? {
                                              background:
                                                  'linear-gradient(90deg,rgba(240,232,223,0.9) 0%,rgba(245,237,228,0.6) 100%)',
                                          }
                                        : {}
                                }
                            >
                                <DoctorAvatar
                                    name={doctor.name}
                                    imageUrl={doctor.image_url}
                                    size={28}
                                />
                                <div className="min-w-0 text-left">
                                    <span className="block truncate text-[#3F212E]">
                                        {doctor.name}
                                    </span>
                                    {doctor.title && (
                                        <span className="block text-xs text-[#8F7481] truncate mt-0.5">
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

/* ------------------------------------------------------------------ */
/*  Procedure Row                                                       */
/* ------------------------------------------------------------------ */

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
    const doctorKeyFor = (dp: DoctorPrice, index: number) => {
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
    const secondaryPriceLabel = hasPriceRange
        ? `${t('unifiedPricing.range', 'Range')} ${rangeDisplayPrice}`
        : procedure.exactPrice != null
          ? formatCurrencyValue(procedure.exactPrice, selectedCurrency)
          : hasMultipleDoctors
            ? t('unifiedPricing.variesByDoctor', 'Varies by physician')
            : null;
    const entrance = animConfig.procedureEntrance(catIndex, procIndex);

    return (
        <motion.div
            {...entrance}
            className="group/proc relative"
            style={animConfig.gpuStyle}
            whileHover={animConfig.procedureHover}
        >
            {/* Row container */}
            <div className="relative flex items-start gap-2 sm:gap-3">
                {/* Expand chevron */}
                {hasExpandableContent ? (
                    <button
                        type="button"
                        onClick={() => setExpanded((p) => !p)}
                        className="shrink-0 mt-4 flex h-9 w-9 items-center justify-center rounded-xl transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#775262]/30 sm:h-8 sm:w-8"
                        style={{ color: expanded ? '#775262' : '#AE919D' }}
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
                            <ChevronRight className="w-4 h-4" />
                        </motion.div>
                    </button>
                ) : (
                    <div className="shrink-0 mt-4 w-9 sm:w-8" aria-hidden />
                )}

                {/* Procedure content */}
                <div
                    className="relative min-w-0 flex-1 overflow-hidden rounded-[1.75rem] border px-3.5 py-4 text-left transition-all duration-300 sm:px-5 sm:py-5 lg:px-6"
                    style={{
                        background: expanded
                            ? 'linear-gradient(145deg,rgba(250,248,245,0.92) 0%,rgba(245,237,228,0.74) 100%)'
                            : 'linear-gradient(145deg,rgba(255,253,250,0.78) 0%,rgba(250,248,245,0.58) 100%)',
                        borderColor: expanded ? 'rgba(119,82,98,0.18)' : 'rgba(174,145,157,0.22)',
                        boxShadow: expanded
                            ? '0 8px 24px -12px rgba(63,33,46,0.14), inset 0 1px 0 rgba(255,255,255,0.74)'
                            : '0 4px 16px -12px rgba(63,33,46,0.10), inset 0 1px 0 rgba(255,255,255,0.62)',
                    }}
                    aria-label={`${procedure.name} — ${primaryDisplayPrice}`}
                >
                    {/* Hover wash */}
                    <div
                        className="absolute inset-0 rounded-[1.75rem] opacity-0 group-hover/proc:opacity-100 transition-opacity duration-300 pointer-events-none"
                        style={{
                            background:
                                'linear-gradient(110deg,rgba(250,248,245,0.7) 0%,rgba(240,232,223,0.45) 50%,rgba(245,237,228,0.3) 100%)',
                        }}
                    />

                    <div className="relative z-10 grid gap-4 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-start lg:gap-6">
                        <div className="min-w-0">
                            <span
                                className="inline-flex rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-[0.18em] text-[#866877]"
                                style={{
                                    background: 'rgba(174,145,157,0.14)',
                                    border: '1px solid rgba(119,82,98,0.14)',
                                }}
                            >
                                {t('unifiedPricing.procedureLabel', 'Procedure')}
                            </span>

                            <span
                                className="mt-3 block text-[1.02rem] font-extrabold leading-snug tracking-[-0.02em] text-[#3F212E] min-[390px]:text-[1.08rem] sm:text-[1.2rem] lg:text-[1.32rem]"
                                style={{ fontFamily: procedureAndCategoryNameFontFamily }}
                            >
                                {procedure.name}
                            </span>

                            {(subcategory || procedure.durationMinutes || duplicateDetected) && (
                                <div className="mt-2 flex flex-wrap items-center gap-2">
                                    {subcategory && (
                                        <span
                                            className="inline-flex amc-pill rounded-full px-3 py-0.5 text-[11px] font-semibold tracking-[0.1em] uppercase text-[#866877]"
                                            style={{
                                                fontFamily: procedureAndCategoryNameFontFamily,
                                            }}
                                        >
                                            {subcategory}
                                        </span>
                                    )}
                                    {procedure.durationMinutes && (
                                        <span
                                            className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[12px] text-[#3F212E] font-medium"
                                            style={{
                                                fontFamily: procedureDisplayFontFamily,
                                                background: 'rgba(255,253,250,0.78)',
                                                border: '1px solid rgba(174,145,157,0.2)',
                                            }}
                                        >
                                            <Clock className="w-3 h-3" />
                                            {procedure.durationMinutes} min
                                        </span>
                                    )}
                                    {duplicateDetected && (
                                        <span
                                            className="inline-flex rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-[0.16em] text-[#866877]"
                                            style={{
                                                background: 'rgba(240,232,223,0.8)',
                                                border: '1px solid rgba(119,82,98,0.14)',
                                            }}
                                        >
                                            {t('unifiedPricing.comparePrices', 'Compare prices')}
                                        </span>
                                    )}
                                </div>
                            )}

                            {shortDescription && (
                                <p
                                    className="mt-3 max-w-3xl text-[13px] leading-relaxed text-[#5B3B4A] sm:text-[14px]"
                                    style={{ fontFamily: procedureDisplayFontFamily }}
                                >
                                    {shortDescription}
                                </p>
                            )}

                            {namedDoctors.length > 0 && (
                                <div className="mt-4 flex flex-wrap items-center gap-2.5">
                                    <div className="flex -space-x-2">
                                        {namedDoctors.slice(0, 3).map((dp, idx) => {
                                            const d = allDoctors.find(
                                                (doc) => doc.id === dp.staffId
                                            );
                                            return (
                                                <DoctorAvatar
                                                    key={doctorKeyFor(dp, idx)}
                                                    name={dp.staffName}
                                                    imageUrl={d?.image_url}
                                                    size={24}
                                                />
                                            );
                                        })}
                                        {namedDoctors.length > 3 && (
                                            <div
                                                className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[10px] font-bold text-[#866877]"
                                                style={{
                                                    background:
                                                        'linear-gradient(135deg,#f0e8df 0%,#ebe0d5 100%)',
                                                    boxShadow: '0 0 0 2px rgba(174,145,157,0.3)',
                                                }}
                                            >
                                                +{namedDoctors.length - 3}
                                            </div>
                                        )}
                                    </div>
                                    <span
                                        className="text-[13px] text-[#3F212E] font-medium"
                                        style={{ fontFamily: procedureDisplayFontFamily }}
                                    >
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

                        <div className="relative z-10 w-full max-w-[172px] justify-self-end min-[390px]:max-w-[188px] sm:max-w-[220px] lg:w-[220px] lg:max-w-[220px]">
                            <div
                                className="rounded-[1.4rem] px-3.5 py-3.5 min-[390px]:px-4 min-[390px]:py-4 sm:px-5"
                                style={{
                                    background:
                                        'linear-gradient(145deg,rgba(255,253,250,0.96) 0%,rgba(245,237,228,0.82) 100%)',
                                    border: '1px solid rgba(119,82,98,0.15)',
                                    boxShadow:
                                        'inset 0 1px 0 rgba(255,255,255,0.82), 0 10px 20px -16px rgba(63,33,46,0.24)',
                                }}
                            >
                                <span className="block text-[10px] font-bold uppercase tracking-[0.22em] text-[#866877]">
                                    {hasMultipleDoctors
                                        ? t('unifiedPricing.from', 'From')
                                        : t('unifiedPricing.priceLabel', 'Price')}
                                </span>
                                <div className="mt-2 flex items-end gap-2">
                                    <span
                                        className="amc-price-shimmer text-[1.08rem] font-black tracking-wide min-[390px]:text-xl sm:text-2xl"
                                        style={{
                                            fontFamily: pricingMonoFontFamily,
                                            fontVariantNumeric: 'tabular-nums',
                                            fontFeatureSettings: '"tnum" 1, "liga" 1',
                                        }}
                                    >
                                        {primaryDisplayPrice}
                                    </span>
                                </div>
                                {secondaryPriceLabel && (
                                    <span
                                        className="mt-2 block text-[10px] text-[#977C89] font-medium min-[390px]:text-[11px]"
                                        style={{
                                            fontFamily: pricingMonoFontFamily,
                                            fontVariantNumeric: 'tabular-nums',
                                        }}
                                    >
                                        {secondaryPriceLabel}
                                    </span>
                                )}
                                {hasExpandableContent && (
                                    <button
                                        type="button"
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            setExpanded((p) => !p);
                                        }}
                                        className="mt-4 inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-[0.18em] text-[#775262] transition-colors hover:text-[#5B3B4A]"
                                    >
                                        {expanded
                                            ? t('unifiedPricing.hidePrices', 'Hide details')
                                            : hasMultipleDoctors
                                              ? t('unifiedPricing.comparePrices', 'Compare prices')
                                              : t('unifiedPricing.viewDetails', 'View details')}
                                        <ChevronDown
                                            className={`h-3 w-3 transition-transform duration-200 ${expanded ? 'rotate-180' : ''}`}
                                        />
                                    </button>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Expanded details panel */}
            <AnimatePresence>
                {expanded && hasExpandableContent && (
                    <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={animConfig.expandTransition}
                        className="overflow-hidden"
                    >
                        <div
                            className="ml-1 sm:ml-8 mr-1 mb-4 mt-1 rounded-2xl overflow-hidden amc-glass relative"
                            style={{
                                background:
                                    'linear-gradient(145deg,rgba(250,248,245,0.85) 0%,rgba(245,237,228,0.75) 100%)',
                                border: '1px solid rgba(174,145,157,0.28)',
                                boxShadow:
                                    '0 4px 20px -6px rgba(63,33,46,0.10), inset 0 1px 0 rgba(255,255,255,0.65)',
                            }}
                        >
                            {/* Description section */}
                            {description && (
                                <div
                                    className="px-4 py-4 sm:px-6 sm:py-5"
                                    style={{ borderBottom: '1px solid rgba(174,145,157,0.2)' }}
                                >
                                    <span
                                        className="mb-2 block text-[11px] font-bold uppercase tracking-[0.22em] text-[#866877]"
                                        style={{ fontFamily: procedureDisplayFontFamily }}
                                    >
                                        {t(
                                            'unifiedPricing.procedureOverview',
                                            'Procedure overview'
                                        )}
                                    </span>
                                    <p
                                        className="text-[13px] sm:text-[15px] leading-relaxed text-[#5B3B4A] tracking-[0.01em]"
                                        style={{ fontFamily: procedureDisplayFontFamily }}
                                    >
                                        {description}
                                    </p>
                                </div>
                            )}

                            {/* Additional info & costs */}
                            {(additionalFieldEntries.length > 0 ||
                                additionalCostEntries.length > 0) && (
                                <div
                                    className="relative px-4 py-4 sm:px-6 sm:py-5 overflow-hidden"
                                    style={{
                                        borderBottom:
                                            namedDoctors.length > 0
                                                ? '1px solid rgba(174,145,157,0.2)'
                                                : undefined,
                                    }}
                                >
                                    {/* Left accent */}
                                    <div
                                        className="absolute left-0 top-5 bottom-5 w-[3px] rounded-full"
                                        style={{
                                            background:
                                                'linear-gradient(180deg,rgba(174,145,157,0) 0%,rgba(119,82,98,0.5) 40%,rgba(119,82,98,0.5) 60%,rgba(174,145,157,0) 100%)',
                                        }}
                                    />

                                    {/* Header */}
                                    <div className="flex items-center gap-2.5 mb-4">
                                        <div
                                            className="flex items-center justify-center w-7 h-7 rounded-xl shrink-0"
                                            style={{
                                                background:
                                                    'linear-gradient(135deg,#f0e8df 0%,#ebe0d5 100%)',
                                                border: '1px solid rgba(119,82,98,0.18)',
                                                boxShadow: '0 1px 4px rgba(63,33,46,0.08)',
                                            }}
                                        >
                                            <Info className="w-3.5 h-3.5 text-[#775262]" />
                                        </div>
                                        <span
                                            className="text-[12px] font-bold uppercase tracking-[0.28em] text-[#866877]"
                                            style={{ fontFamily: procedureDisplayFontFamily }}
                                        >
                                            {t(
                                                'unifiedPricing.additionalInfo',
                                                'Additional information'
                                            )}
                                        </span>
                                        {additionalFieldEntries.length +
                                            additionalCostEntries.length >
                                            0 && (
                                            <span
                                                className="inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full text-[10px] font-bold shrink-0 text-[#866877]"
                                                style={{
                                                    background: 'rgba(174,145,157,0.2)',
                                                    border: '1px solid rgba(119,82,98,0.2)',
                                                }}
                                            >
                                                {additionalFieldEntries.length +
                                                    additionalCostEntries.length}
                                            </span>
                                        )}
                                        <div
                                            className="flex-1 h-px ml-1"
                                            style={{
                                                background:
                                                    'linear-gradient(90deg,rgba(119,82,98,0.3) 0%,transparent 100%)',
                                            }}
                                        />
                                    </div>

                                    {/* Info field rows */}
                                    {additionalFieldEntries.length > 0 && (
                                        <div className="space-y-0.5 mb-1">
                                            {additionalFieldEntries.map(([key, value], idx) => (
                                                <div
                                                    key={key}
                                                    className="flex items-center justify-between gap-4 px-3 py-3 rounded-xl transition-all duration-200 group/row"
                                                    style={
                                                        idx % 2 === 0
                                                            ? {
                                                                  background:
                                                                      'rgba(174,145,157,0.08)',
                                                              }
                                                            : {}
                                                    }
                                                >
                                                    <div className="flex items-center gap-2 min-w-0 shrink-0 max-w-[45%] sm:max-w-[55%]">
                                                        <div
                                                            className="w-1.5 h-1.5 rounded-full shrink-0"
                                                            style={{
                                                                background: 'rgba(119,82,98,0.5)',
                                                            }}
                                                        />
                                                        <span className="text-[13px] font-medium text-[#866877] tracking-wide truncate">
                                                            {key}
                                                        </span>
                                                    </div>
                                                    <div className="amc-connector mx-2 opacity-0 group-hover/row:opacity-100 transition-opacity duration-300" />
                                                    <span
                                                        className="text-[14px] font-bold text-[#3F212E] shrink-0"
                                                        style={{
                                                            fontFamily: pricingMonoFontFamily,
                                                            fontVariantNumeric: 'tabular-nums',
                                                        }}
                                                    >
                                                        {String(value).trim()}
                                                    </span>
                                                </div>
                                            ))}
                                        </div>
                                    )}

                                    {additionalFieldEntries.length > 0 &&
                                        additionalCostEntries.length > 0 && (
                                            <div className="amc-sep my-3 mx-1" />
                                        )}

                                    {/* Cost panels — glassmorphism */}
                                    {additionalCostEntries.length > 0 && (
                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                                            {additionalCostEntries.map((cost, index) => (
                                                <motion.div
                                                    key={`cost-${index}`}
                                                    initial={{ opacity: 0, y: 6 }}
                                                    animate={{ opacity: 1, y: 0 }}
                                                    transition={{
                                                        duration: 0.22,
                                                        delay: index * 0.05,
                                                    }}
                                                    className="relative group/costpanel overflow-hidden rounded-2xl cursor-default"
                                                    style={{
                                                        background: 'rgba(245,237,228,0.42)',
                                                        backdropFilter: 'blur(12px) saturate(160%)',
                                                        WebkitBackdropFilter:
                                                            'blur(12px) saturate(160%)',
                                                        border: '1px solid rgba(174,145,157,0.28)',
                                                        boxShadow:
                                                            '0 2px 8px rgba(63,33,46,0.05), inset 0 1px 0 rgba(255,255,255,0.40)',
                                                    }}
                                                    whileHover={{
                                                        y: -2,
                                                        boxShadow:
                                                            '0 6px 18px rgba(63,33,46,0.10), inset 0 1px 0 rgba(255,255,255,0.45)',
                                                    }}
                                                >
                                                    {/* Top-left glass highlight */}
                                                    <div
                                                        className="absolute inset-0 rounded-2xl pointer-events-none"
                                                        style={{
                                                            background:
                                                                'linear-gradient(135deg, rgba(255,255,255,0.20) 0%, rgba(255,255,255,0.03) 55%, transparent 100%)',
                                                        }}
                                                    />
                                                    {/* Hover border intensifier */}
                                                    <div
                                                        className="absolute inset-0 rounded-2xl pointer-events-none opacity-0 group-hover/costpanel:opacity-100 transition-opacity duration-300"
                                                        style={{
                                                            border: '1px solid rgba(119,82,98,0.36)',
                                                            background: 'rgba(119,82,98,0.025)',
                                                        }}
                                                    />
                                                    <div className="relative px-4 py-3.5 flex flex-col items-center text-center">
                                                        {/* Label */}
                                                        <div className="flex items-center justify-center gap-1.5 mb-2">
                                                            <div
                                                                className="w-1.5 h-1.5 rounded-full shrink-0"
                                                                style={{
                                                                    background:
                                                                        'rgba(119,82,98,0.50)',
                                                                }}
                                                            />
                                                            <span
                                                                className="text-[12px] font-bold uppercase tracking-[0.09em] text-[#3F212E] leading-none truncate"
                                                                style={{
                                                                    fontFamily:
                                                                        procedureDisplayFontFamily,
                                                                }}
                                                            >
                                                                {cost.label.trim()}
                                                            </span>
                                                        </div>
                                                        {/* Price */}
                                                        <span
                                                            className="block text-[16px] font-bold text-[#3F212E] leading-none"
                                                            style={{
                                                                fontFamily: pricingMonoFontFamily,
                                                                fontVariantNumeric: 'tabular-nums',
                                                            }}
                                                        >
                                                            {cost.formattedAmount}
                                                        </span>
                                                    </div>
                                                </motion.div>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            )}

                            {/* Physician pricing */}
                            {namedDoctors.length > 0 && (
                                <>
                                    <div
                                        className="px-3 py-3 sm:px-5 sm:py-3.5"
                                        style={{
                                            borderBottom: '1px solid rgba(174,145,157,0.2)',
                                            background: 'rgba(174,145,157,0.07)',
                                        }}
                                    >
                                        <div className="flex items-center gap-2.5">
                                            <div
                                                className="flex items-center justify-center w-6 h-6 rounded-lg"
                                                style={{
                                                    background:
                                                        'linear-gradient(135deg,#f0e8df 0%,#ebe0d5 100%)',
                                                    border: '1px solid rgba(119,82,98,0.18)',
                                                }}
                                            >
                                                <User className="w-3 h-3 text-[#775262]" />
                                            </div>
                                            <span
                                                className="text-[12px] font-bold uppercase tracking-[0.24em] text-[#866877]"
                                                style={{ fontFamily: procedureDisplayFontFamily }}
                                            >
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
                                    <div
                                        className="relative divide-y"
                                        style={{ '--tw-divide-opacity': 1 } as React.CSSProperties}
                                    >
                                        {namedDoctors.map((dp, idx) => (
                                            <div
                                                key={doctorKeyFor(dp, idx)}
                                                className="relative"
                                                style={{ borderColor: 'rgba(174,145,157,0.18)' }}
                                            >
                                                <DoctorPriceRow
                                                    dp={dp}
                                                    allDoctors={allDoctors}
                                                    t={t}
                                                />
                                            </div>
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
/*  Lazy Category Card                                                  */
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

    useEffect(() => {
        if (!userToggled) setCategoryExpanded(allExpanded);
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
    const subcategoryGroups = useMemo(
        () => groupProceduresBySubcategory(cat.procedures),
        [cat.procedures]
    );

    if (!isVisible) return <div ref={sentinelRef} className="min-h-[140px]" aria-hidden />;

    return (
        <motion.div
            ref={sentinelRef}
            {...entrance}
            className="relative group"
            style={animConfig.gpuStyle}
        >
            {/* Outer glow on hover */}
            <div
                className="absolute -inset-px rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none"
                style={{
                    background:
                        'linear-gradient(135deg,rgba(174,145,157,0.15) 0%,rgba(119,82,98,0.1) 50%,rgba(174,145,157,0.1) 100%)',
                    filter: 'blur(1px)',
                }}
            />

            {/* Main card */}
            <div
                className="relative overflow-hidden rounded-2xl amc-grain"
                style={{
                    background:
                        'linear-gradient(145deg,rgba(250,248,245,0.97) 0%,rgba(246,240,236,0.96) 60%,rgba(243,237,231,0.94) 100%)',
                    border: '1px solid rgba(174,145,157,0.25)',
                    boxShadow:
                        '0 4px 24px -8px rgba(63,33,46,0.10), 0 1px 4px -2px rgba(63,33,46,0.06), inset 0 1px 0 rgba(255,255,255,0.7)',
                }}
            >
                {/* Category header band */}
                <div
                    className="relative amc-cat-band"
                    style={{
                        borderBottom: categoryExpanded
                            ? '1px solid rgba(174,145,157,0.2)'
                            : undefined,
                    }}
                >
                    {/* Top shimmer line */}
                    <div
                        className="absolute top-0 inset-x-0 h-[1px]"
                        style={{
                            background:
                                'linear-gradient(90deg,transparent 0%,rgba(174,145,157,0.5) 30%,rgba(119,82,98,0.4) 50%,rgba(174,145,157,0.5) 70%,transparent 100%)',
                        }}
                    />

                    <button
                        type="button"
                        onClick={() => {
                            setUserToggled(true);
                            setCategoryExpanded((p) => !p);
                        }}
                        className="w-full cursor-pointer rounded-lg px-4 py-4 text-left transition-all duration-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#775262]/25 min-h-[56px] sm:px-6 sm:py-5 lg:px-8 lg:py-6"
                        aria-expanded={categoryExpanded}
                    >
                        <div className="flex items-center gap-3 sm:gap-4">
                            {/* Icon */}
                            {cat.iconUrl && (
                                <div
                                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl sm:h-11 sm:w-11 sm:rounded-2xl"
                                    style={{
                                        background:
                                            'linear-gradient(145deg,rgba(255,255,255,0.9) 0%,rgba(240,232,223,0.85) 100%)',
                                        border: '1px solid rgba(174,145,157,0.3)',
                                        boxShadow:
                                            '0 2px 8px rgba(63,33,46,0.08), inset 0 1px 0 rgba(255,255,255,0.8)',
                                    }}
                                >
                                    <Image
                                        src={cat.iconUrl}
                                        alt=""
                                        width={26}
                                        height={26}
                                        className="h-5 w-5 object-contain"
                                    />
                                </div>
                            )}

                            {/* Chevron */}
                            <motion.div
                                animate={{ rotate: categoryExpanded ? 90 : 0 }}
                                transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                                className="shrink-0"
                            >
                                <ChevronRight className="w-4 h-4 sm:w-5 sm:h-5 text-[#AE919D]" />
                            </motion.div>

                            {/* Title + meta — expands to fill available space */}
                            <div className="min-w-0 flex-1">
                                <h3
                                    className="font-bold tracking-tight leading-tight"
                                    style={{
                                        fontFamily: procedureAndCategoryNameFontFamily,
                                        fontSize: 'clamp(1rem, 2.4vw, 1.5rem)',
                                        color: '#3F212E',
                                    }}
                                >
                                    {cat.category}
                                </h3>
                                <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[10px] sm:text-[11px] font-semibold uppercase tracking-[0.14em] text-[#866877]">
                                    <span>
                                        {cat.procedures.length}{' '}
                                        {t('pricing.proceduresCountLabel', 'procedures')}
                                    </span>
                                    <span>•</span>
                                    <span>
                                        {categoryExpanded
                                            ? t('pricing.sectionOpen', 'Section open')
                                            : t('pricing.tapToExpand', 'Tap to expand')}
                                    </span>
                                </div>
                            </div>

                            {/* Right: decorative line + count badge + indicator dot */}
                            <div className="flex shrink-0 items-center gap-2 sm:gap-3">
                                {animConfig.showDecorativeLines && (
                                    <div
                                        className="hidden h-px w-10 sm:block sm:w-14 lg:w-24"
                                        style={{
                                            background:
                                                'linear-gradient(90deg,rgba(119,82,98,0.25) 0%,rgba(174,145,157,0.15) 100%)',
                                        }}
                                    />
                                )}
                                <span
                                    className="rounded-full px-3 py-0.5 text-[10px] sm:px-3.5 sm:py-1 sm:text-[11px] font-bold uppercase tracking-[0.18em]"
                                    style={{
                                        background:
                                            'linear-gradient(135deg,rgba(174,145,157,0.2) 0%,rgba(119,82,98,0.15) 100%)',
                                        border: '1px solid rgba(119,82,98,0.2)',
                                        color: '#866877',
                                    }}
                                >
                                    {cat.procedures.length}
                                </span>
                                <div
                                    className="w-2 h-2 rounded-full transition-all duration-300"
                                    style={{
                                        background: categoryExpanded
                                            ? 'rgba(119,82,98,0.6)'
                                            : 'rgba(174,145,157,0.5)',
                                    }}
                                />
                            </div>
                        </div>
                    </button>
                </div>

                {/* Procedure rows */}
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
                            <div className="px-3 pb-4 sm:px-6 sm:pb-6 lg:px-8 lg:pb-8 pt-3 space-y-3">
                                {subcategoryGroups.map((group, groupIdx) => {
                                    const proceduresBefore = subcategoryGroups
                                        .slice(0, groupIdx)
                                        .reduce((sum, current) => sum + current.procedures.length, 0);

                                    return (
                                        <div key={group.key} className="space-y-1.5">
                                            <div className="flex items-center gap-2 px-2 sm:px-3 pt-1">
                                                <span
                                                    className="rounded-full px-2.5 py-1 text-[10px] sm:text-[11px] font-semibold uppercase tracking-[0.14em]"
                                                    style={{
                                                        background:
                                                            'linear-gradient(135deg,rgba(174,145,157,0.16) 0%,rgba(119,82,98,0.12) 100%)',
                                                        border: '1px solid rgba(119,82,98,0.18)',
                                                        color: '#775262',
                                                    }}
                                                >
                                                    {group.label}
                                                </span>
                                                <span className="text-[10px] sm:text-[11px] font-semibold uppercase tracking-[0.12em] text-[#9A8090]">
                                                    {group.procedures.length}
                                                </span>
                                            </div>

                                            <div className="rounded-2xl border border-[rgba(174,145,157,0.16)] bg-[rgba(255,255,255,0.45)] px-1.5 py-1 sm:px-2">
                                                {group.procedures.map((proc, procIdx) => (
                                                    <div key={`${group.key}-${proc.id}`}>
                                                        {procIdx > 0 && (
                                                            <div className="amc-sep mx-2 sm:mx-8 my-0.5" />
                                                        )}
                                                        <ProcedureRow
                                                            procedure={proc}
                                                            allDoctors={pricingDoctors}
                                                            t={t}
                                                            catIndex={catIdx}
                                                            procIndex={proceduresBefore + procIdx}
                                                            selectedCurrency={selectedCurrency}
                                                            animConfig={animConfig}
                                                        />
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>

                {/* Bottom shimmer line */}
                <div
                    className="absolute bottom-0 inset-x-0 h-[1px]"
                    style={{
                        background:
                            'linear-gradient(90deg,transparent 0%,rgba(174,145,157,0.4) 40%,rgba(119,82,98,0.3) 60%,transparent 100%)',
                    }}
                />
            </div>
        </motion.div>
    );
}

/* ------------------------------------------------------------------ */
/*  Shared control button token (inside unified controls panel)         */
/* ------------------------------------------------------------------ */

const ctrlBtnInlineStyle: React.CSSProperties = {
    fontFamily: procedureDisplayFontFamily,
    background: 'rgba(174,145,157,0.10)',
    border: '1px solid rgba(119,82,98,0.15)',
};

function SummaryStatCard({
    icon,
    label,
    value,
    detail,
}: {
    icon: ReactNode;
    label: string;
    value: string;
    detail: string;
}) {
    return (
        <div
            className="relative min-w-0 overflow-hidden rounded-[1.4rem] px-3.5 py-3.5 min-[390px]:px-4 min-[390px]:py-4 sm:px-[1.125rem]"
            role="group"
            aria-label={`${label}: ${value}. ${detail}`}
            style={{
                background:
                    'linear-gradient(145deg,rgba(255,253,250,0.92) 0%,rgba(245,237,228,0.76) 100%)',
                border: '1px solid rgba(174,145,157,0.22)',
                boxShadow:
                    'inset 0 1px 0 rgba(255,255,255,0.74), 0 4px 14px -10px rgba(63,33,46,0.12)',
            }}
        >
            <div className="flex items-start justify-between gap-2.5 min-[390px]:gap-3">
                <div className="min-w-0">
                    <span className="block text-[10px] font-bold uppercase tracking-[0.18em] text-[#866877]">
                        {label}
                    </span>
                    <span
                        className="mt-2 block min-w-0 text-[0.98rem] font-black leading-none text-[#3F212E] min-[390px]:text-[1.05rem] sm:text-[1.2rem]"
                        style={{ fontFamily: pricingMonoFontFamily }}
                    >
                        {value}
                    </span>
                    <span className="mt-2 block text-[10px] leading-relaxed text-[#5B3B4A] min-[390px]:text-[11px]">
                        {detail}
                    </span>
                </div>
                <div
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl text-[#775262] min-[390px]:h-10 min-[390px]:w-10"
                    style={{
                        background: 'rgba(174,145,157,0.12)',
                        border: '1px solid rgba(119,82,98,0.14)',
                    }}
                >
                    {icon}
                </div>
            </div>
        </div>
    );
}

/* ------------------------------------------------------------------ */
/*  Main component                                                      */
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

    const animConfig = usePricelistAnimations();

    const {
        data: prices,
        meta: priceListMeta,
        isFetching: priceListFetching,
    } = useSuspensePriceList(selectedCurrency, undefined, deferredSearchQuery.trim() || undefined);
    const { doctors: pricingDoctors, isFetching: doctorsFetching } = useSuspensePricingDoctors();

    useEffect(() => {
        setHasHydrated(true);
        injectStyles();
    }, []);

    /* currency preference */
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
                if (!isCancelled) setProcedureCategories(response.data ?? []);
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
        if (typeof window !== 'undefined')
            window.localStorage.setItem(PREFERRED_CURRENCY_KEY, normalized);
        try {
            await apiService.updateCurrencyPreference(normalized);
        } catch (err) {
            logger.warn('Failed to persist currency preference', {
                error: err,
                selectedCurrency: normalized,
            });
        }
    }, []);

    const unifiedCategories = useMemo<UnifiedCategory[]>(() => {
        if (!prices || prices.length === 0) return [];
        return prices.map((cat) => ({
            category: cat.category,
            iconUrl: findProcedureCategoryVisual(cat.category, procedureCategories)?.iconUrl,
            procedures: groupDuplicateProcedures(cat.items, pricingDoctors),
        }));
    }, [prices, pricingDoctors, procedureCategories]);

    const doctorFilteredCategories = useMemo<UnifiedCategory[]>(() => {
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

    const filteredCategories = doctorFilteredCategories;
    const selectedDoctor = useMemo(
        () => pricingDoctors.find((doctor) => doctor.id === selectedDoctorId) ?? null,
        [pricingDoctors, selectedDoctorId]
    );

    const totalProcedures = useMemo(
        () => filteredCategories.reduce((sum, c) => sum + c.procedures.length, 0),
        [filteredCategories]
    );
    const totalCategories = filteredCategories.length;

    const isSearchActive = deferredSearchQuery.trim().length > 0;
    const hasActiveFilters = isSearchActive || selectedDoctorId !== null;
    const activeFilterCount =
        (isSearchActive ? 1 : 0) +
        (selectedDoctorId !== null ? 1 : 0) +
        (selectedCurrency !== 'PLN' ? 1 : 0);

    const flatSearchResults = useMemo(() => {
        if (!isSearchActive) return [];
        return filteredCategories.flatMap((cat) => cat.procedures);
    }, [isSearchActive, filteredCategories]);

    const usingFallbackCurrency =
        selectedCurrency !== 'PLN' && (priceListMeta?.fallbackApplied ?? false);

    const rateSourceLabel = useMemo(() => {
        if (selectedCurrency === 'PLN') return null;
        if (!priceListMeta?.rateSource) return t('pricing.rateSourceUnavailable');
        const dateSuffix = priceListMeta.ratesFetchedAt
            ? ` ${priceListMeta.ratesFetchedAt.slice(0, 10)}`
            : '';
        return `${priceListMeta.rateSource}${dateSuffix}`;
    }, [selectedCurrency, priceListMeta, t]);

    const error = null;

    useEffect(() => {
        if (error)
            logger.error('Unified price list request failed', {
                error: new Error(error),
                selectedCurrency,
                activeLang,
            });
    }, [error, selectedCurrency, activeLang]);
    const isLoading = priceListFetching || doctorsFetching;

    useEffect(() => {
        if (isLoading) {
            markComponentSkeleton('unified-price-list');
            return;
        }

        markComponentReveal('unified-price-list');
    }, [isLoading]);
    const clearInteractiveFilters = useCallback(() => {
        setSearchQuery('');
        setSelectedDoctorId(null);
    }, []);

    /* ------------------------------------------------------------------ */
    /*  Render                                                              */
    /* ------------------------------------------------------------------ */

    /* Hydration skeleton */
    if (!hasHydrated) {
        return (
            <section id="unified-price-list" className="py-6 bg-transparent relative" aria-busy>
                <div className="max-w-[1600px] mx-auto px-4 sm:px-12 lg:px-20 xl:px-32">
                    <div className="py-12 space-y-6" aria-live="polite">
                        <SkeletonBox className="h-12 w-[44%] rounded-2xl" />
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                            <SkeletonBox className="h-12 w-full rounded-xl" />
                            <SkeletonBox className="h-12 w-full rounded-xl" />
                            <SkeletonBox className="h-12 w-full rounded-xl" />
                            <SkeletonBox className="h-12 w-full rounded-xl" />
                        </div>
                        <div className="space-y-3">
                            <SkeletonBox className="h-16 w-full rounded-2xl" />
                            <SkeletonBox className="h-16 w-full rounded-2xl" />
                            <SkeletonBox className="h-16 w-full rounded-2xl" />
                        </div>
                    </div>
                </div>
            </section>
        );
    }

    return (
        <section id="unified-price-list" className="py-6 bg-transparent relative">
            <div className="max-w-[1600px] mx-auto px-4 sm:px-12 lg:px-20 xl:px-32">
                {/* ─── Intro Section ─── */}
                <section
                    data-bp="pricing-intro"
                    className="relative pt-12 pb-16 overflow-visible bg-transparent"
                >
                    <SectionIntroBackground pageKey="price-list" />
                    <SectionIntroPanel
                        title={t('pricing.title', 'Price List')}
                        highlight={t('pricing.titleHighlight', 'Treatments')}
                        headingColor="rgb(119, 82, 98)"
                    />
                </section>

                <div
                    className={PRICELIST_CONTENT_SHELL_CLASS}
                    style={{ fontFamily: procedureDisplayFontFamily }}
                >
                    {/* ─── Unified Controls Panel ─── */}
                    <div
                        className="relative z-40 mt-12 mb-8 overflow-visible rounded-[2rem] amc-glass"
                        style={{
                            background:
                                'linear-gradient(145deg,rgba(250,248,245,0.97) 0%,rgba(246,240,236,0.95) 60%,rgba(243,237,231,0.93) 100%)',
                            border: '1px solid rgba(174,145,157,0.25)',
                            boxShadow:
                                '0 4px 24px -8px rgba(63,33,46,0.10), 0 1px 4px -2px rgba(63,33,46,0.06), inset 0 1px 0 rgba(255,255,255,0.7)',
                        }}
                    >
                        {/* Top shimmer line */}
                        <div
                            className="absolute top-0 inset-x-0 h-[1px] rounded-t-2xl"
                            style={{
                                background:
                                    'linear-gradient(90deg,transparent 0%,rgba(174,145,157,0.5) 40%,rgba(119,82,98,0.4) 60%,transparent 100%)',
                            }}
                        />

                        <div className="px-4 py-5 min-[390px]:px-5 sm:px-6 sm:py-6 lg:px-8 lg:py-7">
                            <div className="grid gap-5 xl:grid-cols-[minmax(0,1.25fr)_minmax(360px,0.95fr)] xl:items-end">
                                <div className="min-w-0">
                                    <span
                                        className="inline-flex rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-[0.18em] text-[#866877]"
                                        style={{
                                            background: 'rgba(174,145,157,0.14)',
                                            border: '1px solid rgba(119,82,98,0.14)',
                                        }}
                                    >
                                        {t(
                                            'pricing.sectionEyebrow',
                                            'Transparent treatment pricing'
                                        )}
                                    </span>
                                    <h2
                                        className="mt-4 text-[1.48rem] font-semibold leading-[1.08] tracking-[-0.03em] text-[#3F212E] min-[390px]:text-[1.62rem] sm:text-[2.15rem]"
                                        style={{ fontFamily: procedureDisplayFontFamily }}
                                    >
                                        {isSearchActive
                                            ? t(
                                                  'pricing.searchResultsHeading',
                                                  'Matching procedures'
                                              )
                                            : t(
                                                  'pricing.browseHeading',
                                                  'Browse procedures with clear pricing details'
                                              )}
                                    </h2>
                                    <p className="mt-3 max-w-2xl text-[14px] leading-relaxed text-[#5B3B4A] sm:text-[15px]">
                                        {t(
                                            'pricing.browseDescription',
                                            'Search by treatment, compare physician-specific options, and review additional cost details in a layout designed for quick reading across every screen size.'
                                        )}
                                    </p>
                                    <div className="mt-4 flex flex-wrap gap-2.5">
                                        <span
                                            className="inline-flex rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-[0.18em] text-[#866877]"
                                            style={{
                                                background: 'rgba(255,253,250,0.78)',
                                                border: '1px solid rgba(174,145,157,0.2)',
                                            }}
                                        >
                                            {selectedDoctor
                                                ? `${t('pricing.doctorFilterLabel', 'Physician')}: ${selectedDoctor.name}`
                                                : t('pricing.allDoctors', 'All doctors')}
                                        </span>
                                        <span
                                            className="inline-flex rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-[0.18em] text-[#866877]"
                                            style={{
                                                background: 'rgba(255,253,250,0.78)',
                                                border: '1px solid rgba(174,145,157,0.2)',
                                            }}
                                        >
                                            {selectedCurrency}
                                        </span>
                                        {activeFilterCount > 0 && (
                                            <span
                                                className="inline-flex rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-[0.18em] text-[#775262]"
                                                style={{
                                                    background: 'rgba(240,232,223,0.82)',
                                                    border: '1px solid rgba(119,82,98,0.16)',
                                                }}
                                            >
                                                {activeFilterCount}{' '}
                                                {t('pricing.activeFilters', 'active filters')}
                                            </span>
                                        )}
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 gap-3 min-[390px]:grid-cols-2 xl:grid-cols-2">
                                    <SummaryStatCard
                                        icon={<ListCollapse className="h-4 w-4" />}
                                        label={t('pricing.categoriesLabel', 'Categories')}
                                        value={String(totalCategories)}
                                        detail={t(
                                            'pricing.categoriesDetail',
                                            'Distinct treatment groupings'
                                        )}
                                    />
                                    <SummaryStatCard
                                        icon={<Search className="h-4 w-4" />}
                                        label={t('pricing.proceduresLabel', 'Procedures')}
                                        value={String(totalProcedures)}
                                        detail={
                                            isSearchActive
                                                ? t(
                                                      'pricing.matchingResults',
                                                      'Matching current search'
                                                  )
                                                : t(
                                                      'pricing.visibleItemsDetail',
                                                      'Currently visible entries'
                                                  )
                                        }
                                    />
                                    <SummaryStatCard
                                        icon={<User className="h-4 w-4" />}
                                        label={t('pricing.physiciansLabel', 'Physicians')}
                                        value={selectedDoctor ? '1' : String(pricingDoctors.length)}
                                        detail={
                                            selectedDoctor
                                                ? selectedDoctor.name
                                                : t(
                                                      'pricing.physiciansDetail',
                                                      'Available for comparison'
                                                  )
                                        }
                                    />
                                    <SummaryStatCard
                                        icon={<Info className="h-4 w-4" />}
                                        label={t('pricing.currencyLabel', 'Currency')}
                                        value={selectedCurrency}
                                        detail={
                                            selectedCurrency === 'PLN'
                                                ? t(
                                                      'pricing.localPricingDetail',
                                                      'Local base pricing'
                                                  )
                                                : (rateSourceLabel ??
                                                  t('pricing.rateSourceUnavailable'))
                                        }
                                    />
                                </div>
                            </div>
                        </div>

                        <div className="amc-sep mx-4 sm:mx-6 lg:mx-8" />

                        <div className="grid grid-cols-1 gap-4 px-4 py-4 min-[390px]:grid-cols-2 min-[390px]:px-5 sm:px-6 sm:py-5 lg:grid-cols-[minmax(0,1.4fr)_minmax(190px,0.8fr)_minmax(220px,0.95fr)_minmax(190px,0.8fr)] lg:px-8">
                            <ProcedureSearchBar
                                value={searchQuery}
                                onChange={setSearchQuery}
                                className="w-full min-[390px]:col-span-2 lg:col-span-1"
                                label={t('pricing.searchLabel', 'Search procedures')}
                                fontFamily={procedureDisplayFontFamily}
                                placeholder={t(
                                    'pricing.searchPlaceholderDetailed',
                                    'Procedure, category, or physician...'
                                )}
                            />

                            <div className="relative z-50 min-w-0">
                                <label
                                    className="mb-1.5 block text-[11px] font-bold uppercase tracking-[0.18em] text-[#866877]"
                                    style={{ fontFamily: procedureDisplayFontFamily }}
                                >
                                    {t('pricing.currencySelectorLabel', 'Display currency')}
                                </label>
                                <CurrencySelector
                                    value={selectedCurrency}
                                    onChange={handleCurrencyChange}
                                    loading={priceListFetching}
                                    searchable={true}
                                />
                            </div>

                            <div className="min-w-0">
                                <label
                                    className="mb-1.5 block text-[11px] font-bold uppercase tracking-[0.18em] text-[#866877]"
                                    style={{ fontFamily: procedureDisplayFontFamily }}
                                >
                                    {t('pricing.filterByDoctor', 'Filter by doctor')}
                                </label>
                                <DoctorFilterDropdown
                                    doctors={pricingDoctors}
                                    selectedDoctorId={selectedDoctorId}
                                    onSelect={setSelectedDoctorId}
                                    t={t}
                                />
                            </div>

                            <div className="min-w-0">
                                <label
                                    className="mb-1.5 block text-[11px] font-bold uppercase tracking-[0.18em] text-[#866877]"
                                    style={{ fontFamily: procedureDisplayFontFamily }}
                                >
                                    {t('pricing.viewOptions', 'View options')}
                                </label>
                                <button
                                    type="button"
                                    onClick={() => setAllExpanded((p) => !p)}
                                    className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-[13px] font-semibold text-[#5B3B4A] transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#775262]/30 tracking-wide"
                                    style={ctrlBtnInlineStyle}
                                    aria-label={
                                        allExpanded
                                            ? t('pricing.collapseAll', 'Collapse all')
                                            : t('pricing.expandAll', 'Expand all')
                                    }
                                >
                                    <ListCollapse
                                        className={`w-4 h-4 text-[#775262] transition-transform duration-200 ${allExpanded ? 'rotate-180' : ''}`}
                                    />
                                    <span>
                                        {allExpanded
                                            ? t('pricing.collapseAll', 'Collapse all')
                                            : t('pricing.expandAll', 'Expand all')}
                                    </span>
                                </button>
                            </div>
                        </div>

                        {hasActiveFilters && (
                            <div className="border-t border-[rgba(174,145,157,0.18)] px-4 py-3 sm:px-6 lg:px-8">
                                <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
                                    <p className="text-[12px] leading-relaxed text-[#5B3B4A]">
                                        {isSearchActive
                                            ? t(
                                                  'pricing.searchAssist',
                                                  'Refine your search or clear filters to return to the full categorized list.'
                                              )
                                            : t(
                                                  'pricing.filterAssist',
                                                  'A physician filter is active. Clear filters to compare the full clinic price list.'
                                              )}
                                    </p>
                                    <button
                                        type="button"
                                        onClick={clearInteractiveFilters}
                                        className="inline-flex items-center justify-center rounded-full px-4 py-2 text-[11px] font-bold uppercase tracking-[0.18em] text-[#775262] transition-colors hover:text-[#5B3B4A]"
                                        style={{
                                            background: 'rgba(240,232,223,0.7)',
                                            border: '1px solid rgba(119,82,98,0.14)',
                                        }}
                                    >
                                        {t('pricing.clearFilters', 'Clear filters')}
                                    </button>
                                </div>
                            </div>
                        )}

                        {/* Bottom shimmer line */}
                        <div
                            className="absolute bottom-0 inset-x-0 h-[1px] rounded-b-2xl"
                            style={{
                                background:
                                    'linear-gradient(90deg,transparent 0%,rgba(174,145,157,0.4) 40%,rgba(119,82,98,0.3) 60%,transparent 100%)',
                            }}
                        />
                    </div>

                    {(selectedCurrency !== 'PLN' || usingFallbackCurrency) && (
                        <div className="mb-5 flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
                            {selectedCurrency !== 'PLN' && (
                                <div
                                    className="inline-flex rounded-full px-4 py-2 text-[11px] font-semibold tracking-[0.12em] text-[#866877]"
                                    style={{
                                        background: 'rgba(255,253,250,0.8)',
                                        border: '1px solid rgba(174,145,157,0.2)',
                                    }}
                                >
                                    {t('pricing.rateSource', {
                                        source:
                                            rateSourceLabel ?? t('pricing.rateSourceUnavailable'),
                                    })}
                                </div>
                            )}

                            {usingFallbackCurrency && (
                                <div
                                    className="inline-flex rounded-full px-4 py-2 text-[11px] font-semibold tracking-[0.12em] text-[#866877]"
                                    style={{
                                        background: 'rgba(255,253,250,0.8)',
                                        border: '1px solid rgba(174,145,157,0.2)',
                                    }}
                                >
                                    {t('pricing.currencyFallbackNotice')}
                                </div>
                            )}
                        </div>
                    )}

                    {/* Loading */}
                    {isLoading && (
                        <div className="py-10" aria-live="polite" aria-busy="true">
                            <motion.div
                                initial={{ opacity: 0.35 }}
                                animate={{ opacity: 1 }}
                                transition={{ duration: 0.3 }}
                                className="space-y-3"
                            >
                                <SkeletonBox className="h-16 w-full rounded-2xl" />
                                <SkeletonBox className="h-16 w-full rounded-2xl" />
                                <SkeletonBox className="h-16 w-full rounded-2xl" />
                                <SkeletonBox className="h-16 w-full rounded-2xl" />
                            </motion.div>
                        </div>
                    )}

                    {/* Error */}
                    {error && (
                        <div className="py-16 text-center">
                            <div className="inline-block rounded-2xl border border-red-200/60 bg-red-50/80 px-6 py-4 text-red-500 text-sm font-medium backdrop-blur-sm">
                                {error}
                            </div>
                        </div>
                    )}

                    {/* Empty state */}
                    {!isLoading &&
                        !error &&
                        totalProcedures === 0 &&
                        searchQuery.trim().length === 0 &&
                        selectedDoctorId === null && (
                            <div
                                className="rounded-2xl px-8 py-12 text-center amc-glass"
                                style={{
                                    background:
                                        'linear-gradient(145deg,rgba(250,248,245,0.95) 0%,rgba(245,237,228,0.85) 100%)',
                                    border: '1px solid rgba(174,145,157,0.25)',
                                    boxShadow: '0 2px 16px -6px rgba(63,33,46,0.08)',
                                }}
                            >
                                <p className="text-lg font-light text-[#8F7481]">
                                    {t('pricing.emptyState')}
                                </p>
                            </div>
                        )}

                    {/* No results */}
                    {!isLoading &&
                        !error &&
                        totalProcedures === 0 &&
                        (searchQuery.trim().length > 0 || selectedDoctorId !== null) && (
                            <div
                                className="rounded-2xl px-8 py-12 text-center amc-glass"
                                style={{
                                    background:
                                        'linear-gradient(145deg,rgba(250,248,245,0.95) 0%,rgba(245,237,228,0.85) 100%)',
                                    border: '1px solid rgba(174,145,157,0.25)',
                                    boxShadow: '0 2px 16px -6px rgba(63,33,46,0.08)',
                                }}
                            >
                                <Search className="mx-auto mb-3 h-8 w-8 text-[#AE919D]" />
                                <p className="text-lg font-light text-[#8F7481]">
                                    {t(
                                        'pricing.noSearchResults',
                                        'No procedures match your search.'
                                    )}
                                </p>
                                <button
                                    type="button"
                                    onClick={clearInteractiveFilters}
                                    className="mt-4 text-sm font-semibold text-[#866877] underline underline-offset-4 decoration-[#866877]/40 transition-colors duration-150 hover:text-[#775262]"
                                >
                                    {t('pricing.clearFilters', 'Clear filters')}
                                </button>
                            </div>
                        )}

                    {/* ─── Category cards ─── */}
                    <div className="space-y-6">
                        {isSearchActive ? (
                            <div
                                className="relative overflow-hidden rounded-2xl amc-grain"
                                style={{
                                    background:
                                        'linear-gradient(145deg,rgba(250,248,245,0.97) 0%,rgba(246,240,236,0.96) 60%,rgba(243,237,231,0.94) 100%)',
                                    border: '1px solid rgba(174,145,157,0.25)',
                                    boxShadow:
                                        '0 4px 24px -8px rgba(63,33,46,0.10), 0 1px 4px -2px rgba(63,33,46,0.06), inset 0 1px 0 rgba(255,255,255,0.7)',
                                }}
                            >
                                <div className="border-b border-[rgba(174,145,157,0.18)] px-4 py-4 sm:px-6 lg:px-8">
                                    <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
                                        <div>
                                            <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#866877]">
                                                {t('pricing.searchResultsLabel', 'Search results')}
                                            </span>
                                            <h3
                                                className="mt-2 text-[1.2rem] font-semibold leading-tight text-[#3F212E]"
                                                style={{ fontFamily: procedureDisplayFontFamily }}
                                            >
                                                {`${flatSearchResults.length} ${t('pricing.searchResultsItems', 'matching procedures')}`}
                                            </h3>
                                        </div>
                                        <button
                                            type="button"
                                            onClick={() => setSearchQuery('')}
                                            className="inline-flex items-center justify-center rounded-full px-4 py-2 text-[11px] font-bold uppercase tracking-[0.18em] text-[#775262] transition-colors hover:text-[#5B3B4A]"
                                            style={{
                                                background: 'rgba(240,232,223,0.7)',
                                                border: '1px solid rgba(119,82,98,0.14)',
                                            }}
                                        >
                                            {t('pricing.clearSearch', 'Clear search')}
                                        </button>
                                    </div>
                                </div>
                                <div className="px-3 pb-4 pt-3 sm:px-6 sm:pb-6 lg:px-8 lg:pb-8">
                                    {flatSearchResults.map((proc, procIdx) => (
                                        <div key={proc.id}>
                                            {procIdx > 0 && (
                                                <div className="amc-sep mx-2 sm:mx-8 my-0.5" />
                                            )}
                                            <ProcedureRow
                                                procedure={proc}
                                                allDoctors={pricingDoctors}
                                                t={t}
                                                catIndex={0}
                                                procIndex={procIdx}
                                                selectedCurrency={selectedCurrency}
                                                animConfig={animConfig}
                                            />
                                        </div>
                                    ))}
                                </div>
                            </div>
                        ) : (
                            filteredCategories.map((cat, catIdx) => (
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
                            ))
                        )}
                    </div>

                    {!isLoading && (
                        <section
                            aria-label="Ważne informacje o cenniku AMC"
                            className="relative mt-10 overflow-hidden rounded-[2rem] amc-glass amc-grain transition-shadow duration-200 ease-in-out"
                            style={{
                                background:
                                    'linear-gradient(145deg,rgba(250,248,245,0.98) 0%,rgba(246,240,236,0.96) 58%,rgba(242,235,230,0.94) 100%)',
                                border: '1px solid rgba(174,145,157,0.24)',
                                boxShadow:
                                    '0 6px 28px -10px rgba(63,33,46,0.14), 0 1px 4px -2px rgba(63,33,46,0.08), inset 0 1px 0 rgba(255,255,255,0.75)',
                            }}
                        >
                            <div
                                className="absolute top-0 inset-x-0 h-[1px]"
                                style={{
                                    background:
                                        'linear-gradient(90deg,transparent 0%,rgba(174,145,157,0.56) 42%,rgba(119,82,98,0.42) 62%,transparent 100%)',
                                }}
                            />

                            <div className="px-4 py-6 sm:px-6 sm:py-7 lg:px-8 lg:py-8">
                                <span
                                    className="inline-flex rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-[0.18em] text-[#866877]"
                                    style={{
                                        background: 'rgba(174,145,157,0.14)',
                                        border: '1px solid rgba(119,82,98,0.14)',
                                    }}
                                >
                                    Ważne informacje
                                </span>

                                <h3
                                    className="mt-4 text-[1.1rem] font-semibold leading-tight tracking-[-0.02em] text-[#3F212E] sm:text-[1.3rem]"
                                    style={{ fontFamily: procedureDisplayFontFamily }}
                                >
                                    Warunki cenowe, organizacyjne i rozliczeniowe AMC
                                </h3>

                                <div className="mt-5 space-y-4 text-[14px] leading-relaxed text-[#5B3B4A] sm:text-[15px]">
                                    <p>
                                        Ceny operacji poprawkowych /reoperacji po zabiegach
                                        wykonywanych w innych szpitalach/klinikach/ - cena
                                        podstawowa + 20-30% dopłaty.
                                    </p>

                                    <p>
                                        Cennik AMC zawiera ceny brutto (wliczony podatek VAT). Cena
                                        zabiegu zawiera pełną opiekę:
                                    </p>
                                    <ul className="space-y-1 pl-5 list-disc marker:text-[#866877]">
                                        <li>lekarską,</li>
                                        <li>anestezjologiczną,</li>
                                        <li>pielęgniarską,</li>
                                        <li>zakwaterowanie,</li>
                                        <li>wyżywienie,</li>
                                        <li>
                                            opatrunki - w czasie wymaganego po operacji pobytu w
                                            AMC.
                                        </li>
                                    </ul>

                                    <p>
                                        Ceny mogą ulec zmianie w zależności od stopnia
                                        skomplikowania zabiegu.
                                    </p>
                                    <p>
                                        Każda dodatkowa doba w AMC, nie uwarunkowana względami
                                        medycznymi - dodatkowo płatna: 500 zł.
                                    </p>
                                    <p>
                                        Po zabiegu Pacjenci otrzymują jeden zestaw niezbędnej
                                        specjalistycznej odzieży medycznej.
                                    </p>

                                    <p>
                                        Wszystkie wizyty po zabiegu, do momentu zdjęcia szwów
                                        włącznie, - są bezpłatne. Wymagana wizyta kontrolna: po
                                        kilku miesiącach od zabiegu (wg zaleceń pooperacyjnych) -
                                        płatna: 150 zł.
                                    </p>

                                    <p className="font-semibold text-[#3F212E]">
                                        PO UPŁYWIE 3 MIESIĘCY OD WYKONANEGO W AMC ART MEDICAL CENTER
                                        ZABIEGU OPERACYJNEGO, WSZELKIE DZIAŁANIA MEDYCZNE PODJĘTE U
                                        PACJENTA/TKI PODLEGAJĄ OPŁATOM WEDŁUG CENNIKA.
                                    </p>

                                    <p>
                                        Powyższy cennik nie stanowi oferty w rozumieniu przepisów
                                        prawa cywilnego, a ceny są cenami orientacyjnymi i są
                                        uzgadniane indywidualnie pomiędzy stronami w trakcie
                                        konsultacji. Nietypowe operacje - ceny negocjowane.
                                    </p>

                                    <p>
                                        Płatność za zabieg gotówką w dniu zabiegu przed operacją lub
                                        wpłata na konto. W przypadku płatności przelewem, w AMC
                                        prosimy pojawić się z potwierdzeniem przelewu.
                                    </p>

                                    <p>
                                        Na życzenie pacjentów oferujemy (za dodatkową opłatą)
                                        specjalistyczne zaopatrzenie medyczne:
                                    </p>
                                    <ul className="space-y-1 pl-5 list-disc marker:text-[#866877]">
                                        <li>staniki pooperacyjne</li>
                                        <li>pasy brzuszne</li>
                                        <li>ubrania uciskowe</li>
                                        <li>inne zaopatrzenie.</li>
                                    </ul>

                                    <p className="font-semibold text-[#3F212E]">
                                        KOSZT WYNAJĘCIA APARTAMENTU NAD AMC: 300 zł/doba (bez
                                        wyżywienia).
                                    </p>

                                    <p className="font-semibold text-[#3F212E]">Drogi Pacjencie</p>
                                    <ul className="space-y-1 pl-5 list-disc marker:text-[#866877]">
                                        <li>
                                            PROSIMY O WPŁATĘ 10% ZADATKU NA KONTO AMC - W CIĄGU 7
                                            DNI OD MOMENTU UMÓWIENIA TERMINU ZABIEGU (W TREŚCI
                                            PRZELEWU PROSIMY O PODANIE DATY OPERACJI ORAZ IMIENIA I
                                            NAZWISKA PACJENTA),
                                        </li>
                                        <li>
                                            BRAK POTWIERDZENIA TRAKTOWANY BĘDZIE JAKO REZYGNACJA Z
                                            OPERACJI, - CO JEST JEDNOZNACZNE Z UTRATĄ 10% ZADATKU,
                                        </li>
                                        <li>
                                            OSOBY, KTÓRE NIE UKOŃCZYŁY 18 ROKU ŻYCIA - DO AMC
                                            ZGŁASZAJĄ SIĘ POD OPIEKĄ RODZICÓW LUB OPIEKUNA PRAWNEGO,
                                        </li>
                                        <li>
                                            INFORMACJE O ODWOŁANIU / REZYGNACJI Z ZABIEGU PROSIMY
                                            PILNIE ZGŁASZAĆ TELEFONICZNIE POD NR TEL. 91 820 20 20
                                        </li>
                                    </ul>

                                    <p className="font-semibold text-[#3F212E]">
                                        NR KONTA AMC ART MEDICAL CENTER: 16 1090 2806 0000 0001 6094
                                        0648
                                    </p>

                                    <p>
                                        Przypominamy, że niektóre zabiegi zdrowotne z zakresu
                                        chirurgii plastycznej, chirurgii ogólnej oraz
                                        rekonstrukcyjnej, np. gigantomastia, rekonstrukcja piersi,
                                        plastyka przepukliny brzusznej, plastyka przegrody nosa
                                        itd., mogą być refundowane przez zagraniczne kasy chorych.
                                    </p>

                                    <p>
                                        Na życzenie pacjenta/tki wystawiamy odpłatnie wstępny
                                        kosztorys planowanego zabiegu operacyjnego, stanowiący
                                        podstawę do rozliczenia z ubezpieczycielem (kasa chorych).
                                        Nie pośredniczymy, w załatwianiu formalności z firmą
                                        ubezpieczeniową.
                                    </p>
                                </div>
                            </div>
                        </section>
                    )}
                </div>

                {/* Disclaimer */}
                {!isLoading && totalProcedures > 0 && (
                    <motion.p
                        className="mt-12 text-center text-[12px] font-medium tracking-wide"
                        style={{ color: '#977C89' }}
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
