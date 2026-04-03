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
const OVERLAY_BACKGROUND =
    'radial-gradient(circle at top right, rgba(243,232,255,0.5) 0%, transparent 32%), radial-gradient(circle at bottom left, rgba(255,244,230,0.7) 0%, transparent 38%), linear-gradient(145deg, rgba(255,253,250,0.96) 0%, rgba(248,241,236,0.94) 52%, rgba(242,233,240,0.94) 100%)';
const PANEL_BACKGROUND =
    'linear-gradient(160deg, rgba(255,253,250,0.84) 0%, rgba(252,248,242,0.78) 46%, rgba(250,245,238,0.72) 100%)';
const PANEL_BORDER = '1px solid rgba(206,163,120,0.22)';
const DECORATIVE_LINE =
    'linear-gradient(90deg, transparent 0%, rgba(174,145,157,0.45) 14%, rgba(151,124,137,0.52) 34%, rgba(119,82,98,0.5) 54%, rgba(91,59,74,0.48) 76%, transparent 100%)';
const PANEL_SHIMMER =
    'linear-gradient(120deg, transparent 20%, rgba(206,163,120,0.2) 36%, rgba(255,253,250,0.42) 44%, rgba(206,163,120,0.18) 52%, transparent 68%)';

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
                        background: config.blurBackground ? OVERLAY_BACKGROUND : 'transparent',
                    }}
                    variants={effectiveReducedMotion ? undefined : overlayVariants}
                    initial="hidden"
                    animate="visible"
                    exit="exit"
                    onClick={handleClick}
                    onKeyDown={handleKeyDown}
                >
                    <div
                        className="absolute inset-0 opacity-40 pointer-events-none"
                        aria-hidden="true"
                        style={{
                            backgroundImage:
                                'linear-gradient(rgba(255,255,255,0.14) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.12) 1px, transparent 1px)',
                            backgroundSize: '72px 72px',
                            maskImage:
                                'radial-gradient(circle at center, black 30%, rgba(0,0,0,0.4) 68%, transparent 100%)',
                            WebkitMaskImage:
                                'radial-gradient(circle at center, black 30%, rgba(0,0,0,0.4) 68%, transparent 100%)',
                        }}
                    />

                    {/* ── Ambient glow effects ──────────────────────────────── */}
                    <div
                        className="absolute inset-0 overflow-hidden pointer-events-none"
                        aria-hidden="true"
                    >
                        <motion.div
                            className="absolute w-[60%] h-[60%] rounded-full"
                            style={{
                                top: '4%',
                                left: '8%',
                                opacity: 0.28,
                                background:
                                    'radial-gradient(circle, rgba(206,163,120,0.2) 0%, transparent 70%)',
                                filter: 'blur(96px)',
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
                                right: '8%',
                                opacity: 0.18,
                                background:
                                    'radial-gradient(circle, rgba(119,82,98,0.16) 0%, transparent 70%)',
                                filter: 'blur(72px)',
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
                        className="navigation-loading-overlay__content relative z-10 w-full max-w-[34rem] px-5 sm:px-6"
                        variants={effectiveReducedMotion ? undefined : contentVariants}
                        initial="hidden"
                        animate="visible"
                        exit="exit"
                    >
                        <div
                            className="relative overflow-hidden rounded-[2rem] px-6 py-8 shadow-[0_24px_80px_rgba(46,25,43,0.12)] sm:px-8 sm:py-10"
                            style={{
                                background: PANEL_BACKGROUND,
                                border: PANEL_BORDER,
                                boxShadow:
                                    '0 1px 0 rgba(255,255,255,0.94) inset, 0 12px 36px rgba(46,25,43,0.07), 0 32px 90px rgba(46,25,43,0.08)',
                                backdropFilter: 'blur(24px) saturate(1.4) brightness(1.02)',
                                WebkitBackdropFilter: 'blur(24px) saturate(1.4) brightness(1.02)',
                            }}
                        >
                            <div
                                className="pointer-events-none absolute inset-0 opacity-[0.85]"
                                aria-hidden="true"
                                style={{
                                    background:
                                        'radial-gradient(circle at 14% 16%, rgba(255,255,255,0.66) 0%, transparent 24%), radial-gradient(circle at 84% 88%, rgba(206,163,120,0.08) 0%, transparent 26%)',
                                }}
                            />
                            <div
                                className="pointer-events-none absolute inset-0 opacity-70"
                                aria-hidden="true"
                                style={{
                                    backgroundImage: PANEL_SHIMMER,
                                    backgroundSize: '200% 100%',
                                    animation: effectiveReducedMotion
                                        ? undefined
                                        : 'amcPremiumLoaderShimmer 6s ease-in-out infinite',
                                }}
                            />
                            <div
                                className="pointer-events-none absolute inset-x-8 top-0 h-px"
                                aria-hidden="true"
                                style={{ background: DECORATIVE_LINE }}
                            />
                            <div
                                className="pointer-events-none absolute inset-x-8 bottom-0 h-px"
                                aria-hidden="true"
                                style={{ background: DECORATIVE_LINE }}
                            />

                            <div className="relative z-10 flex flex-col items-center gap-8 text-center">
                                <motion.div
                                    variants={effectiveReducedMotion ? undefined : itemVariants}
                                    className="relative flex h-[13.5rem] w-[13.5rem] items-center justify-center sm:h-[15rem] sm:w-[15rem]"
                                >
                                    <span
                                        aria-hidden="true"
                                        className="absolute inset-5 rounded-full blur-3xl"
                                        style={{
                                            background:
                                                'radial-gradient(circle, rgba(206,163,120,0.18) 0%, rgba(119,82,98,0.08) 48%, transparent 76%)',
                                        }}
                                    />
                                    <span
                                        aria-hidden="true"
                                        className="absolute inset-0 rounded-full border border-white/45"
                                        style={{
                                            boxShadow:
                                                '0 0 0 1px rgba(206,163,120,0.16) inset, 0 0 30px rgba(206,163,120,0.08)',
                                        }}
                                    />
                                    <span
                                        aria-hidden="true"
                                        className="absolute inset-3 rounded-full border border-[rgba(119,82,98,0.2)]"
                                    />

                                    <ShimmerRing shouldReduceMotion={effectiveReducedMotion} />
                                    <ProgressRingSVG
                                        progress={progress}
                                        shouldReduceMotion={effectiveReducedMotion}
                                        uniqueId={uniqueId}
                                    />

                                    <motion.div
                                        className="relative h-[7.4rem] w-[7.4rem] overflow-hidden rounded-[2rem] border border-white/50 sm:h-[8.4rem] sm:w-[8.4rem]"
                                        animate={
                                            effectiveReducedMotion
                                                ? undefined
                                                : { rotate: [12, 8, 12], y: [0, -10, 0] }
                                        }
                                        transition={{
                                            duration: 4.8,
                                            repeat: Infinity,
                                            ease: LUXURY_EASE,
                                        }}
                                        style={{
                                            background:
                                                'linear-gradient(160deg, rgba(255,255,255,0.78) 0%, rgba(252,248,242,0.42) 48%, rgba(250,245,238,0.68) 100%)',
                                            boxShadow:
                                                '0 0 0 1px rgba(206,163,120,0.2) inset, 0 20px 36px rgba(46,25,43,0.12), inset 0 1px 0 rgba(255,255,255,0.9)',
                                        }}
                                    >
                                        <span
                                            className="absolute inset-[14%] rounded-[1.6rem]"
                                            style={{
                                                background:
                                                    'linear-gradient(145deg, rgba(255,255,255,0.5) 0%, rgba(255,255,255,0.12) 45%, rgba(206,163,120,0.16) 100%)',
                                                boxShadow: '0 0 0 1px rgba(255,255,255,0.28) inset',
                                            }}
                                        />
                                        <span
                                            className="absolute inset-x-[18%] top-[14%] h-[38%] rounded-full"
                                            style={{
                                                background:
                                                    'linear-gradient(180deg, rgba(255,255,255,0.58) 0%, rgba(255,255,255,0.06) 100%)',
                                                filter: 'blur(1px)',
                                            }}
                                        />

                                        {config.showBranding && (
                                            <div className="absolute inset-0 flex items-center justify-center">
                                                {hasLogoError ? (
                                                    <span
                                                        className="text-3xl sm:text-4xl md:text-5xl font-light tracking-[0.15em]"
                                                        style={{
                                                            fontFamily:
                                                                'var(--font-heading, serif)',
                                                            color: 'rgba(46,25,43,0.84)',
                                                        }}
                                                    >
                                                        AMC
                                                    </span>
                                                ) : (
                                                    <motion.div
                                                        className="relative h-14 w-14 sm:h-16 sm:w-16 md:h-[4.5rem] md:w-[4.5rem]"
                                                        animate={
                                                            effectiveReducedMotion
                                                                ? undefined
                                                                : {
                                                                      scale: [0.98, 1.02, 0.98],
                                                                      opacity: [0.9, 1, 0.9],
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
                                            </div>
                                        )}

                                        <span
                                            className="absolute bottom-[18%] left-1/2 h-8 w-px -translate-x-1/2"
                                            style={{
                                                background:
                                                    'linear-gradient(180deg, rgba(255,255,255,0) 0%, rgba(206,163,120,0.68) 100%)',
                                                boxShadow: '0 0 12px rgba(206,163,120,0.36)',
                                            }}
                                        />
                                    </motion.div>
                                </motion.div>

                                <motion.div
                                    variants={effectiveReducedMotion ? undefined : itemVariants}
                                    className="space-y-3"
                                >
                                    <p
                                        className="text-[0.72rem] font-medium uppercase tracking-[0.22em]"
                                        style={{
                                            fontFamily: 'var(--font-body, sans-serif)',
                                            color: 'rgba(46,25,43,0.72)',
                                        }}
                                    >
                                        {config.subText}
                                    </p>
                                    <div className="space-y-2">
                                        <h2
                                            id={titleId}
                                            className="text-3xl leading-[1.14] sm:text-[2.35rem]"
                                            style={{
                                                fontFamily: 'var(--font-heading, serif)',
                                                color: 'rgb(119, 82, 98)',
                                                letterSpacing: '-0.02em',
                                            }}
                                        >
                                            {config.loadingText}
                                        </h2>
                                        <p
                                            id={descriptionId}
                                            className="mx-auto max-w-md text-sm leading-7 sm:text-[0.98rem]"
                                            style={{
                                                fontFamily: 'var(--font-body, sans-serif)',
                                                color: 'rgba(46,25,43,0.84)',
                                            }}
                                        >
                                            Curating a calm, polished transition with elevated
                                            detail, fluid motion, and a luxury clinical finish.
                                        </p>
                                    </div>
                                </motion.div>

                                <motion.div
                                    variants={effectiveReducedMotion ? undefined : itemVariants}
                                    className="flex items-center gap-3"
                                    aria-hidden="true"
                                >
                                    <span
                                        className="h-2.5 w-2.5 rounded-full"
                                        style={{
                                            background: 'rgba(119,82,98,0.88)',
                                            boxShadow: '0 0 16px rgba(119,82,98,0.22)',
                                        }}
                                    />
                                    <span
                                        className="h-2.5 w-2.5 rounded-full"
                                        style={{
                                            background: 'rgba(206,163,120,0.88)',
                                            boxShadow: '0 0 16px rgba(206,163,120,0.26)',
                                        }}
                                    />
                                    <span
                                        className="h-2.5 w-2.5 rounded-full"
                                        style={{
                                            background: 'rgba(91,59,74,0.9)',
                                            boxShadow: '0 0 16px rgba(91,59,74,0.22)',
                                        }}
                                    />
                                </motion.div>

                                <span className="sr-only" role="status">
                                    {config.loadingText}, {Math.round(progress)}% complete
                                </span>
                            </div>
                        </div>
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

                    <style>{`
                        @keyframes amcPremiumLoaderShimmer {
                            0%, 100% { background-position: 200% center; }
                            50% { background-position: -200% center; }
                        }
                    `}</style>
                </motion.div>
            )}
        </AnimatePresence>
    );

    return createPortal(overlay, document.body);
});

export default PremiumLoadingOverlay;
