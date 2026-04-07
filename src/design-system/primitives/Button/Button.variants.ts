/**
 * @file src/design-system/primitives/Button/Button.variants.ts
 * @description cva() variant map for the Button primitive.
 *
 * AMC Button philosophy:
 *  - Primary = concierge CTA: plum/champagne palette.
 *  - Ghost   = secondary action: transparent with champagne border.
 *  - Danger  = destructive confirmation only: never for CTA or booking.
 *
 * All interactive states (hover, focus, active, disabled) must pass WCAG AAA
 * contrast against any background the button appears on.
 */

import { cva, type VariantProps } from 'class-variance-authority';

export const buttonVariants = cva(
    // ─── Base ────────────────────────────────────────────────────────────────
    [
        'inline-flex items-center justify-center gap-2',
        'rounded-[var(--cta-border-radius,0.75rem)]',
        'font-medium leading-none',
        'select-none whitespace-nowrap',
        'transition-[color,background-color,border-color,box-shadow,opacity,transform]',
        'duration-200 ease-in-out',
        // Focus-visible ring using AMC champagne
        'focus-visible:outline-none',
        'focus-visible:ring-2 focus-visible:ring-offset-2',
        'focus-visible:ring-[var(--brand-champagne)]',
        // Disabled
        'disabled:pointer-events-none disabled:opacity-40',
    ],
    {
        variants: {
            /** Visual intent */
            variant: {
                primary: [
                    'bg-[var(--brand-plum-deep)] text-[var(--brand-champagne)]',
                    'hover:bg-[var(--brand-plum-mid)] active:scale-[0.98]',
                    // Champagne shimmer border on hover (same as CTA in DESIGN.md)
                    'hover:shadow-[0_0_0_1px_rgba(var(--brand-champagne-rgb),0.4)]',
                ],
                ghost: [
                    'bg-transparent text-[var(--brand-plum-deep)]',
                    'border border-[var(--brand-champagne)]',
                    'hover:bg-[rgba(var(--brand-champagne-rgb),0.1)]',
                    'active:scale-[0.98]',
                ],
                danger: [
                    'bg-red-700 text-white',
                    'hover:bg-red-800 active:scale-[0.98]',
                    'focus-visible:ring-red-400',
                ],
                link: [
                    'h-auto p-0 bg-transparent',
                    'text-[var(--brand-plum-mid)] underline underline-offset-4',
                    'hover:text-[var(--brand-plum-deep)]',
                ],
            },
            /** Size */
            size: {
                sm: 'h-8 px-3 text-sm',
                md: 'h-10 px-5 text-sm',
                lg: 'h-12 px-7 text-base',
                icon: 'h-9 w-9 p-0',
            },
            /** Full-width stretch */
            fullWidth: {
                true: 'w-full',
                false: '',
            },
        },
        defaultVariants: {
            variant: 'primary',
            size: 'md',
            fullWidth: false,
        },
    }
);

export type ButtonVariantProps = VariantProps<typeof buttonVariants>;
