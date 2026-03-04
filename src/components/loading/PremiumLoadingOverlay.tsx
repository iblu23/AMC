'use client';

import React, { useEffect, useRef, useCallback, useId, memo } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence, useReducedMotion, type Variants } from 'framer-motion';
import Image from 'next/image';

// =============================================================================
// TYPES & CONFIGURATION
// =============================================================================

export type LoadingAnimationVariant = 'ripple' | 'pulse' | 'orbit' | 'wave' | 'minimal';
export type LoadingProgressStyle = 'bar' | 'circular' | 'dots' | 'percent' | 'hidden';

export interface LoadingOverlayConfig {
    /** Minimum display duration in milliseconds */
    minDisplayDuration: number;
    /** Maximum loading time before timeout (ms) */
    timeoutDuration: number;
    /** Animation style for the loader */
    animationVariant: LoadingAnimationVariant;
    /** Progress indicator style */
    progressStyle: LoadingProgressStyle;
    /** Whether to show branding elements */
    showBranding: boolean;
    /** Whether to blur the background content */
    blurBackground: boolean;
    /** Whether to prevent user interaction */
    preventInteraction: boolean;
    /** Fade transition duration (ms) */
    fadeDuration: number;
    /** Custom loading text */
    loadingText?: string;
    /** Custom subtext */
    subText?: string;
    /** Enable for reduced motion preference */
    respectReducedMotion: boolean;
}

export interface PremiumLoadingOverlayProps {
    /** Whether the overlay is visible */
    isVisible: boolean;
    /** Loading progress (0-100) */
    progress?: number;
    /** Custom configuration */
    config?: Partial<LoadingOverlayConfig>;
    /** Called when overlay is dismissed */
    onDismiss?: () => void;
    /** Called when timeout occurs */
    onTimeout?: () => void;
    /** Unique identifier for aria attributes */
    id?: string;
    /** Additional CSS classes */
    className?: string;
}

const DEFAULT_CONFIG: LoadingOverlayConfig = {
    minDisplayDuration: 800,
    timeoutDuration: 30000,
    animationVariant: 'ripple',
    progressStyle: 'circular',
    showBranding: true,
    blurBackground: true,
    preventInteraction: true,
    fadeDuration: 600,
    loadingText: 'Preparing your experience',
    subText: 'Art Medical Center',
    respectReducedMotion: true,
};

// =============================================================================
// ANIMATION VARIANTS
// =============================================================================

const overlayVariants: Variants = {
    hidden: {
        opacity: 0,
        transition: { duration: 0.4, ease: 'easeInOut' },
    },
    visible: {
        opacity: 1,
        transition: { duration: 0.5, ease: 'easeInOut' },
    },
    exit: {
        opacity: 0,
        transition: { duration: 0.4, ease: 'easeIn' },
    },
};

const contentVariants: Variants = {
    hidden: { opacity: 0, y: 20, scale: 0.98 },
    visible: {
        opacity: 1,
        y: 0,
        scale: 1,
        transition: {
            duration: 0.6,
            ease: 'easeOut',
            staggerChildren: 0.1,
        },
    },
    exit: {
        opacity: 0,
        y: -10,
        transition: { duration: 0.3 },
    },
};

const itemVariants: Variants = {
    hidden: { opacity: 0, y: 10 },
    visible: {
        opacity: 1,
        y: 0,
        transition: { duration: 0.4, ease: 'easeOut' },
    },
};

// =============================================================================
// ANIMATION COMPONENTS
// =============================================================================

const RippleLoader = memo(function RippleLoader({
    shouldReduceMotion,
}: {
    shouldReduceMotion: boolean;
}) {
    if (shouldReduceMotion) {
        return (
            <div className="relative h-24 w-24 flex items-center justify-center">
                <div className="h-4 w-4 rounded-full bg-[hsl(var(--primary))]" />
            </div>
        );
    }

    return (
        <div className="relative h-24 w-24" role="presentation">
            {/* Outer rings */}
            <span className="absolute inset-0 rounded-full border border-[hsl(var(--primary))]/20" />
            <span className="absolute inset-2 rounded-full border border-[hsl(var(--primary))]/30" />
            <span className="absolute inset-4 rounded-full border border-[hsl(var(--primary))]/40" />

            {/* Spinning rings */}
            <motion.span
                className="absolute inset-0 rounded-full border-2 border-[hsl(var(--primary))]/60 border-t-transparent"
                animate={{ rotate: 360 }}
                transition={{ duration: 1.5, repeat: Infinity, ease: 'linear' }}
            />
            <motion.span
                className="absolute inset-3 rounded-full border-2 border-[hsl(var(--accent))]/50 border-b-transparent"
                animate={{ rotate: -360 }}
                transition={{ duration: 2, repeat: Infinity, ease: 'linear' }}
            />

            {/* Center pulse */}
            <motion.span
                className="absolute left-1/2 top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[hsl(var(--primary))]/70"
                animate={{
                    scale: [1, 1.5, 1],
                    opacity: [0.7, 1, 0.7],
                }}
                transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
            />

            {/* Glow effect */}
            <div
                className="absolute left-1/2 top-1/2 h-8 w-8 -translate-x-1/2 -translate-y-1/2 rounded-full blur-xl"
                style={{
                    background:
                        'radial-gradient(circle, rgba(206,162,119,0.4) 0%, transparent 70%)',
                }}
            />
        </div>
    );
});

const PulseLoader = memo(function PulseLoader({
    shouldReduceMotion,
}: {
    shouldReduceMotion: boolean;
}) {
    if (shouldReduceMotion) {
        return (
            <div className="flex gap-3">
                <div className="h-4 w-4 rounded-full bg-[hsl(var(--primary))]" />
            </div>
        );
    }

    return (
        <div className="flex gap-3" role="presentation">
            {[0, 1, 2].map((i) => (
                <motion.div
                    key={i}
                    className="h-4 w-4 rounded-full bg-gradient-to-br from-[hsl(var(--primary))] to-[hsl(var(--accent))]"
                    animate={{
                        scale: [1, 1.3, 1],
                        opacity: [0.6, 1, 0.6],
                    }}
                    transition={{
                        duration: 1.2,
                        repeat: Infinity,
                        ease: 'easeInOut',
                        delay: i * 0.2,
                    }}
                />
            ))}
        </div>
    );
});

const OrbitLoader = memo(function OrbitLoader({
    shouldReduceMotion,
}: {
    shouldReduceMotion: boolean;
}) {
    if (shouldReduceMotion) {
        return <div className="h-16 w-16 rounded-full border-2 border-[hsl(var(--primary))]/50" />;
    }

    return (
        <div className="relative h-24 w-24" role="presentation">
            {/* Outer orbit */}
            <motion.div
                className="absolute inset-0 rounded-full border border-[hsl(var(--primary))]/30"
                animate={{ rotate: 360 }}
                transition={{ duration: 8, repeat: Infinity, ease: 'linear' }}
            >
                <div className="absolute -top-1 left-1/2 h-3 w-3 -translate-x-1/2 rounded-full bg-[hsl(var(--primary))]" />
            </motion.div>

            {/* Middle orbit */}
            <motion.div
                className="absolute inset-4 rounded-full border border-[hsl(var(--accent))]/40"
                animate={{ rotate: -360 }}
                transition={{ duration: 6, repeat: Infinity, ease: 'linear' }}
            >
                <div className="absolute top-1/2 -right-1 h-2.5 w-2.5 -translate-y-1/2 rounded-full bg-[hsl(var(--accent))]" />
            </motion.div>

            {/* Center */}
            <div className="absolute inset-8 rounded-full bg-gradient-to-br from-[hsl(var(--primary))] to-[hsl(var(--accent))]" />
        </div>
    );
});

const WaveLoader = memo(function WaveLoader({
    shouldReduceMotion,
}: {
    shouldReduceMotion: boolean;
}) {
    if (shouldReduceMotion) {
        return <div className="h-2 w-16 bg-[hsl(var(--primary))]/50 rounded" />;
    }

    return (
        <div className="flex items-end gap-1 h-12" role="presentation">
            {[0, 1, 2, 3, 4].map((i) => (
                <motion.div
                    key={i}
                    className="w-2 bg-gradient-to-t from-[hsl(var(--primary))] to-[hsl(var(--accent))] rounded-full"
                    animate={{
                        height: ['20%', '80%', '20%'],
                    }}
                    transition={{
                        duration: 1,
                        repeat: Infinity,
                        ease: 'easeInOut',
                        delay: i * 0.1,
                    }}
                />
            ))}
        </div>
    );
});

const MinimalLoader = memo(function MinimalLoader({
    shouldReduceMotion,
}: {
    shouldReduceMotion: boolean;
}) {
    if (shouldReduceMotion) {
        return <div className="h-1 w-12 bg-[hsl(var(--primary))] rounded-full" />;
    }

    return (
        <div
            className="relative h-1 w-24 overflow-hidden rounded-full bg-[hsl(var(--muted))]"
            role="presentation"
        >
            <motion.div
                className="absolute inset-y-0 left-0 rounded-full bg-gradient-to-r from-[hsl(var(--primary))] to-[hsl(var(--accent))]"
                animate={{
                    left: ['0%', '100%'],
                    width: ['30%', '30%'],
                    x: ['-100%', '100%'],
                }}
                transition={{
                    duration: 1.5,
                    repeat: Infinity,
                    ease: 'easeInOut',
                }}
            />
        </div>
    );
});

// =============================================================================
// PROGRESS COMPONENTS
// =============================================================================

const CircularProgress = memo(function CircularProgress({
    progress,
    shouldReduceMotion,
}: {
    progress: number;
    shouldReduceMotion: boolean;
}) {
    const radius = 56;
    const circumference = 2 * Math.PI * radius;
    const strokeDashoffset =
        circumference - (Math.min(100, Math.max(0, progress)) / 100) * circumference;

    return (
        <div className="relative flex items-center justify-center">
            <svg
                className="h-32 w-32 -rotate-90"
                viewBox="0 0 128 128"
                role="img"
                aria-label={`${Math.round(progress)}% complete`}
            >
                {/* Background circle */}
                <circle
                    cx="64"
                    cy="64"
                    r={radius}
                    fill="none"
                    stroke="hsl(var(--muted))"
                    strokeWidth="3"
                />
                {/* Progress circle */}
                <motion.circle
                    cx="64"
                    cy="64"
                    r={radius}
                    fill="none"
                    stroke="url(#gradient)"
                    strokeWidth="3"
                    strokeLinecap="round"
                    strokeDasharray={circumference}
                    initial={shouldReduceMotion ? false : { strokeDashoffset: circumference }}
                    animate={{ strokeDashoffset }}
                    transition={{ duration: shouldReduceMotion ? 0 : 0.5, ease: 'easeOut' }}
                />
                {/* Gradient definition */}
                <defs>
                    <linearGradient id="gradient" x1="0%" y1="0%" x2="100%" y2="0%">
                        <stop offset="0%" stopColor="hsl(var(--primary))" />
                        <stop offset="100%" stopColor="hsl(var(--accent))" />
                    </linearGradient>
                </defs>
            </svg>
            <span className="absolute text-lg font-medium tabular-nums text-[hsl(var(--foreground))]">
                {Math.round(progress)}%
            </span>
        </div>
    );
});

const LinearProgress = memo(function LinearProgress({
    progress,
    shouldReduceMotion,
}: {
    progress: number;
    shouldReduceMotion: boolean;
}) {
    return (
        <div className="w-full max-w-xs">
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-[hsl(var(--muted))]">
                <motion.div
                    className="h-full rounded-full bg-gradient-to-r from-[hsl(var(--primary))] to-[hsl(var(--accent))]"
                    initial={shouldReduceMotion ? false : { width: 0 }}
                    animate={{ width: `${Math.min(100, Math.max(0, progress))}%` }}
                    transition={{ duration: shouldReduceMotion ? 0 : 0.3, ease: 'easeOut' }}
                />
            </div>
        </div>
    );
});

const DotsProgress = memo(function DotsProgress({ progress }: { progress: number }) {
    const totalDots = 10;
    const activeDots = Math.floor((progress / 100) * totalDots);

    return (
        <div className="flex gap-2" role="img" aria-label={`${Math.round(progress)}% complete`}>
            {Array.from({ length: totalDots }).map((_, i) => (
                <motion.div
                    key={i}
                    className={`h-2 w-2 rounded-full transition-colors duration-300 ${
                        i < activeDots
                            ? 'bg-gradient-to-br from-[hsl(var(--primary))] to-[hsl(var(--accent))]'
                            : 'bg-[hsl(var(--muted))]'
                    }`}
                    initial={false}
                    animate={{ scale: i < activeDots ? 1 : 0.8 }}
                />
            ))}
        </div>
    );
});

const PercentProgress = memo(function PercentProgress({ progress }: { progress: number }) {
    return (
        <span className="text-3xl font-light tabular-nums text-[hsl(var(--foreground))]">
            {Math.round(progress)}
            <span className="text-lg text-[hsl(var(--muted-foreground))]">%</span>
        </span>
    );
});

// =============================================================================
// MAIN COMPONENT
// =============================================================================

export const PremiumLoadingOverlay = memo(function PremiumLoadingOverlay({
    isVisible,
    progress = 0,
    config: userConfig,
    onDismiss,
    onTimeout,
    id: providedId,
    className = '',
}: PremiumLoadingOverlayProps) {
    const config = { ...DEFAULT_CONFIG, ...userConfig };
    const uniqueId = useId();
    const overlayId = providedId || `loading-overlay-${uniqueId}`;
    const titleId = `${overlayId}-title`;
    const descriptionId = `${overlayId}-description`;

    const shouldReduceMotion = useReducedMotion() ?? false;
    const effectiveReducedMotion = config.respectReducedMotion && shouldReduceMotion;

    const mountTimeRef = useRef<number>(Date.now());
    const timeoutRef = useRef<NodeJS.Timeout | null>(null);
    const [, setCanDismiss] = React.useState(false);
    const [isDismissing, setIsDismissing] = React.useState(false);
    const [hasLogoError, setHasLogoError] = React.useState(false);
    const previouslyFocusedRef = useRef<HTMLElement | null>(null);
    const overlayRef = useRef<HTMLDivElement>(null);

    // Handle minimum display duration
    useEffect(() => {
        if (isVisible) {
            mountTimeRef.current = Date.now();
            setCanDismiss(false);
            setIsDismissing(false);
            setHasLogoError(false);

            const timer = setTimeout(() => {
                setCanDismiss(true);
            }, config.minDisplayDuration);

            return () => clearTimeout(timer);
        }
    }, [isVisible, config.minDisplayDuration]);

    // Handle timeout
    useEffect(() => {
        if (isVisible && config.timeoutDuration > 0) {
            timeoutRef.current = setTimeout(() => {
                onTimeout?.();
            }, config.timeoutDuration);

            return () => {
                if (timeoutRef.current) {
                    clearTimeout(timeoutRef.current);
                }
            };
        }
    }, [isVisible, config.timeoutDuration, onTimeout]);

    // Focus management
    useEffect(() => {
        if (isVisible) {
            // Store previously focused element
            previouslyFocusedRef.current = document.activeElement as HTMLElement;

            // Focus the overlay when it appears
            const timer = setTimeout(() => {
                overlayRef.current?.focus();
            }, 100);

            // Prevent body scroll
            document.body.style.overflow = 'hidden';
            document.body.style.touchAction = 'none';

            return () => clearTimeout(timer);
        } else if (previouslyFocusedRef.current) {
            // Restore scroll
            document.body.style.overflow = '';
            document.body.style.touchAction = '';

            // Restore focus after dismiss
            if (!isDismissing) {
                setTimeout(() => {
                    previouslyFocusedRef.current?.focus();
                }, 0);
            }
        }
    }, [isVisible, isDismissing]);

    // Handle keyboard interaction
    const handleKeyDown = useCallback(
        (e: React.KeyboardEvent) => {
            if (e.key === 'Escape' && !config.preventInteraction) {
                onDismiss?.();
            }
        },
        [config.preventInteraction, onDismiss]
    );

    // Render animation variant
    const renderLoader = () => {
        const props = { shouldReduceMotion: effectiveReducedMotion };
        switch (config.animationVariant) {
            case 'pulse':
                return <PulseLoader {...props} />;
            case 'orbit':
                return <OrbitLoader {...props} />;
            case 'wave':
                return <WaveLoader {...props} />;
            case 'minimal':
                return <MinimalLoader {...props} />;
            case 'ripple':
            default:
                return <RippleLoader {...props} />;
        }
    };

    // Render progress indicator
    const renderProgress = () => {
        if (config.progressStyle === 'hidden') return null;

        const props = { progress, shouldReduceMotion: effectiveReducedMotion };
        switch (config.progressStyle) {
            case 'bar':
                return <LinearProgress {...props} />;
            case 'dots':
                return <DotsProgress progress={progress} />;
            case 'percent':
                return <PercentProgress progress={progress} />;
            case 'circular':
            default:
                return <CircularProgress {...props} />;
        }
    };

    // Prevent click propagation
    const handleClick = useCallback(
        (e: React.MouseEvent) => {
            if (config.preventInteraction) {
                e.preventDefault();
                e.stopPropagation();
            }
        },
        [config.preventInteraction]
    );

    if (typeof window === 'undefined') return null;

    const overlay = (
        <AnimatePresence mode="wait">
            {isVisible && (
                <motion.div
                    ref={overlayRef}
                    id={overlayId}
                    role="alert"
                    aria-live="polite"
                    aria-busy="true"
                    aria-labelledby={titleId}
                    aria-describedby={descriptionId}
                    tabIndex={-1}
                    className={`
                        fixed inset-0 z-[2147483647]
                        flex items-center justify-center
                        ${config.blurBackground ? 'backdrop-blur-xl' : ''}
                        ${className}
                    `}
                    style={{
                        background:
                            'linear-gradient(135deg, rgba(240,232,239,0.98) 0%, rgba(237,232,245,0.98) 50%, rgba(240,232,239,0.98) 100%)',
                    }}
                    variants={effectiveReducedMotion ? undefined : overlayVariants}
                    initial="hidden"
                    animate="visible"
                    exit="exit"
                    onClick={handleClick}
                    onKeyDown={handleKeyDown}
                >
                    {/* Ambient glow effects */}
                    <div
                        className="absolute inset-0 overflow-hidden pointer-events-none"
                        aria-hidden="true"
                    >
                        <motion.div
                            className="absolute -top-1/2 -left-1/2 w-full h-full rounded-full blur-3xl"
                            style={{
                                background:
                                    'radial-gradient(circle, rgba(206,162,119,0.15) 0%, transparent 60%)',
                            }}
                            animate={
                                effectiveReducedMotion
                                    ? undefined
                                    : {
                                          x: [0, 100, 0],
                                          y: [0, 50, 0],
                                      }
                            }
                            transition={{ duration: 20, repeat: Infinity, ease: 'linear' }}
                        />
                        <motion.div
                            className="absolute -bottom-1/2 -right-1/2 w-full h-full rounded-full blur-3xl"
                            style={{
                                background:
                                    'radial-gradient(circle, rgba(165,143,164,0.12) 0%, transparent 60%)',
                            }}
                            animate={
                                effectiveReducedMotion
                                    ? undefined
                                    : {
                                          x: [0, -100, 0],
                                          y: [0, -50, 0],
                                      }
                            }
                            transition={{ duration: 25, repeat: Infinity, ease: 'linear' }}
                        />
                    </div>

                    {/* Main content */}
                    <motion.div
                        className="relative z-10 flex flex-col items-center gap-8 text-center px-6"
                        variants={effectiveReducedMotion ? undefined : contentVariants}
                        initial="hidden"
                        animate="visible"
                        exit="exit"
                    >
                        {/* Logo/Branding */}
                        {config.showBranding && (
                            <motion.div
                                variants={effectiveReducedMotion ? undefined : itemVariants}
                            >
                                <div className="relative">
                                    {hasLogoError ? (
                                        <div
                                            className="text-4xl md:text-5xl font-light tracking-wider"
                                            style={{ fontFamily: 'var(--font-heading, serif)' }}
                                        >
                                            <span className="text-[hsl(var(--foreground))]">
                                                AMC
                                            </span>
                                        </div>
                                    ) : (
                                        <div className="relative w-20 h-20 md:w-24 md:h-24">
                                            <Image
                                                src="/listlogo.png"
                                                alt="Art Medical Center"
                                                fill
                                                className="object-contain"
                                                priority
                                                onError={() => {
                                                    setHasLogoError(true);
                                                }}
                                            />
                                        </div>
                                    )}
                                    <motion.div
                                        className="absolute -bottom-2 left-0 right-0 h-px bg-gradient-to-r from-transparent via-[hsl(var(--primary))]/40 to-transparent"
                                        initial={effectiveReducedMotion ? false : { scaleX: 0 }}
                                        animate={{ scaleX: 1 }}
                                        transition={{ delay: 0.3, duration: 0.8 }}
                                    />
                                </div>
                            </motion.div>
                        )}

                        {/* Loader animation */}
                        <motion.div
                            variants={effectiveReducedMotion ? undefined : itemVariants}
                            className="py-4"
                        >
                            {renderLoader()}
                        </motion.div>

                        {/* Progress indicator */}
                        {config.progressStyle !== 'hidden' && (
                            <motion.div
                                variants={effectiveReducedMotion ? undefined : itemVariants}
                            >
                                {renderProgress()}
                            </motion.div>
                        )}

                        {/* Text content */}
                        <motion.div
                            variants={effectiveReducedMotion ? undefined : itemVariants}
                            className="space-y-2"
                        >
                            <h2
                                id={titleId}
                                className="text-base md:text-lg font-medium tracking-wide text-[hsl(var(--foreground))]"
                            >
                                {config.loadingText}
                            </h2>
                            <p
                                id={descriptionId}
                                className="text-xs md:text-sm uppercase tracking-[0.15em] text-[hsl(var(--muted-foreground))]"
                            >
                                {config.subText}
                            </p>
                        </motion.div>

                        {/* Loading status for screen readers */}
                        <span className="sr-only" role="status">
                            {config.loadingText}, {Math.round(progress)}% complete
                        </span>
                    </motion.div>

                    {/* Click blocker */}
                    {config.preventInteraction && (
                        <div
                            className="absolute inset-0 cursor-wait"
                            aria-hidden="true"
                            onClick={(e) => {
                                e.preventDefault();
                                e.stopPropagation();
                            }}
                        />
                    )}
                </motion.div>
            )}
        </AnimatePresence>
    );

    return createPortal(overlay, document.body);
});

export default PremiumLoadingOverlay;
