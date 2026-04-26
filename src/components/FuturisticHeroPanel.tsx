'use client';

import React, { useState, useEffect, memo, type CSSProperties } from 'react';
import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import SmartImage from '@/components/images/SmartImage';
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
const HERO_EASE_CSS = 'cubic-bezier(0.22, 0.61, 0.36, 1)';
const HERO_HEADLINE_DEEP_PLUM = 'rgb(119, 82, 98)';
const HERO_DECORATIVE_DOT_COLOR = 'rgba(119, 82, 98, 0.42)';
const HERO_DECORATIVE_LINE_GRADIENT =
    'linear-gradient(90deg, transparent 0%, rgba(174, 145, 157, 0.5) 12%, rgba(174, 145, 159, 0.5) 24%, rgba(151, 124, 137, 0.5) 36%, rgba(143, 116, 129, 0.5) 48%, rgba(134, 104, 119, 0.5) 60%, rgba(119, 82, 98, 0.5) 72%, rgba(91, 59, 74, 0.5) 84%, rgba(63, 33, 46, 0.5) 92%, transparent 100%)';

// ─── Glass shimmer keyframe — injected once at module load, not per-render ──
// Injecting <style> inside a component creates a new stylesheet node on every
// render and contributes to the "Style & Layout" main-thread category.
if (typeof document !== 'undefined') {
    const SHIMMER_STYLE_ID = 'amc-glass-shimmer-kf';
    if (!document.getElementById(SHIMMER_STYLE_ID)) {
        const s = document.createElement('style');
        s.id = SHIMMER_STYLE_ID;
        s.textContent =
            '@keyframes glassShimmer{0%,100%{background-position:200% center}50%{background-position:-200% center}}@keyframes heroPanelReveal{from{opacity:0;transform:translate3d(0,var(--hero-reveal-y,14px),0) scale(var(--hero-reveal-scale,1))}to{opacity:1;transform:translate3d(0,0,0) scale(1)}}@media (prefers-reduced-motion: reduce){.hero-panel-reveal{animation:none!important;opacity:1!important;transform:none!important}}';
        document.head.appendChild(s);
    }
}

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
    </div>
));
GlassShimmer.displayName = 'GlassShimmer';

function buildRevealStyle({
    delayMs,
    durationMs,
    y = 14,
    scale = 1,
    base,
}: {
    delayMs: number;
    durationMs: number;
    y?: number;
    scale?: number;
    base?: CSSProperties;
}): CSSProperties {
    return {
        ...base,
        '--hero-reveal-y': `${y}px`,
        '--hero-reveal-scale': `${scale}`,
        animation: `heroPanelReveal ${durationMs}ms ${HERO_EASE_CSS} ${delayMs}ms both`,
    } as CSSProperties;
}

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
        const mounted = true;
        const [isPhaseTwo, setIsPhaseTwo] = useState(false);
        const [allowPostIdleEffects, setAllowPostIdleEffects] = useState(false);
        const [lockCompositing, setLockCompositing] = useState(true);
        const [glassBlurPx, setGlassBlurPx] = useState(0);
        const [enableBackdropFilters, setEnableBackdropFilters] = useState(false);
        const [usePseudoGlassFallback, setUsePseudoGlassFallback] = useState(false);
        const [isTabletDevice, setIsTabletDevice] = useState(false);
        const [isIphoneLike, setIsIphoneLike] = useState(false);

        useEffect(() => {
            const phaseTwoId = window.setTimeout(() => setIsPhaseTwo(true), 1200);
            // Release will-change after the entry animation completes (800 ms covers
            // all Framer Motion transitions in this panel). Holding will-change for
            // 2 s kept the entire glassmorphism subtree on its own GPU layer and
            // contributed to main-thread compositing pressure after initial paint.
            const compositingUnlockId = window.setTimeout(() => setLockCompositing(false), 800);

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
        const revealStaggerMs = isTabletDevice ? 100 : 80;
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
                                rgba(91, 59, 74, 0.75)     0%,
                                rgba(119, 82, 98, 0.75)   18%,
                                rgba(151, 124, 137, 0.75)  38%,
                                rgba(174, 145, 157, 0.75)  50%,
                                rgba(151, 124, 137, 0.75)  62%,
                                rgba(134, 104, 119, 0.75)  82%,
                                rgba(63, 33, 46, 0.75)    100%
                            )`,

                                WebkitMask:
                                    'linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)',
                                WebkitMaskComposite: 'xor',
                                maskComposite: 'exclude',
                                zIndex: 10,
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
                            background: HERO_DECORATIVE_LINE_GRADIENT,
                        }}
                    />
                    {/* Bottom champagne rule */}
                    <div
                        aria-hidden
                        className="absolute bottom-0 inset-x-0 h-px pointer-events-none"
                        style={{
                            background: HERO_DECORATIVE_LINE_GRADIENT,
                        }}
                    />

                    {/* ── Content ─────────────────────────────────────────────── */}
                    <div className="relative z-10 flex flex-col items-center justify-center px-6 py-12 sm:px-10 sm:py-16 md:py-20">
                        {/* Logo */}
                        <div
                            className="hero-panel-reveal flex justify-center mb-6"
                            style={buildRevealStyle({
                                delayMs: revealStaggerMs,
                                durationMs: 340 * revealDurationScale,
                                y: 0,
                                scale: 0.92,
                                base: compositingStyle,
                            })}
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
                                <SmartImage
                                    src="/Kwiatek.png"
                                    alt="Art Medical Center"
                                    width={56}
                                    height={56}
                                    sizes="56px"
                                    className="object-contain p-1"
                                    criticalVisual
                                    priority
                                />
                            </div>
                        </div>

                        {/* Wordmark */}
                        <div
                            className="hero-panel-reveal flex items-center gap-3 mb-5"
                            style={buildRevealStyle({
                                delayMs: revealStaggerMs * 2,
                                durationMs: 320 * revealDurationScale,
                                y: 8,
                                base: compositingStyle,
                            })}
                        >
                            <div
                                className="h-px w-8"
                                style={{
                                    background: HERO_DECORATIVE_LINE_GRADIENT,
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
                                    background: HERO_DECORATIVE_LINE_GRADIENT,
                                }}
                            />
                        </div>

                        {/* Diamond separator */}
                        <div
                            className="hero-panel-reveal flex items-center gap-2 mb-7"
                            style={buildRevealStyle({
                                delayMs: revealStaggerMs * 3,
                                durationMs: 300 * revealDurationScale,
                                y: 0,
                                base: compositingStyle,
                            })}
                        >
                            <div
                                className="h-px w-10"
                                style={{
                                    background: HERO_DECORATIVE_LINE_GRADIENT,
                                }}
                            />
                            <div
                                className="w-1 h-1 rotate-45"
                                style={{ background: HERO_DECORATIVE_DOT_COLOR }}
                            />
                            <div
                                className="h-px w-10"
                                style={{
                                    background: HERO_DECORATIVE_LINE_GRADIENT,
                                }}
                            />
                        </div>

                        {/* Headline */}
                        <h1
                            className="hero-panel-reveal font-script relative text-5xl sm:text-6xl md:text-7xl lg:text-8xl px-2 leading-[1.24] tracking-tight text-center text-safe-reveal"
                            style={buildRevealStyle({
                                delayMs: revealStaggerMs * 4,
                                durationMs: 420 * revealDurationScale,
                                y: 22,
                                base: compositingStyle,
                            })}
                        >
                            <span
                                className="block mb-2 pb-2"
                                style={{
                                    color: HERO_HEADLINE_DEEP_PLUM,
                                }}
                            >
                                {headlineLine1Start}
                            </span>
                            <span
                                className="block pb-2"
                                style={{
                                    color: HERO_HEADLINE_DEEP_PLUM,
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
                        </h1>

                        {/* Description */}
                        <p
                            className="hero-panel-reveal relative text-base sm:text-lg md:text-xl max-w-2xl mx-auto px-4 leading-relaxed font-medium tracking-wide mt-8 text-center text-safe-reveal"
                            style={buildRevealStyle({
                                delayMs: revealStaggerMs * 5,
                                durationMs: 340 * revealDurationScale,
                                y: 14,
                                base: { color: 'rgba(46,25,43,0.96)' },
                            })}
                        >
                            {description}
                        </p>

                        {/* CTAs */}
                        <div
                            className="hero-panel-reveal pt-8 relative z-30 flex w-full max-w-3xl flex-col items-center gap-3 sm:gap-3.5 mx-auto pointer-events-auto text-safe-reveal"
                            style={buildRevealStyle({
                                delayMs: revealStaggerMs * 6,
                                durationMs: 320 * revealDurationScale,
                                y: 14,
                                base: compositingStyle,
                            })}
                        >
                            <Link
                                href={localizeHref('/konsultacja')}
                                className="group relative z-30 flex w-full max-w-[22rem] items-center justify-center overflow-hidden rounded-full px-8 py-4 pointer-events-auto transition-all duration-300 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[rgba(206,163,120,0.88)] focus-visible:ring-offset-2 focus-visible:ring-offset-[rgba(255,253,250,0.96)] motion-reduce:transform-none"
                                style={{
                                    background: `linear-gradient(
                                        160deg,
                                        rgba(255, 253, 250, 0.96) 0%,
                                        rgba(252, 248, 242, 0.92) 55%,
                                        rgba(250, 245, 238, 0.90) 100%
                                    )`,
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
                                        '0 10px 24px rgba(46,25,43,0.10), 0 1px 0 rgba(255,255,255,0.92) inset',
                                }}
                                onMouseEnter={(e) => {
                                    if (!allowHoverEffects) return;
                                    const el = e.currentTarget as HTMLElement;
                                    el.style.boxShadow =
                                        '0 14px 30px rgba(46,25,43,0.12), 0 1px 0 rgba(255,255,255,0.96) inset';
                                    el.style.borderColor = 'rgba(93,58,93,0.32)';
                                    el.style.transform = 'translateY(-1px)';
                                }}
                                onMouseLeave={(e) => {
                                    if (!allowHoverEffects) return;
                                    const el = e.currentTarget as HTMLElement;
                                    el.style.boxShadow =
                                        '0 10px 24px rgba(46,25,43,0.10), 0 1px 0 rgba(255,255,255,0.92) inset';
                                    el.style.borderColor = 'rgba(206,163,120,0.38)';
                                    el.style.transform = 'translateY(0)';
                                }}
                            >
                                <span
                                    aria-hidden
                                    className="absolute inset-0 opacity-0 transition-opacity duration-300 ease-out group-hover:opacity-100 group-focus-visible:opacity-100 motion-reduce:transition-none"
                                    style={{
                                        background:
                                            'linear-gradient(120deg, transparent 10%, rgba(255,255,255,0.18) 26%, rgba(206,163,120,0.20) 44%, rgba(255,255,255,0.18) 58%, transparent 82%)',
                                    }}
                                />
                                <span
                                    className="relative z-10 flex items-center gap-2.5 text-center font-medium text-sm uppercase"
                                    style={{
                                        letterSpacing: '0.14em',
                                        color: 'rgba(46,25,43,0.88)',
                                        ...premiumUiSansTypographyStyle,
                                    }}
                                >
                                    {primaryCta}
                                    <ChevronRight
                                        size={16}
                                        className="transition-transform duration-200 ease-out group-hover:translate-x-1 group-focus-visible:translate-x-1 motion-reduce:transform-none"
                                        style={{ color: 'rgba(46,25,43,0.88)' }}
                                    />
                                </span>
                            </Link>
                            <Link
                                href={localizeHref('/nasze-centrum')}
                                className="group relative z-30 flex w-full max-w-[22rem] items-center justify-center gap-2 rounded-full px-6 py-3.5 pointer-events-auto transition-all duration-300 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[rgba(93,58,93,0.42)] focus-visible:ring-offset-2 focus-visible:ring-offset-[rgba(255,253,250,0.96)] motion-reduce:transform-none"
                                style={{
                                    background:
                                        'linear-gradient(135deg, rgba(255,253,250,0.72) 0%, rgba(174,145,157,0.08) 100%)',
                                    border: '1px solid rgba(93,58,93,0.38)',
                                    boxShadow:
                                        '0 1px 0 rgba(255,255,255,0.86) inset, 0 10px 22px rgba(46,25,43,0.08)',
                                }}
                                onMouseEnter={(e) => {
                                    if (!allowHoverEffects) return;
                                    const el = e.currentTarget as HTMLElement;
                                    el.style.background =
                                        'linear-gradient(135deg, rgba(255,253,250,0.84) 0%, rgba(174,145,157,0.12) 100%)';
                                    el.style.borderColor = 'rgba(93,58,93,0.5)';
                                    el.style.boxShadow =
                                        '0 1px 0 rgba(255,255,255,0.92) inset, 0 12px 26px rgba(46,25,43,0.10)';
                                }}
                                onMouseLeave={(e) => {
                                    if (!allowHoverEffects) return;
                                    const el = e.currentTarget as HTMLElement;
                                    el.style.background =
                                        'linear-gradient(135deg, rgba(255,253,250,0.72) 0%, rgba(174,145,157,0.08) 100%)';
                                    el.style.borderColor = 'rgba(93,58,93,0.38)';
                                    el.style.boxShadow =
                                        '0 1px 0 rgba(255,255,255,0.86) inset, 0 10px 22px rgba(46,25,43,0.08)';
                                }}
                            >
                                <span
                                    className="relative z-10 text-center font-medium text-sm uppercase"
                                    style={{
                                        letterSpacing: '0.12em',
                                        color: 'rgba(46,25,43,0.82)',
                                        ...premiumUiSansTypographyStyle,
                                    }}
                                >
                                    {secondaryCta}
                                </span>
                                <span
                                    aria-hidden
                                    className="relative z-10 flex h-8 w-8 items-center justify-center rounded-full transition-transform duration-200 ease-out group-hover:translate-x-0.5 group-focus-visible:translate-x-0.5 motion-reduce:transform-none"
                                    style={{
                                        background: 'rgba(119,82,98,0.08)',
                                        border: '1px solid rgba(93,58,93,0.16)',
                                        boxShadow: '0 1px 0 rgba(255,255,255,0.75) inset',
                                    }}
                                >
                                    <ChevronRight
                                        size={14}
                                        style={{ color: 'rgba(46,25,43,0.76)' }}
                                    />
                                </span>
                            </Link>
                        </div>
                    </div>
                </div>
            </div>
        );
    }
);

FuturisticHeroPanel.displayName = 'FuturisticHeroPanel';
export default FuturisticHeroPanel;
