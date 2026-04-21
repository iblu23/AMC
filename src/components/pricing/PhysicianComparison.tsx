'use client';

import { User, Info } from 'lucide-react';
import Image from 'next/image';
import type { PricingDoctor } from '@/services/api';
import type { DoctorPrice } from '@/lib/pricing/unifiedProcedureGrouping';
import { formatCurrencyValue, type DisplayCurrency } from '@/lib/currency';

/* ── Font stacks (aligned with UnifiedPriceList) ─────────────────── */
const procedureDisplayFontFamily =
    "var(--font-josefin-sans), 'Josefin Sans', 'Proxima Nova', var(--font-body), sans-serif";
const pricingMonoFontFamily =
    "var(--font-montserrat), 'Montserrat', var(--font-ibm-plex-mono), ui-monospace, SFMono-Regular, Menlo, monospace";

/* ── Helpers ─────────────────────────────────────────────────────── */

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

/* ── Row for a single physician ──────────────────────────────────── */

function PhysicianRow({
    dp,
    allDoctors,
    selectedCurrency,
    t,
}: {
    dp: DoctorPrice;
    allDoctors: PricingDoctor[];
    selectedCurrency: DisplayCurrency;
    t: (key: string, fallback?: string) => string;
}) {
    const doctor = allDoctors.find((d) => d.id === dp.staffId);
    const displayName = dp.staffName || t('unifiedPricing.clinicDefault', 'Clinic default');
    const customDisplayPrice =
        typeof dp.description === 'string' && dp.description.trim().length > 0
            ? dp.description.trim()
            : null;
    const normalizedMin = Number.isFinite(dp.priceRangeMinPln) ? dp.priceRangeMinPln : dp.pricePln;
    const normalizedMax = Number.isFinite(dp.priceRangeMaxPln) ? dp.priceRangeMaxPln : normalizedMin;
    const convertedDisplayPrice =
        customDisplayPrice ??
        (normalizedMax > normalizedMin
            ? `${formatCurrencyValue(normalizedMin, selectedCurrency)} - ${formatCurrencyValue(normalizedMax, selectedCurrency)}`
            : formatCurrencyValue(dp.pricePln, selectedCurrency));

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
                        className="text-[15px] sm:text-[18px] font-semibold text-[#3F212E] block truncate tracking-[-0.01em]"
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
                        {convertedDisplayPrice}
                    </span>
                </div>
            </div>
        </div>
    );
}

/* ── Main export ─────────────────────────────────────────────────── */

export interface PhysicianComparisonProps {
    namedDoctors: DoctorPrice[];
    allDoctors: PricingDoctor[];
    procedureId: number;
    selectedCurrency: DisplayCurrency;
    t: (key: string, fallback?: string) => string;
}

export default function PhysicianComparison({
    namedDoctors,
    allDoctors,
    procedureId,
    selectedCurrency,
    t,
}: PhysicianComparisonProps) {
    if (namedDoctors.length === 0) return null;

    const hasMultiple = namedDoctors.length > 1;

    const doctorKeyFor = (dp: DoctorPrice, index: number) => {
        const staffKey = dp.staffId != null ? String(dp.staffId) : 'no-staff-id';
        const nameKey = dp.staffName.trim().toLowerCase() || 'no-staff-name';
        const priceKey =
            (typeof dp.description === 'string' && dp.description.trim().length > 0
                ? dp.description.trim()
                : formatCurrencyValue(dp.pricePln, selectedCurrency)) || 'no-price';
        return `${procedureId}-${staffKey}-${nameKey}-${priceKey}-${index}`;
    };

    return (
        <>
            {/* Physician rows */}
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
                        <PhysicianRow
                            dp={dp}
                            allDoctors={allDoctors}
                            selectedCurrency={selectedCurrency}
                            t={t}
                        />
                    </div>
                ))}
            </div>

            {/* Helper text */}
            {hasMultiple && (
                <div
                    className="flex items-start gap-2 px-4 py-3 sm:px-5"
                    style={{
                        borderTop: '1px solid rgba(174,145,157,0.15)',
                        background: 'rgba(174,145,157,0.04)',
                    }}
                >
                    <Info className="w-3.5 h-3.5 mt-0.5 shrink-0 text-[#AE919D]" />
                    <p
                        className="text-[12px] leading-relaxed text-[#977C89]"
                        style={{ fontFamily: procedureDisplayFontFamily }}
                    >
                        {t(
                            'unifiedPricing.priceVariationNote',
                            'Prices vary depending on physician experience and procedure complexity.'
                        )}
                    </p>
                </div>
            )}
        </>
    );
}
