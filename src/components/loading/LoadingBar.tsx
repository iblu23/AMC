'use client';

/** Merge class names, filtering out falsy values */
function cx(...classes: Array<string | undefined | null | false>): string {
    return classes.filter(Boolean).join(' ');
}

type LoadingBarVariant = 'simple' | 'luxury' | 'minimal';
type LoadingBarSize = 'sm' | 'md' | 'lg';

interface LoadingBarProps {
    /** Visual style variant */
    variant?: LoadingBarVariant;
    /** Height/size preset */
    size?: LoadingBarSize;
    /** Custom width (default: full width with max constraints) */
    width?: string;
    /** Additional classes */
    className?: string;
    /** Accessible label */
    label?: string;
    /** Whether to show the pulsing dot indicator (luxury variant only) */
    showIndicator?: boolean;
}

const sizeClasses: Record<LoadingBarSize, string> = {
    sm: 'h-3',
    md: 'h-4',
    lg: 'h-16',
};

const widthClasses: Record<LoadingBarSize, string> = {
    sm: 'w-full max-w-xs',
    md: 'w-full max-w-md',
    lg: 'w-full max-w-lg',
};

/**
 * LoadingBar — Reusable glassmorphic loading indicator
 *
 * Variants:
 * - simple: Basic pulse animation with glassmorphic background (used in /zespol page)
 * - luxury: Animated gradient track with pulsing dot (from LuxuryRouteLoading)
 * - minimal: Thin line-only loader for compact UIs
 *
 * @example
 * ```tsx
 * // Simple pulse (like zespol page)
 * <LoadingBar variant="simple" size="lg" />
 *
 * // Luxury progress bar with indicator
 * <LoadingBar variant="luxury" size="md" showIndicator />
 *
 * // Minimal inline loader
 * <LoadingBar variant="minimal" size="sm" width="w-32" />
 * ```
 */
export function LoadingBar({
    variant = 'simple',
    size = 'lg',
    width,
    className,
    label = 'Loading...',
    showIndicator = true,
}: LoadingBarProps) {
    // Simple variant — pulse animation with glassmorphic card
    if (variant === 'simple') {
        return (
            <div
                className={cx('flex justify-center py-16', className)}
                role="status"
                aria-label={label}
            >
                <div
                    className={cx(
                        sizeClasses[size],
                        width ?? widthClasses[size],
                        'rounded-2xl bg-white/30 animate-pulse border border-white/20'
                    )}
                />
            </div>
        );
    }

    // Minimal variant — thin track only
    if (variant === 'minimal') {
        return (
            <div
                className={cx(
                    'inline-flex items-center gap-3',
                    width ?? 'w-full',
                    className
                )}
                role="status"
                aria-label={label}
            >
                {showIndicator && (
                    <span className="w-2.5 h-2.5 rounded-full bg-[rgba(var(--beige-richest-rgb),0.92)] shadow-[0_0_0_4px_rgba(var(--beige-richest-rgb),0.16)] animate-pulse" />
                )}
                <div className="relative flex-1 h-1.5 rounded-full overflow-hidden bg-[rgba(var(--beige-medium-rgb),0.28)]">
                    <div
                        className="absolute inset-0 -translate-x-full animate-[luxury-loader-progress_1.75s_cubic-bezier(0.32,0,0.22,1)_infinite]"
                        style={{
                            background:
                                'linear-gradient(90deg, rgba(var(--beige-richest-rgb),0.12) 0%, rgba(var(--beige-richest-rgb),0.9) 45%, rgba(var(--accent-rgb),0.72) 100%)',
                        }}
                    />
                </div>
            </div>
        );
    }

    // Luxury variant — full animated progress with dot and gradient track
    return (
        <div
            className={cx(
                'inline-flex items-center gap-3',
                width ?? 'w-[min(360px,92%)]',
                className
            )}
            role="status"
            aria-label={label}
            aria-hidden="true"
        >
            <span className="luxury-loader-progress-dot" />
            <span className="luxury-loader-progress-track" />
        </div>
    );
}

/**
 * LoadingBarContainer — Centers the loading bar with consistent spacing
 * Use this to match the layout pattern from /zespol page
 */
export function LoadingBarContainer({
    children,
    className,
}: {
    children: React.ReactNode;
    className?: string;
}) {
    return (
        <div className={cx('flex justify-center py-16', className)}>
            {children}
        </div>
    );
}

export type { LoadingBarProps, LoadingBarVariant, LoadingBarSize };
