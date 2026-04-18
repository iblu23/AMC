'use client';

import { ChevronDown } from 'lucide-react';

/* ── Font stacks (aligned with UnifiedPriceList) ─────────────────── */
const pricingMonoFontFamily =
    "var(--font-montserrat), 'Montserrat', var(--font-ibm-plex-mono), ui-monospace, SFMono-Regular, Menlo, monospace";

export interface PriceOverviewProps {
    /** Formatted "From" or single price string */
    fromPrice: string;
    /** Label above the price ("From" or "Price") */
    priceLabel: string;
    /** Whether the CTA is "Compare prices" vs "View details" */
    hasMultipleDoctors: boolean;
    /** Whether there is any expandable content at all */
    hasExpandableContent: boolean;
    /** Current expand state */
    expanded: boolean;
    /** Toggle callback */
    onToggle: () => void;
    /** i18n helper */
    t: (key: string, fallback?: string) => string;
}

export default function PriceOverview({
    fromPrice,
    priceLabel,
    hasMultipleDoctors,
    hasExpandableContent,
    expanded,
    onToggle,
    t,
}: PriceOverviewProps) {
    return (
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
            {/* Price label */}
            <span
                className="block text-[10px] font-bold uppercase tracking-[0.22em] text-[#866877]"
                style={{
                    fontFamily:
                        "var(--font-josefin-sans), 'Josefin Sans', 'Proxima Nova', var(--font-body), sans-serif",
                }}
            >
                {priceLabel}
            </span>

            {/* Primary price — visually dominant */}
            <div className="mt-2 flex items-end gap-2">
                <span
                    className="amc-price-shimmer text-[1.25rem] font-black tracking-wide min-[390px]:text-[1.5rem] sm:text-[1.75rem]"
                    style={{
                        fontFamily: pricingMonoFontFamily,
                        fontVariantNumeric: 'tabular-nums',
                        fontFeatureSettings: '"tnum" 1, "liga" 1',
                    }}
                >
                    {fromPrice}
                </span>
            </div>

            {/* CTA button */}
            {hasExpandableContent && (
                <button
                    type="button"
                    onClick={(e) => {
                        e.stopPropagation();
                        onToggle();
                    }}
                    className={`mt-4 inline-flex w-full items-center justify-center gap-1.5 rounded-full px-4 py-2.5 text-[11px] font-bold uppercase tracking-[0.16em] transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#775262]/30 ${
                        hasMultipleDoctors
                            ? 'bg-[#3F212E] text-white hover:bg-[#5B3B4A] shadow-[0_4px_12px_-4px_rgba(63,33,46,0.35)]'
                            : 'text-[#775262] hover:text-[#5B3B4A] hover:bg-[rgba(240,232,223,0.5)]'
                    }`}
                    style={{
                        fontFamily:
                            "var(--font-josefin-sans), 'Josefin Sans', 'Proxima Nova', var(--font-body), sans-serif",
                        ...(!hasMultipleDoctors ? { border: '1px solid rgba(119,82,98,0.2)' } : {}),
                    }}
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
    );
}
