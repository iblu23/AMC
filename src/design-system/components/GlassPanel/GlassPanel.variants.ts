/**
 * @file src/design-system/components/GlassPanel/GlassPanel.variants.ts
 * @description cva() variant map for the GlassPanel design-system component.
 *
 * DESIGN.md authority: panel-border-radius, panel-backdrop-filter, glass layers 0-5.
 * Never override these values ad-hoc in consuming components.
 */

import { cva } from 'class-variance-authority';

// ─── Elevation variant ────────────────────────────────────────────────────────
// Controls the glass depth and shadow intensity rather than raw z-index.

export const glassPanelVariants = cva(
    // Base: always applied
    [
        'relative group w-full',
        'rounded-[2rem]', // panel-border-radius
        // Accessibility: visible focus ring when panel is focusable
        'focus-visible:outline-none',
        'focus-visible:ring-2',
        'focus-visible:ring-[var(--brand-champagne,#CEA378)]',
        'focus-visible:ring-offset-2',
    ],
    {
        variants: {
            /**
             * elevation — controls visual depth of the glass surface.
             * flat    → transparent, no blur; use inside already-blurred containers.
             * soft    → subtle blur + light tint; default for sectional panels.
             * raised  → standard panel; matches DESIGN.md Layer 3 spec.
             * floating → maximum depth; hero, modal, featured content.
             */
            elevation: {
                flat: [
                    'bg-transparent backdrop-blur-none',
                    'border border-[var(--border-glass,rgba(206,163,120,0.18))]',
                ],
                soft: [
                    'bg-[rgba(255,253,250,0.5)]',
                    'backdrop-blur-md',
                    'border border-[var(--border-glass,rgba(206,163,120,0.18))]',
                    'shadow-[0_4px_16px_rgba(0,0,0,0.04)]',
                ],
                raised: [
                    'bg-gradient-to-br from-[rgba(255,253,250,0.76)] via-[rgba(252,248,242,0.72)] to-[rgba(250,245,238,0.68)]',
                    'backdrop-blur-2xl',
                    'border border-[var(--border-glass,rgba(206,163,120,0.18))]',
                    'shadow-[0_1px_0_rgba(255,255,255,0.92)_inset,0_8px_32px_rgba(0,0,0,0.05)]',
                ],
                floating: [
                    'bg-gradient-to-br from-[rgba(255,253,250,0.88)] via-[rgba(252,248,242,0.84)] to-[rgba(250,245,238,0.80)]',
                    'backdrop-blur-[24px]',
                    '[backdrop-filter:blur(24px)_saturate(1.45)_brightness(1.01)]',
                    'border border-[var(--border-glass-strong,rgba(206,163,120,0.38))]',
                    'shadow-[0_1px_0_rgba(255,255,255,0.92)_inset,0_25px_50px_rgba(0,0,0,0.08)]',
                ],
            },
            /**
             * padding — internal whitespace following the 8px grid.
             */
            padding: {
                none: '',
                sm: 'px-4 py-6',
                md: 'px-6 py-10 sm:px-10',
                lg: 'px-6 py-12 sm:px-10 sm:py-16 md:py-20',
            },
        },
        defaultVariants: {
            elevation: 'raised',
            padding: 'md',
        },
    }
);

export type GlassPanelElevation = 'flat' | 'soft' | 'raised' | 'floating';
export type GlassPanelPadding = 'none' | 'sm' | 'md' | 'lg';
