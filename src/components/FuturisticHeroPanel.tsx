'use client';

import React, { useState, useEffect, memo } from 'react';
import { motion } from 'framer-motion';
import Image from 'next/image';
import Link from 'next/link';
import { ChevronRight } from 'lucide-react';

const futuraFontStack = 'Futura, "Futura PT", "Avenir Next", Avenir, "Century Gothic", sans-serif';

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
        useEffect(() => {
            const id = setTimeout(() => setMounted(true), 80);
            return () => clearTimeout(id);
        }, []);

        return (
            <div
                className={`
                relative w-full pointer-events-auto
                transition-all duration-700 ease-[cubic-bezier(.4,0,.2,1)]
                ${mounted ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-2'}
            `}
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

                        {/*
                      Layer B — crisper mid glow ring (tighter spread, less blur)
                    */}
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
                        background: `linear-gradient(
                        160deg,
                        rgba(255, 253, 250, 0.76) 0%,
                        rgba(252, 248, 242, 0.72) 45%,
                        rgba(250, 245, 238, 0.68) 100%
                    )`,
                        backdropFilter: 'blur(32px) saturate(1.6) brightness(1.02)',
                        WebkitBackdropFilter: 'blur(32px) saturate(1.6) brightness(1.02)',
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
                            transition={{ duration: 0.55, delay: 0.15, ease: [0.22, 1, 0.36, 1] }}
                            className="flex justify-center mb-6"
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
                            transition={{ duration: 0.5, delay: 0.22 }}
                            className="flex items-center gap-3 mb-5"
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
                            transition={{ duration: 0.5, delay: 0.28 }}
                            className="flex items-center gap-2 mb-7"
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
                            transition={{ duration: 0.65, delay: 0.32, ease: [0.22, 1, 0.36, 1] }}
                            className="font-script relative text-5xl sm:text-6xl md:text-7xl lg:text-8xl px-2 leading-[1.15] tracking-tight text-center"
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
                            transition={{ duration: 0.55, delay: 0.42 }}
                            className="relative text-base sm:text-lg md:text-xl max-w-2xl mx-auto px-4 leading-relaxed font-medium tracking-wide mt-8 text-center"
                            style={{ color: 'rgba(46,25,43,0.96)' }}
                        >
                            {description}
                        </motion.p>

                        {/* CTAs */}
                        <motion.div
                            initial={{ opacity: 0, y: 14 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.55, delay: 0.52 }}
                            className="pt-8 relative z-30 flex flex-col sm:flex-row gap-4 sm:gap-5 justify-center items-center pointer-events-auto"
                        >
                            {/* Primary */}
                            <Link
                                href={localizeHref('/konsultacja')}
                                className="group relative z-30 px-9 py-3.5 rounded-full overflow-hidden pointer-events-auto transition-all duration-300"
                                style={{
                                    background: 'rgba(255, 252, 248, 0.88)',
                                    backdropFilter: 'blur(12px)',
                                    WebkitBackdropFilter: 'blur(12px)',
                                    border: '1px solid rgba(206,163,120,0.38)',
                                    boxShadow:
                                        '0 2px 12px rgba(46,25,43,0.07), 0 1px 0 rgba(255,255,255,0.9) inset',
                                }}
                                onMouseEnter={(e) => {
                                    const el = e.currentTarget as HTMLElement;
                                    el.style.boxShadow =
                                        '0 4px 18px rgba(93,58,93,0.14), 0 1px 0 rgba(255,255,255,0.9) inset';
                                    el.style.borderColor = 'rgba(93,58,93,0.32)';
                                    el.style.transform = 'translateY(-1px)';
                                }}
                                onMouseLeave={(e) => {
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
                                        fontFamily: futuraFontStack,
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
                                    const el = e.currentTarget as HTMLElement;
                                    el.style.background = 'rgba(93,58,93,0.05)';
                                    el.style.borderColor = 'rgba(93,58,93,0.45)';
                                }}
                                onMouseLeave={(e) => {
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
                                        fontFamily: futuraFontStack,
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
