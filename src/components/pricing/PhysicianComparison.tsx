'use client';

import { User, Info } from 'lucide-react';
import Image from 'next/image';
import type { PricingDoctor } from '@/services/api';
import type { DoctorPrice } from '@/lib/pricing/unifiedProcedureGrouping';

/* ── Font stacks (aligned with UnifiedPriceList) ─────────────────── */
const procedureDisplayFontFamily = "'Proxima Nova', var(--font-body), sans-serif";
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
    t,
    isMedian,
}: {
    dp: DoctorPrice;
    allDoctors: PricingDoctor[];
    t: (key: string, fallback?: string) => string;
    isMedian: boolean;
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
                    {/* "Most chosen" badge for median physician */}
                    {isMedian && (
                        <span
                            className="inline-flex items-center rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.14em] text-[#775262]"
                            style={{
                                background: 'rgba(174,145,157,0.18)',
                                border: '1px solid rgba(119,82,98,0.16)',
                            }}
                        >
                            {t('unifiedPricing.mostChosen', 'Most chosen')}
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

/* ── Main export ─────────────────────────────────────────────────── */

export interface PhysicianComparisonProps {
    namedDoctors: DoctorPrice[];
    allDoctors: PricingDoctor[];
    procedureId: number;
    t: (key: string, fallback?: string) => string;
}

export default function PhysicianComparison({
    namedDoctors,
    allDoctors,
    procedureId,
    t,
}: PhysicianComparisonProps) {
    if (namedDoctors.length === 0) return null;

    const hasMultiple = namedDoctors.length > 1;
    const medianIndex = hasMultiple ? Math.floor(namedDoctors.length / 2) : -1;

    const doctorKeyFor = (dp: DoctorPrice, index: number) => {
        const staffKey = dp.staffId != null ? String(dp.staffId) : 'no-staff-id';
        const nameKey = dp.staffName.trim().toLowerCase() || 'no-staff-name';
        const priceKey =
            (typeof dp.description === 'string' && dp.description.trim().length > 0
                ? dp.description.trim()
                : dp.formattedPrice) || 'no-price';
        return `${procedureId}-${staffKey}-${nameKey}-${priceKey}-${index}`;
    };

    return (
        <>
            {/* Section header */}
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
                            background: 'linear-gradient(135deg,#f0e8df 0%,#ebe0d5 100%)',
                            border: '1px solid rgba(119,82,98,0.18)',
                        }}
                    >
                        <User className="w-3 h-3 text-[#775262]" />
                    </div>
                    <span
                        className="text-[12px] font-bold uppercase tracking-[0.24em] text-[#866877]"
                        style={{ fontFamily: procedureDisplayFontFamily }}
                    >
                        {t('unifiedPricing.compareByPhysician', 'Compare prices by physician')}
                    </span>
                </div>
            </div>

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
                            t={t}
                            isMedian={idx === medianIndex}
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
