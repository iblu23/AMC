'use client';

import React, { useEffect, useRef, useCallback, useId, useState, memo } from 'react';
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
    /** Delay (ms) before showing the overlay. Loads completing within this window skip display entirely. */
    delayThreshold?: number;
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
    fadeDuration: 500,
    loadingText: 'Preparing your experience',
    subText: 'Art Medical Center',
    respectReducedMotion: true,
    delayThreshold: 500,
};

// =============================================================================
// SVG CONSTANTS
// =============================================================================

const SVG_VIEWBOX = 200;
const CENTER = SVG_VIEWBOX / 2;
const PROGRESS_RADIUS = 82;
const PROGRESS_STROKE = 2;
const CIRCUMFERENCE = 2 * Math.PI * PROGRESS_RADIUS;
const SHIMMER_RADIUS = 89;

/** Luxury easing: smooth deceleration curve */
const LUXURY_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

// =============================================================================
// ANIMATION VARIANTS
// =============================================================================

const overlayVariants: Variants = {
    hidden: { opacity: 0 },
    visible: {
        opacity: 1,
        transition: { duration: 0.7, ease: LUXURY_EASE },
    },
    exit: {
        opacity: 0,
        transition: { duration: 0.5, ease: LUXURY_EASE },
    },
};

const contentVariants: Variants = {
    hidden: { opacity: 0, scale: 0.97 },
    visible: {
        opacity: 1,
        scale: 1,
        transition: {
            duration: 0.8,
            ease: LUXURY_EASE,
            staggerChildren: 0.15,
        },
    },
    exit: {
        opacity: 0,
        scale: 0.98,
        transition: { duration: 0.4, ease: LUXURY_EASE },
    },
};

const itemVariants: Variants = {
    hidden: { opacity: 0, y: 14 },
    visible: {
        opacity: 1,
        y: 0,
        transition: { duration: 0.6, ease: LUXURY_EASE },
    },
};

// =============================================================================
// PROGRESS RING — SVG circle that fills around the centered logo
// =============================================================================

const ProgressRingSVG = memo(function ProgressRingSVG({
    progress,
    shouldReduceMotion,
    uniqueId,
}: {
    progress: number;
    shouldReduceMotion: boolean;
    uniqueId: string;
}) {
    const clamped = Math.min(100, Math.max(0, progress));
    const offset = CIRCUMFERENCE - (clamped / 100) * CIRCUMFERENCE;

    // Glow-dot position at the leading edge (SVG coordinate space before -90° rotation)
    const angle = (clamped / 100) * 2 * Math.PI;
    const dotX = CENTER + PROGRESS_RADIUS * Math.cos(angle);
    const dotY = CENTER + PROGRESS_RADIUS * Math.sin(angle);

    const gradientId = `ring-grad-${uniqueId}`;
    const glowFilterId = `dot-glow-${uniqueId}`;
    const ringGlowId = `ring-glow-${uniqueId}`;

    return (
        <svg
            className="absolute inset-0 w-full h-full"
            viewBox={`0 0 ${SVG_VIEWBOX} ${SVG_VIEWBOX}`}
            fill="none"
            aria-hidden="true"
            style={{ transform: 'rotate(-90deg)' }}
        >
            <defs>
                {/* Gradient: brand purple → gold → purple */}
                <linearGradient id={gradientId} x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop
                        offset="0%"
                        style={{ stopColor: 'rgba(var(--primary-rgb), 1)', stopOpacity: 0.7 }}
                    />
                    <stop
                        offset="50%"
                        style={{
                            stopColor: 'rgba(var(--beige-richest-rgb), 1)',
                            stopOpacity: 1,
                        }}
                    />
                    <stop
                        offset="100%"
                        style={{ stopColor: 'rgba(var(--primary-rgb), 1)', stopOpacity: 0.5 }}
                    />
                </linearGradient>

                {/* Glow filter for the leading-edge dot */}
                <filter id={glowFilterId} x="-50%" y="-50%" width="200%" height="200%">
                    <feGaussianBlur stdDeviation="3.5" result="blur" />
                    <feMerge>
                        <feMergeNode in="blur" />
                        <feMergeNode in="SourceGraphic" />
                    </feMerge>
                </filter>

                {/* Subtle glow on the progress arc */}
                <filter id={ringGlowId} x="-20%" y="-20%" width="140%" height="140%">
                    <feGaussianBlur stdDeviation="2" result="blur" />
                    <feMerge>
                        <feMergeNode in="blur" />
                        <feMergeNode in="SourceGraphic" />
                    </feMerge>
                </filter>
            </defs>

            {/* Track ring (subtle background guide) */}
            <circle
                cx={CENTER}
                cy={CENTER}
                r={PROGRESS_RADIUS}
                style={{ stroke: 'rgba(var(--border-rgb), 0.12)' }}
                strokeWidth={1}
                fill="none"
            />

            {/* Progress arc */}
            <motion.circle
                cx={CENTER}
                cy={CENTER}
                r={PROGRESS_RADIUS}
                style={{
                    stroke: `url(#${gradientId})`,
                    filter: `url(#${ringGlowId})`,
                }}
                strokeWidth={PROGRESS_STROKE}
                strokeLinecap="round"
                strokeDasharray={CIRCUMFERENCE}
                fill="none"
                initial={shouldReduceMotion ? false : { strokeDashoffset: CIRCUMFERENCE }}
                animate={{ strokeDashoffset: offset }}
                transition={{
                    duration: shouldReduceMotion ? 0 : 0.8,
                    ease: LUXURY_EASE,
                }}
            />

            {/* Pulsing glow dot at the progress leading edge */}
            {clamped > 2 && clamped < 99 && !shouldReduceMotion && (
                <motion.circle
                    cx={dotX}
                    cy={dotY}
                    r={3.5}
                    style={{
                        fill: 'rgba(var(--beige-richest-rgb), 1)',
                        filter: `url(#${glowFilterId})`,
                    }}
                    animate={{ opacity: [0.5, 1, 0.5] }}
                    transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
                />
            )}
        </svg>
    );
});

// =============================================================================
// DECORATIVE SHIMMER RING — slowly rotating dashed accent circle
// =============================================================================

const ShimmerRing = memo(function ShimmerRing({
    shouldReduceMotion,
}: {
    shouldReduceMotion: boolean;
}) {
    if (shouldReduceMotion) return null;

    return (
        <motion.div
            className="absolute inset-0"
            animate={{ rotate: 360 }}
            transition={{ duration: 45, repeat: Infinity, ease: 'linear' }}
            aria-hidden="true"
        >
            <svg
                className="w-full h-full"
                viewBox={`0 0 ${SVG_VIEWBOX} ${SVG_VIEWBOX}`}
                fill="none"
            >
                <circle
                    cx={CENTER}
                    cy={CENTER}
                    r={SHIMMER_RADIUS}
                    style={{ stroke: 'rgba(var(--beige-richest-rgb), 0.08)' }}
                    strokeWidth={0.5}
                    strokeDasharray="3 10"
                    fill="none"
                />
            </svg>
        </motion.div>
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
    const descriptionId = `${overlayId}-desc`;

    const shouldReduceMotion = useReducedMotion() ?? false;
    const effectiveReducedMotion = config.respectReducedMotion && shouldReduceMotion;

    const overlayRef = useRef<HTMLDivElement>(null);
    const previouslyFocusedRef = useRef<HTMLElement | null>(null);
    const timeoutTimerRef = useRef<NodeJS.Timeout | null>(null);
    const showTimerRef = useRef<NodeJS.Timeout | null>(null);
    const hideTimerRef = useRef<NodeJS.Timeout | null>(null);
    const renderStartRef = useRef<number>(0);
    const configRef = useRef(config);
    configRef.current = config;

    const [shouldRender, setShouldRender] = useState(false);
    const [hasLogoError, setHasLogoError] = useState(false);

    // ── Intelligent delay & minimum-display enforcement ─────────────────────
    // Brief loads (<delayThreshold ms) never flash the overlay; once shown, the
    // overlay stays for at least minDisplayDuration before fading out.
    useEffect(() => {
        if (isVisible) {
            // Cancel any pending hide so a re-triggered load keeps the overlay up
            if (hideTimerRef.current) {
                clearTimeout(hideTimerRef.current);
                hideTimerRef.current = null;
            }

            const delay = configRef.current.delayThreshold ?? 500;
            showTimerRef.current = setTimeout(() => {
                renderStartRef.current = Date.now();
                setShouldRender(true);
            }, delay);
        } else {
            // Cancel pending show — load completed before delay elapsed
            if (showTimerRef.current) {
                clearTimeout(showTimerRef.current);
                showTimerRef.current = null;
            }

            // If overlay was already rendered, enforce minimum display time
            if (renderStartRef.current > 0) {
                const elapsed = Date.now() - renderStartRef.current;
                const minDisplay = configRef.current.minDisplayDuration;
                const remaining = Math.max(0, minDisplay - elapsed);

                hideTimerRef.current = setTimeout(() => {
                    setShouldRender(false);
                    renderStartRef.current = 0;
                }, remaining);
            }
        }

        return () => {
            if (showTimerRef.current) clearTimeout(showTimerRef.current);
            if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
        };
    }, [isVisible]);

    // ── Timeout handler ─────────────────────────────────────────────────────
    useEffect(() => {
        if (shouldRender && config.timeoutDuration > 0) {
            timeoutTimerRef.current = setTimeout(() => {
                onTimeout?.();
            }, config.timeoutDuration);
            return () => {
                if (timeoutTimerRef.current) clearTimeout(timeoutTimerRef.current);
            };
        }
    }, [shouldRender, config.timeoutDuration, onTimeout]);

    // ── Focus management & scroll lock ──────────────────────────────────────
    useEffect(() => {
        if (shouldRender) {
            previouslyFocusedRef.current = document.activeElement as HTMLElement;
            const timer = setTimeout(() => overlayRef.current?.focus(), 120);
            document.body.style.overflow = 'hidden';
            document.body.style.touchAction = 'none';
            return () => clearTimeout(timer);
        } else {
            document.body.style.overflow = '';
            document.body.style.touchAction = '';
            if (previouslyFocusedRef.current) {
                setTimeout(() => previouslyFocusedRef.current?.focus(), 0);
            }
        }
    }, [shouldRender]);

    // ── Keyboard & click handlers ───────────────────────────────────────────
    const handleKeyDown = useCallback(
        (e: React.KeyboardEvent) => {
            if (e.key === 'Escape' && !config.preventInteraction) {
                onDismiss?.();
            }
        },
        [config.preventInteraction, onDismiss]
    );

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
            {shouldRender && (
                <motion.div
                    key="premium-loading-overlay"
                    ref={overlayRef}
                    id={overlayId}
                    role="alert"
                    aria-live="polite"
                    aria-busy="true"
                    aria-labelledby={titleId}
                    aria-describedby={descriptionId}
                    tabIndex={-1}
                    className={`navigation-loading-overlay fixed inset-0 z-[2147483647] flex items-center justify-center ${config.blurBackground ? 'backdrop-blur-md' : ''} ${className}`.trim()}
                    style={{
                        background: config.blurBackground
                            ? 'linear-gradient(135deg, rgba(var(--background-rgb), 0.82) 0%, rgba(var(--card-rgb), 0.78) 50%, rgba(var(--background-rgb), 0.82) 100%)'
                            : 'transparent',
                    }}
                    variants={effectiveReducedMotion ? undefined : overlayVariants}
                    initial="hidden"
                    animate="visible"
                    exit="exit"
                    onClick={handleClick}
                    onKeyDown={handleKeyDown}
                >
                    {/* ── Ambient glow effects ──────────────────────────────── */}
                    <div
                        className="absolute inset-0 overflow-hidden pointer-events-none"
                        aria-hidden="true"
                    >
                        <motion.div
                            className="absolute w-[60%] h-[60%] rounded-full"
                            style={{
                                top: '5%',
                                left: '10%',
                                opacity: 0.25,
                                background:
                                    'radial-gradient(circle, rgba(var(--beige-richest-rgb), 0.2) 0%, transparent 70%)',
                                filter: 'blur(80px)',
                            }}
                            animate={
                                effectiveReducedMotion
                                    ? undefined
                                    : { x: [0, 40, 0], y: [0, 25, 0] }
                            }
                            transition={{
                                duration: 22,
                                repeat: Infinity,
                                ease: 'linear',
                            }}
                        />
                        <motion.div
                            className="absolute w-[50%] h-[50%] rounded-full"
                            style={{
                                bottom: '5%',
                                right: '10%',
                                opacity: 0.15,
                                background:
                                    'radial-gradient(circle, rgba(var(--accent-rgb), 0.15) 0%, transparent 70%)',
                                filter: 'blur(60px)',
                            }}
                            animate={
                                effectiveReducedMotion
                                    ? undefined
                                    : { x: [0, -30, 0], y: [0, -20, 0] }
                            }
                            transition={{
                                duration: 28,
                                repeat: Infinity,
                                ease: 'linear',
                            }}
                        />
                    </div>

                    {/* ── Main content ──────────────────────────────────────── */}
                    <motion.div
                        className="navigation-loading-overlay__content relative z-10 flex flex-col items-center gap-6 md:gap-8 text-center px-6"
                        variants={effectiveReducedMotion ? undefined : contentVariants}
                        initial="hidden"
                        animate="visible"
                        exit="exit"
                    >
                        {/* Progress ring + centered logo */}
                        <motion.div
                            variants={effectiveReducedMotion ? undefined : itemVariants}
                            className="relative w-40 h-40 sm:w-44 sm:h-44 md:w-52 md:h-52"
                        >
                            {/* Decorative shimmer ring */}
                            <ShimmerRing shouldReduceMotion={effectiveReducedMotion} />

                            {/* Progress arc around the logo */}
                            <ProgressRingSVG
                                progress={progress}
                                shouldReduceMotion={effectiveReducedMotion}
                                uniqueId={uniqueId}
                            />

                            {/* Logo at the centre of the ring */}
                            <div className="absolute inset-0 flex items-center justify-center">
                                {config.showBranding && (
                                    <div className="relative">
                                        {hasLogoError ? (
                                            <span
                                                className="text-3xl sm:text-4xl md:text-5xl font-light tracking-[0.15em]"
                                                style={{
                                                    fontFamily: 'var(--font-heading, serif)',
                                                    color: 'rgba(var(--foreground-rgb), 0.85)',
                                                }}
                                            >
                                                AMC
                                            </span>
                                        ) : (
                                            <motion.div
                                                className="relative w-14 h-14 sm:w-16 sm:h-16 md:w-[4.5rem] md:h-[4.5rem]"
                                                animate={
                                                    effectiveReducedMotion
                                                        ? undefined
                                                        : {
                                                              scale: [1, 1.02, 1],
                                                              opacity: [0.92, 1, 0.92],
                                                          }
                                                }
                                                transition={{
                                                    duration: 3,
                                                    repeat: Infinity,
                                                    ease: 'easeInOut',
                                                }}
                                            >
                                                <Image
                                                    src="/Kwiatek.png"
                                                    alt="Art Medical Center"
                                                    fill
                                                    className="object-contain drop-shadow-sm"
                                                    priority
                                                    onError={() => setHasLogoError(true)}
                                                />
                                            </motion.div>
                                        )}

                                        {/* Ambient glow behind logo */}
                                        <div
                                            className="absolute inset-[-60%] rounded-full -z-10"
                                            style={{
                                                opacity: 0.2,
                                                background:
                                                    'radial-gradient(circle, rgba(var(--beige-richest-rgb), 0.35) 0%, transparent 65%)',
                                                filter: 'blur(16px)',
                                            }}
                                        />
                                    </div>
                                )}
                            </div>
                        </motion.div>

                        {/* Text content */}
                        <motion.div
                            variants={effectiveReducedMotion ? undefined : itemVariants}
                            className="space-y-2"
                        >
                            <h2
                                id={titleId}
                                className="text-sm sm:text-base md:text-lg font-medium tracking-wide"
                                style={{ color: 'rgba(var(--foreground-rgb), 0.8)' }}
                            >
                                {config.loadingText}
                            </h2>
                            <p
                                id={descriptionId}
                                className="text-[0.6rem] sm:text-[0.65rem] md:text-xs uppercase tracking-[0.2em] font-light"
                                style={{ color: 'rgba(var(--muted-foreground-rgb), 0.6)' }}
                            >
                                {config.subText}
                            </p>
                        </motion.div>

                        {/* Screen reader status */}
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
