/**
 * Price Typography Tokens
 * ---------------------------------------------------------------
 * Single source of truth for the **price lockup**:
 *
 *   • Amount size scale (sm | md | lg)
 *   • Outer + inter-element gaps
 *   • Badge row spacing
 *
 * The `PriceTag` component, `PriceOverview`, and `ListView` all
 * consume this module so any tweak (e.g. making the list-view
 * price one notch smaller on mobile) propagates everywhere.
 */

export type PriceLockupSize = 'sm' | 'md' | 'lg';

export interface PriceLockupTokenValues {
    /** Gap between label/amount/microcopy blocks. */
    gapOuter: string;
    /** Gap between sibling badges. */
    gapBadges: string;
    /** Preferred line-height for the amount glyph. */
    amountLineHeight: number;
}

export const priceLockupToken: Record<PriceLockupSize, PriceLockupTokenValues> = {
    sm: {
        gapOuter: '0.15rem',
        gapBadges: '0.25rem',
        amountLineHeight: 1,
    },
    md: {
        gapOuter: '0.35rem',
        gapBadges: '0.35rem',
        amountLineHeight: 1,
    },
    lg: {
        gapOuter: '0.5rem',
        gapBadges: '0.4rem',
        amountLineHeight: 1,
    },
};

/**
 * Amount font-size by preset. Values use `clamp()` so the same
 * preset gracefully scales from mobile → desktop without extra
 * breakpoint logic.
 */
export function priceLockupFontSize(size: PriceLockupSize): string {
    switch (size) {
        case 'sm':
            return 'clamp(0.95rem, 1.5vw, 1.08rem)';
        case 'lg':
            return 'clamp(1.55rem, 3vw, 2.1rem)';
        case 'md':
        default:
            return 'clamp(1.25rem, 2.4vw, 1.75rem)';
    }
}

/**
 * Contrast / colour roles for the price lockup. Kept here (rather
 * than inlined in every consumer) so a future design refresh can
 * adjust the entire pricing surface in one place.
 */
export const priceLockupColor = {
    /** Focal amount text. Must outrank the doctor name (which is textBody). */
    amount: '#3F212E',
    /** Eyebrow + "od" affix colour. */
    eyebrow: '#866877',
    /** Microcopy / whisper tier. */
    microcopy: 'rgba(46,25,43,0.55)',
} as const;
