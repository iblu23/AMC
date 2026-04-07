/**
 * @file src/design-system/primitives/Button/Button.tsx
 * @description Accessible Button primitive.
 *
 * Design-system primitives have ZERO feature coupling. This component:
 *  - Has no knowledge of routing, auth, or bookings.
 *  - Does NOT use `next/link` — compose that in a feature component.
 *  - Forwards ref so it can be composed with Radix Dialog triggers, etc.
 *
 * Accessibility contract:
 *  - Required: either visible text or `aria-label`.
 *  - Loading state: `aria-disabled` + `aria-busy` set automatically.
 *  - Icon-only: pass `aria-label` + `size="icon"`.
 */

import React from 'react';
import { buttonVariants, type ButtonVariantProps } from './Button.variants';

// ─── Types ────────────────────────────────────────────────────────────────────

export interface ButtonProps
    extends React.ButtonHTMLAttributes<HTMLButtonElement>, ButtonVariantProps {
    /**
     * Shows a loading indicator and prevents re-submission.
     * Sets `aria-disabled` and `aria-busy` automatically.
     */
    isLoading?: boolean;
    /**
     * Slot for an icon to the left of the label.
     * Pass an icon component with `aria-hidden="true"`.
     */
    leftIcon?: React.ReactNode;
    /**
     * Slot for an icon to the right of the label.
     * Pass an icon component with `aria-hidden="true"`.
     */
    rightIcon?: React.ReactNode;
    /**
     * Visually-hidden text announced to screen readers when `isLoading` is true.
     * Defaults to "Loading…" — pass an i18n string in features.
     */
    loadingLabel?: string;
}

// ─── Component ────────────────────────────────────────────────────────────────

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
    (
        {
            variant,
            size,
            fullWidth,
            isLoading = false,
            leftIcon,
            rightIcon,
            loadingLabel = 'Loading…',
            disabled,
            className,
            children,
            ...rest
        },
        ref
    ) => {
        const isDisabled = disabled || isLoading;

        return (
            <button
                ref={ref}
                className={buttonVariants({ variant, size, fullWidth, className })}
                disabled={isDisabled}
                aria-disabled={isDisabled || undefined}
                aria-busy={isLoading || undefined}
                {...rest}
            >
                {isLoading ? (
                    <>
                        {/* Spinner — uses currentColor so it inherits the button's text colour */}
                        <svg
                            aria-hidden="true"
                            className="h-4 w-4 animate-spin"
                            xmlns="http://www.w3.org/2000/svg"
                            fill="none"
                            viewBox="0 0 24 24"
                        >
                            <circle
                                className="opacity-25"
                                cx="12"
                                cy="12"
                                r="10"
                                stroke="currentColor"
                                strokeWidth="4"
                            />
                            <path
                                className="opacity-75"
                                fill="currentColor"
                                d="M4 12a8 8 0 018-8v8z"
                            />
                        </svg>
                        {/* Visually-hidden loading announcement */}
                        <span className="sr-only">{loadingLabel}</span>
                    </>
                ) : (
                    <>
                        {leftIcon && <span aria-hidden="true">{leftIcon}</span>}
                        {children}
                        {rightIcon && <span aria-hidden="true">{rightIcon}</span>}
                    </>
                )}
            </button>
        );
    }
);

Button.displayName = 'Button';
