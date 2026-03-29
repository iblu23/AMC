'use client';

import React, { useState, useEffect, memo, type CSSProperties } from 'react';
import { motion } from 'framer-motion';
import Image from 'next/image';
import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import {
    getGlassEffectCaps,
    isAndroid,
    isHighDPI,
    isIOS,
    isTablet,
} from '@/utils/browserDetection';

const premiumUiSansTypographyStyle: CSSProperties = {
    fontFamily: 'var(--font-body, sans-serif)',
    fontKerning: 'none',
    fontVariantLigatures: 'none',
    fontSynthesis: 'none',
};
const HERO_EASE: [number, number, number, number] = [0.22, 0.61, 0.36, 1];

// ─── CSS Glass Shimmer (replaces 3-D canvas) ────────────────────────────────
const GlassShimmer = memo(() => (
    <div
        aria-hidden
        className="absolute inset-0 overflow-hidden rounded-[2rem] pointer-events-none"
    >
        <div
            className="absolute inset-0 opacity-[0.035]"
            style={{
                background: `
                    linear-gradient(
                        120deg,
                        transparent 20%,
                        rgba(206,163,120,0.4) 36%,
                        rgba(255,253,250,0.6) 42%,
                        rgba(206,163,120,0.4) 48%,
                        transparent 64%
                    )`,
                backgroundSize: '200% 100%',
                animation: 'glassShimmer 6s ease-in-out infinite',
            }}
        />
        <style>{`
            @keyframes glassShimmer {
                0%, 100% { background-position: 200% center; }
                50%      { background-position: -200% center; }
            }
        `}</style>
    </div>
));
GlassShimmer.displayName = 'GlassShimmer';

// ─── Prop types ────────────────────────────────────────────────────────────────
interface FuturisticHeroPanelProps {
    headlineLine1Start: string;
    headlineHighlight: string;
    headlineLine2?: string;
    description: string;
    primaryCta: string;
    secondaryCta: string;
    localizeHref: (href: string) => string;
}

// ─── Main Component ────────────────────────────────────────────────────────────
export const FuturisticHeroPanel = memo(
    ({
        headlineLine1Start,
        headlineHighlight,
        headlineLine2,
        description,
        primaryCta,
        secondaryCta,
        localizeHref,
    }: FuturisticHeroPanelProps) => {
        const [mounted, setMounted] = useState(false);
        const [isPhaseTwo, setIsPhaseTwo] = useState(false);
        const [allowPostIdleEffects, setAllowPostIdleEffects] = useState(false);
        const [lockCompositing, setLockCompositing] = useState(true);
        const [glassBlurPx, setGlassBlurPx] = useState(0);
        const [enableBackdropFilters, setEnableBackdropFilters] = useState(false);
        const [usePseudoGlassFallback, setUsePseudoGlassFallback] = useState(false);
        const [isTabletDevice, setIsTabletDevice] = useState(false);
        const [isIphoneLike, setIsIphoneLike] = useState(false);

        useEffect(() => {
            const startId = window.setTimeout(() => setMounted(true), 60);
            const phaseTwoId = window.setTimeout(() => setIsPhaseTwo(true), 1200);
            const compositingUnlockId = window.setTimeout(() => setLockCompositing(false), 2000);

            const caps = getGlassEffectCaps();
            const android = isAndroid();
            const highDpi = isHighDPI();
            const tunedBlur =
                android && !highDpi ? Math.min(caps.maxBackdropBlurPx, 12) : caps.maxBackdropBlurPx;

            setGlassBlurPx(tunedBlur);
            setEnableBackdropFilters(caps.allowBackdropFilters);
            setUsePseudoGlassFallback(caps.usePseudoLayerFallback);
            setIsTabletDevice(isTablet());
            setIsIphoneLike(isIOS() && !isTablet());

            let idleCallbackId: number | undefined;
            const idleFallbackId = window.setTimeout(() => setAllowPostIdleEffects(true), 2300);

            if ('requestIdleCallback' in window) {
                idleCallbackId = window.requestIdleCallback(
                    () => {
                        setAllowPostIdleEffects(true);
                    },
                    { timeout: 2200 }
                );
            }

            return () => {
                window.clearTimeout(startId);
                window.clearTimeout(phaseTwoId);
                window.clearTimeout(compositingUnlockId);
                window.clearTimeout(idleFallbackId);
                if (typeof idleCallbackId === 'number' && 'cancelIdleCallback' in window) {
                    window.cancelIdleCallback(idleCallbackId);
                }
            };
        }, []);

        const phaseOneOnly = mounted && !isPhaseTwo;
        const revealDurationScale = isTabletDevice ? 0.8 : 1;
        const revealStagger = isTabletDevice ? 0.1 : 0.08;
        const allowHoverEffects = !phaseOneOnly && !isIphoneLike;
        const panelBackdropBlur = Math.max(0, Math.min(24, glassBlurPx));
        const panelBackdropFilter =
            allowPostIdleEffects && enableBackdropFilters
                ? `blur(${panelBackdropBlur}px) saturate(1.45) brightness(1.01)`
                : 'none';
        const compositingStyle = lockCompositing
            ? ({ willChange: 'transform, opacity' } as const)
            : undefined;

        return (
            <div
                className={`
                relative w-full pointer-events-auto
                transition-[transform,opacity] duration-700 ease-[cubic-bezier(.22,.61,.36,1)] transform-gpu
                ${mounted ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-2'}
            `}
                style={compositingStyle}
            >
                {mounted && (
                    <>
                        {/*
                      ╔══════════════════════════════════════════════════════════════╗
                      ║  BORDER SYSTEM — 4 stacked layers, all outside the panel    ║
                      ║  The warm beige surface never sees any purple.              ║
                      ╚══════════════════════════════════════════════════════════════╝
{/*
                      Layer A — outermost soft halo (large, blurred radial gradient)
                    */}
                        {allowPostIdleEffects ? (
                            <div
                                aria-hidden
                                className="pointer-events-none absolute"
                                style={{
                                    inset: '-160px',
                                    borderRadius: '5.5rem',
                                    background: `radial-gradient(ellipse at 50% 50%,
                                rgba(180, 162, 192, 0.15) 0%,
                                rgba(134, 107, 150, 0.075) 48%,
                                transparent 70%)`,
                                    filter: 'blur(104px)',
                                    zIndex: 0,
                                }}
                            />
                        ) : null}

                        {/*
                      Layer B — crisper mid glow ring (tighter spread, less blur)
                    */}
                        {allowPostIdleEffects ? (
                            <div
                                aria-hidden
                                className="pointer-events-none absolute"
                                style={{
                                    inset: '-56px',
                                    borderRadius: '3.4rem',
                                    background: `radial-gradient(ellipse at 50% 50%,
                                rgba(158, 135, 172, 0.105) 0%,
                                rgba(134, 107, 150, 0.068) 55%,
                                transparent 72%)`,
                                    filter: 'blur(40px)',
                                    zIndex: 0,
                                }}
                            />
                        ) : null}

                        {/*
                      Layer C — gradient stroke border (2 px via padding + mask)
                      Gradient: plumDeep → plumMid → plumLight → plumFaint (top highlight) → back down
                    */}
                        <div
                            aria-hidden
                            className="pointer-events-none absolute inset-0"
                            style={{
                                borderRadius: '2rem',
                                padding: '16px',
                                background: `linear-gradient(
                                148deg,
                                rgba(134, 107, 150, 0.75)   0%,
                                rgba(158, 135, 172, 0.75)  18%,
                                rgba(180, 162, 192, 0.75)  38%,
                                rgba(198, 184, 210, 0.75)  50%,
                                rgba(180, 162, 192, 0.75)  62%,
                                rgba(158, 135, 172, 0.75)  82%,
                                rgba(134, 107, 150, 0.75)  100%
                            )`,

                                WebkitMask:
                                    'linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)',
                                WebkitMaskComposite: 'xor',
                                maskComposite: 'exclude',
                                zIndex: 10,
                            }}
                        />

                        {/*
                      Layer D — drop shadow glow (outward box-shadow from the panel rect)
                    */}
                        <div
                            aria-hidden
                            className="pointer-events-none absolute inset-0 rounded-[2rem]"
                            style={{
                                boxShadow: `
                                0 0 32px 4px rgba(198, 184, 210, 0.21),
                                0 0 88px 16px rgba(158, 135, 172, 0.15),
                                0 0 192px 32px rgba(134, 107, 150, 0.075)
                            `,
                                zIndex: 0,
                            }}
                        />
                    </>
                )}

                {/*
              ╔══════════════════════════════════════════════════════════════╗
              ║  MAIN PANEL — warm off-white beige, fully opaque surface    ║
              ║  z-index sits above all border layers so purple can't bleed ║
              ╚══════════════════════════════════════════════════════════════╝
            */}
                <div
                    className="relative overflow-hidden rounded-[2rem]"
                    style={{
                        // 93-97% opaque warm gradient — nothing bleeds through
                        background: usePseudoGlassFallback
                            ? `linear-gradient(
                        160deg,
                        rgba(255, 253, 250, 0.94) 0%,
                        rgba(252, 248, 242, 0.92) 45%,
                        rgba(250, 245, 238, 0.9) 100%
                    )`
                            : `linear-gradient(
                        160deg,
                        rgba(255, 253, 250, 0.76) 0%,
                        rgba(252, 248, 242, 0.72) 45%,
                        rgba(250, 245, 238, 0.68) 100%
                    )`,
                        backdropFilter: panelBackdropFilter,
                        WebkitBackdropFilter: panelBackdropFilter,
                        // Hairline champagne inside edge — NOT purple
                        border: '1px solid rgba(206, 163, 120, 0.18)',
                        boxShadow:
                            '0 1px 0 rgba(255,255,255,0.92) inset, 0 8px 32px rgba(0,0,0,0.05)',
                        zIndex: 2,
                    }}
                >
                    <GlassShimmer />

                    {/* Top white sheen */}
                    <div
                        aria-hidden
                        className="absolute top-0 inset-x-0 h-px pointer-events-none"
                        style={{
                            background:
                                'linear-gradient(90deg, transparent, rgba(255,255,255,0.88) 40%, rgba(255,255,255,0.88) 60%, transparent)',
                        }}
                    />
                    {/* Bottom champagne rule */}
                    <div
                        aria-hidden
                        className="absolute bottom-0 inset-x-0 h-px pointer-events-none"
                        style={{
                            background:
                                'linear-gradient(90deg, transparent, rgba(206,163,120,0.28) 30%, rgba(206,163,120,0.28) 70%, transparent)',
                        }}
                    />

                    {/* ── Content ─────────────────────────────────────────────── */}
                    <div className="relative z-10 flex flex-col items-center justify-center px-6 py-12 sm:px-10 sm:py-16 md:py-20">
                        {/* Logo */}
                        <motion.div
                            initial={{ opacity: 0, scale: 0.92 }}
                            animate={{ opacity: 1, scale: 1 }}
                            transition={{
                                duration: 0.34 * revealDurationScale,
                                delay: revealStagger,
                                ease: HERO_EASE,
                            }}
                            className="flex justify-center mb-6"
                            style={compositingStyle}
                        >
                            <div
                                className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl flex items-center justify-center overflow-hidden"
                                style={{
                                    background: 'rgba(255,255,255,0.82)',
                                    border: '1px solid rgba(206,163,120,0.22)',
                                    boxShadow:
                                        '0 2px 12px rgba(46,25,43,0.06), 0 1px 0 rgba(255,255,255,0.9) inset',
                                }}
                            >
                                <Image
                                    src="/Kwiatek.png"
                                    alt="Art Medical Center"
                                    width={56}
                                    height={56}
                                    className="object-contain p-1"
                                    priority
                                />
                            </div>
                        </motion.div>

                        {/* Wordmark */}
                        <motion.div
                            initial={{ opacity: 0, y: 8 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{
                                duration: 0.32 * revealDurationScale,
                                delay: revealStagger * 2,
                                ease: HERO_EASE,
                            }}
                            className="flex items-center gap-3 mb-5"
                            style={compositingStyle}
                        >
                            <div
                                className="h-px w-8"
                                style={{
                                    background:
                                        'linear-gradient(90deg, transparent, rgba(206,163,120,0.38))',
                                }}
                            />
                            <span
                                className="text-xs uppercase font-medium"
                                style={{ letterSpacing: '0.22em', color: 'rgba(46,25,43,0.82)' }}
                            >
                                Art Medical Center
                            </span>
                            <div
                                className="h-px w-8"
                                style={{
                                    background:
                                        'linear-gradient(270deg, transparent, rgba(206,163,120,0.38))',
                                }}
                            />
                        </motion.div>

                        {/* Diamond separator */}
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            transition={{
                                duration: 0.3 * revealDurationScale,
                                delay: revealStagger * 3,
                                ease: HERO_EASE,
                            }}
                            className="flex items-center gap-2 mb-7"
                            style={compositingStyle}
                        >
                            <div
                                className="h-px w-10"
                                style={{
                                    background:
                                        'linear-gradient(90deg, transparent, rgba(206,163,120,0.32))',
                                }}
                            />
                            <div
                                className="w-1 h-1 rotate-45"
                                style={{ background: 'rgba(206,163,120,0.50)' }}
                            />
                            <div
                                className="h-px w-10"
                                style={{
                                    background:
                                        'linear-gradient(270deg, transparent, rgba(206,163,120,0.32))',
                                }}
                            />
                        </motion.div>

                        {/* Headline */}
                        <motion.h1
                            initial={{ opacity: 0, y: 22 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{
                                duration: 0.42 * revealDurationScale,
                                delay: revealStagger * 4,
                                ease: HERO_EASE,
                            }}
                            className="font-script relative text-5xl sm:text-6xl md:text-7xl lg:text-8xl px-2 leading-[1.15] tracking-tight text-center"
                            style={compositingStyle}
                        >
                            <span className="block mb-2" style={{ color: 'rgba(46,25,43,0.85)' }}>
                                {headlineLine1Start}
                            </span>
                            <span
                                className="block pb-2"
                                style={{
                                    background:
                                        'linear-gradient(135deg, #c9935a 0%, #cea378 45%, #b8845a 100%)',
                                    WebkitBackgroundClip: 'text',
                                    WebkitTextFillColor: 'transparent',
                                    backgroundClip: 'text',
                                }}
                            >
                                {headlineHighlight}
                            </span>
                            {headlineLine2 && (
                                <span
                                    className="block text-4xl sm:text-5xl md:text-6xl mt-4 font-light font-serif tracking-wide"
                                    style={{ color: 'rgba(46,25,43,0.52)' }}
                                >
                                    {headlineLine2}
                                </span>
                            )}
                        </motion.h1>

                        {/* Description */}
                        <motion.p
                            initial={{ opacity: 0, y: 14 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{
                                duration: 0.34 * revealDurationScale,
                                delay: revealStagger * 5,
                                ease: HERO_EASE,
                            }}
                            className="relative text-base sm:text-lg md:text-xl max-w-2xl mx-auto px-4 leading-relaxed font-medium tracking-wide mt-8 text-center"
                            style={{ color: 'rgba(46,25,43,0.96)' }}
                        >
                            {description}
                        </motion.p>

                        {/* CTAs */}
                        <motion.div
                            initial={{ opacity: 0, y: 14 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{
                                duration: 0.32 * revealDurationScale,
                                delay: revealStagger * 6,
                                ease: HERO_EASE,
                            }}
                            className="pt-8 relative z-30 flex flex-col sm:flex-row gap-4 sm:gap-5 justify-center items-center pointer-events-auto"
                            style={compositingStyle}
                        >
                            {/* Primary */}
                            <Link
                                href={localizeHref('/konsultacja')}
                                className="group relative z-30 px-9 py-3.5 rounded-full overflow-hidden pointer-events-auto transition-all duration-300"
                                style={{
                                    background: 'rgba(255, 252, 248, 0.88)',
                                    backdropFilter:
                                        allowPostIdleEffects && enableBackdropFilters
                                            ? `blur(${Math.min(12, panelBackdropBlur)}px)`
                                            : 'none',
                                    WebkitBackdropFilter:
                                        allowPostIdleEffects && enableBackdropFilters
                                            ? `blur(${Math.min(12, panelBackdropBlur)}px)`
                                            : 'none',
                                    border: '1px solid rgba(206,163,120,0.38)',
                                    boxShadow:
                                        '0 2px 12px rgba(46,25,43,0.07), 0 1px 0 rgba(255,255,255,0.9) inset',
                                }}
                                onMouseEnter={(e) => {
                                    if (!allowHoverEffects) return;
                                    const el = e.currentTarget as HTMLElement;
                                    el.style.boxShadow =
                                        '0 4px 18px rgba(93,58,93,0.14), 0 1px 0 rgba(255,255,255,0.9) inset';
                                    el.style.borderColor = 'rgba(93,58,93,0.32)';
                                    el.style.transform = 'translateY(-1px)';
                                }}
                                onMouseLeave={(e) => {
                                    if (!allowHoverEffects) return;
                                    const el = e.currentTarget as HTMLElement;
                                    el.style.boxShadow =
                                        '0 2px 12px rgba(46,25,43,0.07), 0 1px 0 rgba(255,255,255,0.9) inset';
                                    el.style.borderColor = 'rgba(206,163,120,0.38)';
                                    el.style.transform = 'translateY(0)';
                                }}
                            >
                                <span
                                    className="relative z-10 flex items-center gap-2 font-medium text-sm uppercase"
                                    style={{
                                        letterSpacing: '0.14em',
                                        color: 'rgba(46,25,43,0.80)',
                                        ...premiumUiSansTypographyStyle,
                                    }}
                                >
                                    {primaryCta}
                                    <ChevronRight
                                        size={14}
                                        className="group-hover:translate-x-0.5 transition-transform duration-200"
                                    />
                                </span>
                            </Link>

                            {/* Secondary */}
                            <Link
                                href={localizeHref('/nasze-centrum')}
                                className="group relative z-30 px-9 py-3.5 rounded-full pointer-events-auto transition-all duration-300"
                                style={{
                                    background: 'transparent',
                                    border: '1px solid rgba(93,58,93,0.28)',
                                }}
                                onMouseEnter={(e) => {
                                    if (!allowHoverEffects) return;
                                    const el = e.currentTarget as HTMLElement;
                                    el.style.background = 'rgba(93,58,93,0.05)';
                                    el.style.borderColor = 'rgba(93,58,93,0.45)';
                                }}
                                onMouseLeave={(e) => {
                                    if (!allowHoverEffects) return;
                                    const el = e.currentTarget as HTMLElement;
                                    el.style.background = 'transparent';
                                    el.style.borderColor = 'rgba(93,58,93,0.28)';
                                }}
                            >
                                <span
                                    className="relative z-10 font-medium text-sm uppercase"
                                    style={{
                                        letterSpacing: '0.14em',
                                        color: 'rgba(46,25,43,0.55)',
                                        ...premiumUiSansTypographyStyle,
                                    }}
                                >
                                    {secondaryCta}
                                </span>
                            </Link>
                        </motion.div>
                    </div>
                </div>
            </div>
        );
    }
);

FuturisticHeroPanel.displayName = 'FuturisticHeroPanel';
export default FuturisticHeroPanel;
