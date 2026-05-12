'use client';

/**
 * PriceTag
 * ---------------------------------------------------------------
 * Canonical price lockup shared by the Card View (via
 * `PriceOverview`) and the List View (via `ListView`).
 *
 * Composition (top → bottom in most layouts):
 *
 *   [Scope badges row]                 ← optional
 *   [Eyebrow label "Od"]               ← smallcap (card view)
 *   ["od" prefix]  [Amount]  [InfoTooltip]  ← prefix only when no eyebrow (e.g. list rows)
 *   [Microcopy affix (subtle)]         ← optional inline hint
 *
 * Typography & colour contract:
 *   • Amount uses `Montserrat` mono with `tabular-nums` so the
 *     digits align across rows in the List view.
 *   • Amount weight = 900, color = plumDarker (#3F212E) so it
 *     dominates the doctor name (which is 600 / textBody).
 *   • Eyebrow is 10 px 700 uppercase, tracking 0.22em, text colour
 *     `textLabel` (#866877) — identical in every context.
 *   • Microcopy is 11.5 px 400 `textMuted` — whisper-level.
 *
 * The component is **purely presentational**: the lockup structure
 * is fixed; every consumer gets the same shape.
 */

import { memo, type ReactNode } from 'react';
import InfoTooltip from './InfoTooltip';
import ScopeBadge, { type ScopeBadgeVariant } from './ScopeBadge';
import {
    priceLockupFontSize,
    priceLockupToken,
    type PriceLockupSize,
} from './priceTypography';
import { color, typography } from './tokens';

/* ── Types ─────────────────────────────────────────────────────────── */

export interface PriceTagScopeBadge {
    variant: ScopeBadgeVariant;
    /** Override label; otherwise resolved via `t`. */
    label?: string;
}

export interface PriceTagProps {
    /** Numeric+currency portion, e.g. "18 000 zł". Never "od 18 000 zł" — pass `from` instead. */
    amount: string;
    /** Eyebrow label. Renders as "OD" in Polish, "FROM" in English. */
    eyebrow?: string;
    /** When true, implies "from pricing" (lowest starting price). Default true when eyebrow is non-empty. */
    from?: boolean;
    /** Optional microcopy rendered below the amount (whisper tier). */
    microcopy?: string;
    /** Scope badges rendered above the eyebrow. */
    badges?: PriceTagScopeBadge[];
    /** Size preset for the amount + spacing scale. */
    size?: PriceLockupSize;
    /** Horizontal alignment of the lockup. Affects both label + amount + microcopy + badges. */
    align?: 'start' | 'end' | 'center';
    /** Info-tooltip microcopy (defaults to "Cena zależy od zakresu zabiegu"). Pass `null` to suppress. */
    tooltipCopy?: string | null;
    /** Accessible label for the info trigger. Defaults to a sensible fallback. */
    tooltipAriaLabel?: string;
    /** Children rendered at the bottom (CTA, etc.). */
    children?: ReactNode;
    /** Translation helper; required if you rely on default tooltip/badge labels. */
    t?: (key: string, defaultOrOpts?: string | Record<string, unknown>) => string;
    className?: string;
    /** Override amount colour; default uses `color.plumDarker` for max contrast. */
    amountColor?: string;
}

/* ── Component ────────────────────────────────────────────────────── */

function PriceTagImpl({
    amount,
    eyebrow,
    from,
    microcopy,
    badges,
    size = 'md',
    align = 'end',
    tooltipCopy,
    tooltipAriaLabel,
    children,
    t,
    className,
    amountColor,
}: PriceTagProps) {
    const lockup = priceLockupToken[size];
    const amountFontSize = priceLockupFontSize(size);
    const resolvedFrom = from ?? Boolean(eyebrow);
    // Eyebrow is the from-indicator; skip inline `pricing.fromPrefix` when it is set.
    const showFromPrefix = resolvedFrom && !eyebrow;

    const alignmentClass =
        align === 'start' ? 'items-start text-left' : align === 'center' ? 'items-center text-center' : 'items-end text-right';

    const badgeRowClass =
        align === 'start' ? 'justify-start' : align === 'center' ? 'justify-center' : 'justify-end';

    const resolvedTooltipCopy =
        tooltipCopy === null
            ? null
            : tooltipCopy ??
              (t
                  ? t('pricing.priceScopeHint', 'Cena zależy od zakresu zabiegu')
                  : 'Cena zależy od zakresu zabiegu');

    const resolvedTooltipAria =
        tooltipAriaLabel ??
        (t
            ? t('pricing.priceScopeHintAria', 'Więcej o sposobie wyceny')
            : 'Więcej o sposobie wyceny');

    return (
        <div
            className={`flex w-full flex-col ${alignmentClass} ${className ?? ''}`}
            style={{ gap: lockup.gapOuter }}
            data-testid="price-tag"
        >
            {badges && badges.length > 0 && (
                <div
                    className={`flex flex-wrap ${badgeRowClass}`}
                    style={{ gap: lockup.gapBadges }}
                >
                    {badges.map((badge, idx) => (
                        <ScopeBadge
                            key={`${badge.variant}-${idx}`}
                            variant={badge.variant}
                            label={badge.label}
                            size={size === 'lg' ? 'md' : 'sm'}
                            t={t}
                        />
                    ))}
                </div>
            )}

            {eyebrow && (
                <span
                    className="block"
                    style={{
                        fontSize: '10px',
                        fontWeight: 700,
                        lineHeight: 1.4,
                        letterSpacing: '0.22em',
                        textTransform: 'uppercase',
                        color: color.textLabel,
                        fontFamily: typography.fontFamily.display,
                    }}
                    data-testid="price-tag-eyebrow"
                >
                    {eyebrow}
                </span>
            )}

            <div
                className={`flex min-w-0 flex-nowrap items-baseline gap-1.5 ${align === 'start' ? 'justify-start' : align === 'center' ? 'justify-center' : 'justify-end'}`}
            >
                {showFromPrefix && (
                    <span
                        className="whitespace-nowrap"
                        aria-hidden
                        style={{
                            fontSize: '11.5px',
                            fontWeight: 700,
                            letterSpacing: '0.12em',
                            textTransform: 'uppercase',
                            color: color.textLabel,
                            fontFamily: typography.fontFamily.display,
                            alignSelf: 'baseline',
                            position: 'relative',
                            top: '-0.18em',
                        }}
                    >
                        {t ? t('pricing.fromPrefix', 'od') : 'od'}
                    </span>
                )}

                <span
                    className="amc-price-shimmer whitespace-nowrap leading-none"
                    style={{
                        fontSize: amountFontSize,
                        fontFamily: typography.fontFamily.mono,
                        fontWeight: 900,
                        letterSpacing: '-0.01em',
                        color: amountColor ?? color.plumDarker,
                        fontVariantNumeric: 'tabular-nums',
                        fontFeatureSettings: '"tnum" 1, "liga" 1',
                    }}
                    data-testid="price-tag-amount"
                >
                    {amount}
                </span>

                {resolvedTooltipCopy && (
                    <InfoTooltip
                        content={resolvedTooltipCopy}
                        ariaLabel={resolvedTooltipAria}
                        align={align === 'end' ? 'end' : align === 'start' ? 'start' : 'center'}
                        placement="top"
                    />
                )}
            </div>

            {microcopy && (
                <p
                    className="leading-snug"
                    style={{
                        fontSize: '11.5px',
                        fontWeight: 400,
                        color: color.textMuted,
                        fontFamily: typography.fontFamily.display,
                        maxWidth: '24rem',
                    }}
                    data-testid="price-tag-microcopy"
                >
                    {microcopy}
                </p>
            )}

            {children}
        </div>
    );
}

export const PriceTag = memo(PriceTagImpl);
PriceTag.displayName = 'PriceTag';

export default PriceTag;
