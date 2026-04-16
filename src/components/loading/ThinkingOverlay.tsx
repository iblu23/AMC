'use client';

import React, { useEffect, useRef, useCallback, useId, useState, useMemo, memo } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence, useReducedMotion, type Variants } from 'framer-motion';
import Image from 'next/image';

// =============================================================================
// PHRASE SYSTEM
// =============================================================================

/** Primary curated phrases — the exact set plus analogous variants. */
const PRIMARY_PHRASES = [
    'Curating your experience…',
    'Refining every detail…',
    'Designing your transformation…',
    'Preparing your bespoke care…',
    'Sculpting perfection…',
    'Composing your new aesthetic…',
] as const;

/** Extended analogous variants used when primary set is exhausted. */
const EXTENDED_PHRASES = [
    'Personalising your journey…',
    'Harmonising every element…',
    'Crafting your consultation…',
    'Elevating each touchpoint…',
    'Tailoring your experience…',
    'Polishing the final details…',
    'Orchestrating premium care…',
    'Aligning every nuance…',
    'Defining your path forward…',
    'Assembling your bespoke plan…',
] as const;

const ALL_PHRASES = [...PRIMARY_PHRASES, ...EXTENDED_PHRASES];

export type PhraseRotationMode = 'sequential' | 'shuffle' | 'weighted';

function createShuffledIndices(length: number, seed: number): number[] {
    const indices = Array.from({ length }, (_, i) => i);
    // Deterministic Fisher-Yates with simple seed-based PRNG
    let state = seed;
    for (let i = indices.length - 1; i > 0; i--) {
        state = (state * 1664525 + 1013904223) & 0x7fffffff;
        const j = state % (i + 1);
        [indices[i], indices[j]] = [indices[j], indices[i]];
    }
    return indices;
}

// =============================================================================
// TYPES & CONFIGURATION
// =============================================================================

export interface ThinkingOverlayConfig {
    /** Minimum time before overlay appears (ms). Loads completing within skip display. */
    delayThreshold: number;
    /** Minimum display duration once shown (ms). */
    minDisplayDuration: number;
    /** Maximum loading time before auto-dismiss (ms). */
    timeoutDuration: number;
    /** Interval between phrase changes (ms). */
    phraseInterval: number;
    /** Phrase rotation mode. */
    phraseRotation: PhraseRotationMode;
    /** Fade transition duration (ms). */
    fadeDuration: number;
    /** Whether to blur the background. */
    blurBackground: boolean;
    /** Whether to block interaction. */
    preventInteraction: boolean;
    /** Whether to show the AMC logo. */
    showBranding: boolean;
    /** Respect prefers-reduced-motion. */
    respectReducedMotion: boolean;
}

export interface ThinkingOverlayProps {
    /** Whether the overlay is visible. */
    isVisible: boolean;
    /** Loading progress 0-100 (optional, drives progress ring). */
    progress?: number;
    /** Override any config values. */
    config?: Partial<ThinkingOverlayConfig>;
    /** Called on timeout. */
    onTimeout?: () => void;
    /** Called if user dismisses (when interaction is not prevented). */
    onDismiss?: () => void;
    /** Custom phrase set — replaces the built-in phrases entirely. */
    phrases?: readonly string[];
    /** Override phrase rotation mode per-instance. */
    phraseRotation?: PhraseRotationMode;
    /** Additional CSS class names. */
    className?: string;
}

const DEFAULT_CONFIG: ThinkingOverlayConfig = {
    delayThreshold: 500,
    minDisplayDuration: 800,
    timeoutDuration: 30000,
    phraseInterval: 3200,
    phraseRotation: 'shuffle',
    fadeDuration: 500,
    blurBackground: true,
    preventInteraction: true,
    showBranding: true,
    respectReducedMotion: true,
};

// =============================================================================
// DESIGN TOKENS (aligned with DESIGN.md Canonical Token Registry)
// =============================================================================

const LUXURY_EASE: [number, number, number, number] = [0.22, 0.61, 0.36, 1];

const OVERLAY_BG =
    'radial-gradient(circle at top right, rgba(243,232,255,0.5) 0%, transparent 32%), ' +
    'radial-gradient(circle at bottom left, rgba(255,244,230,0.7) 0%, transparent 38%), ' +
    'linear-gradient(145deg, rgba(255,253,250,0.97) 0%, rgba(248,241,236,0.95) 52%, rgba(242,233,240,0.95) 100%)';

const PANEL_BG =
    'linear-gradient(160deg, rgba(255,253,250,0.84) 0%, rgba(252,248,242,0.78) 46%, rgba(250,245,238,0.72) 100%)';
const PANEL_BORDER = '1px solid rgba(206,163,120,0.22)';
const DECORATIVE_LINE =
    'linear-gradient(90deg, transparent 0%, rgba(174,145,157,0.45) 14%, rgba(151,124,137,0.52) 34%, rgba(119,82,98,0.5) 54%, rgba(91,59,74,0.48) 76%, transparent 100%)';
const PANEL_SHIMMER =
    'linear-gradient(120deg, transparent 20%, rgba(206,163,120,0.2) 36%, rgba(255,253,250,0.42) 44%, rgba(206,163,120,0.18) 52%, transparent 68%)';

// SVG ring constants
const SVG_SIZE = 200;
const CENTER = SVG_SIZE / 2;
const PROGRESS_R = 82;
const STROKE_W = 2;
const CIRCUMFERENCE = 2 * Math.PI * PROGRESS_R;
const SHIMMER_R = 89;

// =============================================================================
// FRAMER MOTION VARIANTS
// =============================================================================

const overlayVariants: Variants = {
    hidden: { opacity: 0 },
    visible: { opacity: 1, transition: { duration: 0.7, ease: LUXURY_EASE } },
    exit: { opacity: 0, transition: { duration: 0.5, ease: LUXURY_EASE } },
};

const contentVariants: Variants = {
    hidden: { opacity: 0, scale: 0.97 },
    visible: {
        opacity: 1,
        scale: 1,
        transition: { duration: 0.8, ease: LUXURY_EASE, staggerChildren: 0.15 },
    },
    exit: {
        opacity: 0,
        scale: 0.98,
        transition: { duration: 0.4, ease: LUXURY_EASE },
    },
};

const itemVariants: Variants = {
    hidden: { opacity: 0, y: 14 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.6, ease: LUXURY_EASE } },
};

const phraseVariants: Variants = {
    enter: { opacity: 0, y: 8, filter: 'blur(4px)' },
    center: {
        opacity: 1,
        y: 0,
        filter: 'blur(0px)',
        transition: { duration: 0.6, ease: LUXURY_EASE },
    },
    exit: {
        opacity: 0,
        y: -8,
        filter: 'blur(4px)',
        transition: { duration: 0.4, ease: LUXURY_EASE },
    },
};

// =============================================================================
// SUB-COMPONENTS
// =============================================================================

const ProgressRing = memo(function ProgressRing({
    progress,
    reduced,
    uid,
}: {
    progress: number;
    reduced: boolean;
    uid: string;
}) {
    const clamped = Math.min(100, Math.max(0, progress));
    const offset = CIRCUMFERENCE - (clamped / 100) * CIRCUMFERENCE;
    const angle = (clamped / 100) * 2 * Math.PI;
    const dotX = CENTER + PROGRESS_R * Math.cos(angle);
    const dotY = CENTER + PROGRESS_R * Math.sin(angle);

    const gradId = `tr-ring-grad-${uid}`;
    const glowId = `tr-dot-glow-${uid}`;
    const ringGlowId = `tr-ring-glow-${uid}`;

    return (
        <svg
            className="absolute inset-0 h-full w-full"
            viewBox={`0 0 ${SVG_SIZE} ${SVG_SIZE}`}
            fill="none"
            aria-hidden="true"
            style={{ transform: 'rotate(-90deg)' }}
        >
            <defs>
                <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop
                        offset="0%"
                        style={{ stopColor: 'rgba(119,82,98,1)', stopOpacity: 0.7 }}
                    />
                    <stop
                        offset="50%"
                        style={{ stopColor: 'rgba(206,163,120,1)', stopOpacity: 1 }}
                    />
                    <stop
                        offset="100%"
                        style={{ stopColor: 'rgba(119,82,98,1)', stopOpacity: 0.5 }}
                    />
                </linearGradient>
                <filter id={glowId} x="-50%" y="-50%" width="200%" height="200%">
                    <feGaussianBlur stdDeviation="3.5" result="blur" />
                    <feMerge>
                        <feMergeNode in="blur" />
                        <feMergeNode in="SourceGraphic" />
                    </feMerge>
                </filter>
                <filter id={ringGlowId} x="-20%" y="-20%" width="140%" height="140%">
                    <feGaussianBlur stdDeviation="2" result="blur" />
                    <feMerge>
                        <feMergeNode in="blur" />
                        <feMergeNode in="SourceGraphic" />
                    </feMerge>
                </filter>
            </defs>
            <circle
                cx={CENTER}
                cy={CENTER}
                r={PROGRESS_R}
                stroke="rgba(206,163,120,0.12)"
                strokeWidth={1}
                fill="none"
            />
            <motion.circle
                cx={CENTER}
                cy={CENTER}
                r={PROGRESS_R}
                stroke={`url(#${gradId})`}
                style={{ filter: `url(#${ringGlowId})` }}
                strokeWidth={STROKE_W}
                strokeLinecap="round"
                strokeDasharray={CIRCUMFERENCE}
                fill="none"
                initial={reduced ? false : { strokeDashoffset: CIRCUMFERENCE }}
                animate={{ strokeDashoffset: offset }}
                transition={{ duration: reduced ? 0 : 0.8, ease: LUXURY_EASE }}
            />
            {clamped > 2 && clamped < 99 && !reduced && (
                <motion.circle
                    cx={dotX}
                    cy={dotY}
                    r={3.5}
                    fill="rgba(206,163,120,1)"
                    style={{ filter: `url(#${glowId})` }}
                    animate={{ opacity: [0.5, 1, 0.5] }}
                    transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
                />
            )}
        </svg>
    );
});

const DecorativeShimmerRing = memo(function DecorativeShimmerRing({
    reduced,
}: {
    reduced: boolean;
}) {
    if (reduced) return null;
    return (
        <motion.div
            className="absolute inset-0"
            animate={{ rotate: 360 }}
            transition={{ duration: 45, repeat: Infinity, ease: 'linear' }}
            aria-hidden="true"
        >
            <svg className="h-full w-full" viewBox={`0 0 ${SVG_SIZE} ${SVG_SIZE}`} fill="none">
                <circle
                    cx={CENTER}
                    cy={CENTER}
                    r={SHIMMER_R}
                    stroke="rgba(206,163,120,0.08)"
                    strokeWidth={0.5}
                    strokeDasharray="3 10"
                    fill="none"
                />
            </svg>
        </motion.div>
    );
});

/** Three decorative dots: plum, champagne, dark-plum. */
const ThinkingDots = memo(function ThinkingDots({ reduced }: { reduced: boolean }) {
    const dots = [
        { bg: 'rgba(119,82,98,0.88)', glow: 'rgba(119,82,98,0.22)' },
        { bg: 'rgba(206,163,120,0.88)', glow: 'rgba(206,163,120,0.26)' },
        { bg: 'rgba(91,59,74,0.9)', glow: 'rgba(91,59,74,0.22)' },
    ];

    return (
        <div className="flex items-center gap-3" aria-hidden="true">
            {dots.map((d, i) => (
                <motion.span
                    key={i}
                    className="block h-1.5 w-1.5 rounded-full"
                    style={{ background: d.bg, boxShadow: `0 0 16px ${d.glow}` }}
                    animate={
                        reduced
                            ? undefined
                            : {
                                  scale: [1, 1.5, 1],
                                  opacity: [0.6, 1, 0.6],
                              }
                    }
                    transition={
                        reduced
                            ? undefined
                            : {
                                  duration: 1.6,
                                  repeat: Infinity,
                                  ease: 'easeInOut',
                                  delay: i * 0.28,
                              }
                    }
                />
            ))}
        </div>
    );
});

// =============================================================================
// MAIN COMPONENT
// =============================================================================

export const ThinkingOverlay = memo(function ThinkingOverlay({
    isVisible,
    progress = 0,
    config: userConfig,
    onTimeout,
    onDismiss,
    phrases: customPhrases,
    phraseRotation: overrideRotation,
    className = '',
}: ThinkingOverlayProps) {
    const cfg = useMemo(() => ({ ...DEFAULT_CONFIG, ...userConfig }), [userConfig]);
    const uniqueId = useId();
    const overlayId = `thinking-overlay-${uniqueId}`;
    const titleId = `${overlayId}-title`;
    const descId = `${overlayId}-desc`;

    const systemReduced = useReducedMotion() ?? false;
    const reduced = cfg.respectReducedMotion && systemReduced;

    const overlayRef = useRef<HTMLDivElement>(null);
    const previousFocusRef = useRef<HTMLElement | null>(null);
    const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const showRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const hideRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const renderStartRef = useRef<number>(0);
    const cfgRef = useRef(cfg);
    cfgRef.current = cfg;

    const [shouldRender, setShouldRender] = useState(false);
    const [hasLogoError, setHasLogoError] = useState(false);

    // Phrase rotation state
    const phrasePool = customPhrases ?? ALL_PHRASES;
    const rotation = overrideRotation ?? cfg.phraseRotation;

    const shuffledOrder = useMemo(
        () => createShuffledIndices(phrasePool.length, 42),
        [phrasePool.length]
    );

    const [phraseIndex, setPhraseIndex] = useState(0);
    const currentPhrase = useMemo(() => {
        if (rotation === 'sequential') {
            return phrasePool[phraseIndex % phrasePool.length];
        }
        const orderIdx = phraseIndex % shuffledOrder.length;
        return phrasePool[shuffledOrder[orderIdx]];
    }, [phraseIndex, phrasePool, rotation, shuffledOrder]);

    // Cycle phrases while visible
    useEffect(() => {
        if (!shouldRender) {
            setPhraseIndex(0);
            return;
        }
        const interval = setInterval(() => {
            setPhraseIndex((i) => i + 1);
        }, cfg.phraseInterval);
        return () => clearInterval(interval);
    }, [shouldRender, cfg.phraseInterval]);

    // ── Delay & min-display logic ──────────────────────────────────────────
    useEffect(() => {
        if (isVisible) {
            if (hideRef.current) {
                clearTimeout(hideRef.current);
                hideRef.current = null;
            }
            const delay = cfgRef.current.delayThreshold;
            showRef.current = setTimeout(() => {
                renderStartRef.current = Date.now();
                setShouldRender(true);
            }, delay);
        } else {
            if (showRef.current) {
                clearTimeout(showRef.current);
                showRef.current = null;
            }
            if (renderStartRef.current > 0) {
                const elapsed = Date.now() - renderStartRef.current;
                const remaining = Math.max(0, cfgRef.current.minDisplayDuration - elapsed);
                hideRef.current = setTimeout(() => {
                    setShouldRender(false);
                    renderStartRef.current = 0;
                }, remaining);
            }
        }
        return () => {
            if (showRef.current) clearTimeout(showRef.current);
            if (hideRef.current) clearTimeout(hideRef.current);
        };
    }, [isVisible]);

    // ── Timeout ────────────────────────────────────────────────────────────
    useEffect(() => {
        if (shouldRender && cfg.timeoutDuration > 0) {
            timeoutRef.current = setTimeout(() => onTimeout?.(), cfg.timeoutDuration);
            return () => {
                if (timeoutRef.current) clearTimeout(timeoutRef.current);
            };
        }
    }, [shouldRender, cfg.timeoutDuration, onTimeout]);

    // ── Focus management & scroll lock ─────────────────────────────────────
    useEffect(() => {
        if (shouldRender) {
            previousFocusRef.current = document.activeElement as HTMLElement;
            const t = setTimeout(() => overlayRef.current?.focus(), 120);
            document.body.style.overflow = 'hidden';
            document.body.style.touchAction = 'none';
            return () => clearTimeout(t);
        } else {
            document.body.style.overflow = '';
            document.body.style.touchAction = '';
            if (previousFocusRef.current) {
                setTimeout(() => previousFocusRef.current?.focus(), 0);
            }
        }
    }, [shouldRender]);

    // ── Keyboard ───────────────────────────────────────────────────────────
    const handleKeyDown = useCallback(
        (e: React.KeyboardEvent) => {
            if (e.key === 'Escape' && !cfg.preventInteraction) onDismiss?.();
        },
        [cfg.preventInteraction, onDismiss]
    );

    const handleClick = useCallback(
        (e: React.MouseEvent) => {
            if (cfg.preventInteraction) {
                e.preventDefault();
                e.stopPropagation();
            }
        },
        [cfg.preventInteraction]
    );

    if (typeof window === 'undefined') return null;

    const overlay = (
        <AnimatePresence mode="wait">
            {shouldRender && (
                <motion.div
                    key="thinking-overlay"
                    ref={overlayRef}
                    id={overlayId}
                    role="alert"
                    aria-live="polite"
                    aria-busy="true"
                    aria-labelledby={titleId}
                    aria-describedby={descId}
                    tabIndex={-1}
                    className={`fixed inset-0 z-[2147483647] flex items-center justify-center ${cfg.blurBackground ? 'backdrop-blur-md' : ''} ${className}`.trim()}
                    style={{ background: cfg.blurBackground ? OVERLAY_BG : 'transparent' }}
                    variants={reduced ? undefined : overlayVariants}
                    initial="hidden"
                    animate="visible"
                    exit="exit"
                    onClick={handleClick}
                    onKeyDown={handleKeyDown}
                >
                    {/* Grid texture */}
                    <div
                        className="absolute inset-0 pointer-events-none opacity-40"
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

                    {/* Ambient glow blobs */}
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
                            animate={reduced ? undefined : { x: [0, 40, 0], y: [0, 25, 0] }}
                            transition={{ duration: 22, repeat: Infinity, ease: 'linear' }}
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
                            animate={reduced ? undefined : { x: [0, -30, 0], y: [0, -20, 0] }}
                            transition={{ duration: 28, repeat: Infinity, ease: 'linear' }}
                        />
                    </div>

                    {/* ── Main content panel ──────────────────────────────── */}
                    <motion.div
                        className="relative z-10 w-full max-w-[34rem] px-5 sm:px-6"
                        variants={reduced ? undefined : contentVariants}
                        initial="hidden"
                        animate="visible"
                        exit="exit"
                    >
                        <div
                            className="relative overflow-hidden rounded-[2rem] px-6 py-8 sm:px-8 sm:py-10"
                            style={{
                                background: PANEL_BG,
                                border: PANEL_BORDER,
                                boxShadow:
                                    '0 1px 0 rgba(255,255,255,0.94) inset, 0 12px 36px rgba(46,25,43,0.07), 0 32px 90px rgba(46,25,43,0.08)',
                                backdropFilter: 'blur(24px) saturate(1.4) brightness(1.02)',
                                WebkitBackdropFilter: 'blur(24px) saturate(1.4) brightness(1.02)',
                            }}
                        >
                            {/* Inner radial highlights */}
                            <div
                                className="pointer-events-none absolute inset-0 opacity-[0.85]"
                                aria-hidden="true"
                                style={{
                                    background:
                                        'radial-gradient(circle at 14% 16%, rgba(255,255,255,0.66) 0%, transparent 24%), radial-gradient(circle at 84% 88%, rgba(206,163,120,0.08) 0%, transparent 26%)',
                                }}
                            />
                            {/* Panel shimmer */}
                            <div
                                className="pointer-events-none absolute inset-0 opacity-70"
                                aria-hidden="true"
                                style={{
                                    backgroundImage: PANEL_SHIMMER,
                                    backgroundSize: '200% 100%',
                                    animation: reduced
                                        ? undefined
                                        : 'thinkingShimmer 6s ease-in-out infinite',
                                }}
                            />
                            {/* Decorative lines */}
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

                            <div className="relative z-10 flex flex-col items-center gap-6 text-center sm:gap-8">
                                {/* Logo + progress ring */}
                                <motion.div
                                    variants={reduced ? undefined : itemVariants}
                                    className="relative flex h-[11rem] w-[11rem] items-center justify-center sm:h-[13.5rem] sm:w-[13.5rem]"
                                >
                                    {/* Soft glow behind ring */}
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

                                    <DecorativeShimmerRing reduced={reduced} />
                                    <ProgressRing
                                        progress={progress}
                                        reduced={reduced}
                                        uid={uniqueId}
                                    />

                                    {/* Logo tile */}
                                    <motion.div
                                        className="relative h-[6rem] w-[6rem] overflow-hidden rounded-[2rem] border border-white/50 sm:h-[7.4rem] sm:w-[7.4rem]"
                                        animate={
                                            reduced
                                                ? undefined
                                                : { rotate: [12, 8, 12], y: [0, -8, 0] }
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

                                        {cfg.showBranding && (
                                            <div className="absolute inset-0 flex items-center justify-center">
                                                {hasLogoError ? (
                                                    <span
                                                        className="text-2xl font-light tracking-[0.15em] sm:text-3xl"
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
                                                        className="relative h-10 w-10 sm:h-14 sm:w-14"
                                                        animate={
                                                            reduced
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
                                            className="absolute bottom-[18%] left-1/2 h-6 w-px -translate-x-1/2 sm:h-8"
                                            style={{
                                                background:
                                                    'linear-gradient(180deg, rgba(255,255,255,0) 0%, rgba(206,163,120,0.68) 100%)',
                                                boxShadow: '0 0 12px rgba(206,163,120,0.36)',
                                            }}
                                        />
                                    </motion.div>
                                </motion.div>

                                {/* Thinking phrase area */}
                                <motion.div
                                    variants={reduced ? undefined : itemVariants}
                                    className="space-y-3 w-full"
                                >
                                    {/* Wordmark */}
                                    <p
                                        className="text-[0.72rem] font-medium uppercase tracking-[0.22em]"
                                        style={{
                                            fontFamily: 'var(--font-body, sans-serif)',
                                            color: 'rgba(46,25,43,0.72)',
                                        }}
                                    >
                                        Art Medical Center
                                    </p>

                                    {/* Cycling phrase — the "streaming thoughts" effect */}
                                    <div
                                        className="relative h-12 flex items-center justify-center overflow-hidden sm:h-14"
                                        aria-live="polite"
                                    >
                                        <AnimatePresence mode="wait">
                                            <motion.h2
                                                key={phraseIndex}
                                                id={titleId}
                                                className="absolute text-2xl leading-[1.18] sm:text-[2rem]"
                                                style={{
                                                    fontFamily: 'var(--font-heading, serif)',
                                                    color: 'rgb(119, 82, 98)',
                                                    letterSpacing: '-0.02em',
                                                }}
                                                variants={reduced ? undefined : phraseVariants}
                                                initial="enter"
                                                animate="center"
                                                exit="exit"
                                            >
                                                {currentPhrase}
                                            </motion.h2>
                                        </AnimatePresence>
                                    </div>

                                    {/* Static sub-description for screen readers */}
                                    <p
                                        id={descId}
                                        className="mx-auto max-w-sm text-xs leading-6 sm:text-sm sm:leading-7"
                                        style={{
                                            fontFamily: 'var(--font-body, sans-serif)',
                                            color: 'rgba(46,25,43,0.68)',
                                        }}
                                    >
                                        Preparing a polished, personalised experience just for you.
                                    </p>
                                </motion.div>

                                {/* Thinking dots */}
                                <motion.div variants={reduced ? undefined : itemVariants}>
                                    <ThinkingDots reduced={reduced} />
                                </motion.div>

                                {/* SR-only progress announcement */}
                                <span className="sr-only" role="status">
                                    {currentPhrase}{' '}
                                    {progress > 0 ? `${Math.round(progress)}% complete` : ''}
                                </span>
                            </div>
                        </div>
                    </motion.div>

                    {/* Interaction blocker */}
                    {cfg.preventInteraction && (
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
                        @keyframes thinkingShimmer {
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

export default ThinkingOverlay;
