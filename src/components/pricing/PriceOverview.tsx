'use client';

/**
 * PriceOverview
 * ---------------------------------------------------------------
 * Card-view price lockup. Internally delegates to the canonical
 * `PriceTag` so that the Card and List views share **identical**
 * typography, scope-badge styling, and tooltip microcopy.
 *
 * Public API preserved for backward compatibility — callers pass
 * the same `fromPrice`, `priceLabel`, and expansion props as
 * before; we also expose a new `scopeBadges` slot and a
 * `tooltipCopy` override.
 */

import PriceTag, { type PriceTagScopeBadge } from './PriceTag';
import { ChevronDownIcon } from './PriceListIcons';
import { color, typography } from './tokens';

export interface PriceOverviewProps {
    /** Formatted numeric price (without the "od" prefix). */
    fromPrice: string;
    /** Eyebrow label — typically "Od" / "From". */
    priceLabel: string;
    /** CTA copy switches based on this flag. */
    hasMultipleDoctors: boolean;
    /** Forces FROM indicator regardless of range/doctor count. */
    forceFromIndicator?: boolean;
    /** Whether any expandable content exists (hides CTA if false). */
    hasExpandableContent: boolean;
    /** Expand state (drives chevron + CTA copy). */
    expanded: boolean;
    /** Toggle callback. */
    onToggle: () => void;
    /** i18n helper. */
    t: (key: string, defaultOrOpts?: string | Record<string, unknown>) => string;
    /** Optional scope-tier badges ("Najczęściej wybierany", …). */
    scopeBadges?: PriceTagScopeBadge[];
    /** Optional microcopy below the amount (whisper tier). */
    microcopy?: string;
    /** Optional tooltip copy override; pass `null` to suppress. */
    tooltipCopy?: string | null;
}

export default function PriceOverview({
    fromPrice,
    priceLabel,
    hasMultipleDoctors,
    forceFromIndicator = false,
    hasExpandableContent,
    expanded,
    onToggle,
    t,
    scopeBadges,
    microcopy,
    tooltipCopy,
}: PriceOverviewProps) {
    const hasRangePrice = /\s[\u2013-]\s/.test(fromPrice);
    const hasPriceLabel = Boolean(priceLabel && priceLabel.trim().length > 0);
    const shouldShowFromIndicator =
        hasPriceLabel && (forceFromIndicator || hasMultipleDoctors || hasRangePrice);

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
            data-testid="price-overview"
        >
            <PriceTag
                amount={fromPrice}
                eyebrow={shouldShowFromIndicator ? priceLabel : undefined}
                from={shouldShowFromIndicator}
                size="lg"
                align="end"
                badges={scopeBadges}
                microcopy={microcopy}
                tooltipCopy={tooltipCopy}
                t={t}
            />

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
                        fontFamily: typography.fontFamily.display,
                        ...(!hasMultipleDoctors ? { border: `1px solid ${color.borderPlum}` } : {}),
                    }}
                >
                    {expanded
                        ? t('unifiedPricing.hidePrices', 'Hide details')
                        : hasMultipleDoctors
                          ? t('unifiedPricing.comparePrices', 'Compare prices')
                          : t('unifiedPricing.viewDetails', 'View details')}
                    <ChevronDownIcon
                        className={`h-3 w-3 transition-transform duration-200 ${expanded ? 'rotate-180' : ''}`}
                    />
                </button>
            )}
        </div>
    );
}
