'use client';

import { type ReactNode, useState, useEffect, memo } from 'react';
import { motion } from 'framer-motion';
import Image from 'next/image';

/* ------------------------------------------------------------------ */
/*  Glass Shimmer — warm beige sweep (same as FuturisticHeroPanel)     */
/* ------------------------------------------------------------------ */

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
                animation: 'sectionShimmer 6s ease-in-out infinite',
            }}
        />
        <style>{`
            @keyframes sectionShimmer {
                0%, 100% { background-position: 200% center; }
                50%      { background-position: -200% center; }
            }
        `}</style>
    </div>
));
GlassShimmer.displayName = 'GlassShimmer';

/* ------------------------------------------------------------------ */
/*  Types                                                              */
/* ------------------------------------------------------------------ */

interface SectionIntroPanelProps {
    /** Main heading (JSX or string) */
    title: ReactNode;
    /** Optional subtitle below the diamond separator */
    subtitle?: ReactNode;
    /** Use dangerouslySetInnerHTML for title (e.g. i18n HTML) */
    titleHtml?: string;
    /** Show the Kwiatek logo above the wordmark (default: true) */
    showLogo?: boolean;
    /** Wordmark text (default: "Art Medical Center") */
    wordmark?: string;
    /** Gold-gradient highlighted text in the headline (rendered as second line) */
    highlight?: ReactNode;
    /** Additional className on the outer wrapper */
    className?: string;
    /** Smaller variant for compact sections */
    compact?: boolean;
}

/* ------------------------------------------------------------------ */
/*  Component                                                          */
/* ------------------------------------------------------------------ */

const SectionIntroPanel = memo(
    ({
        title,
        subtitle,
        titleHtml,
        showLogo = true,
        wordmark = 'Art Medical Center',
        highlight,
        className = '',
        compact = false,
    }: SectionIntroPanelProps) => {
        const [mounted, setMounted] = useState(false);
        useEffect(() => {
            const id = setTimeout(() => setMounted(true), 80);
            return () => clearTimeout(id);
        }, []);

        const py = compact ? 'py-8 sm:py-10 md:py-12' : 'py-10 sm:py-14 md:py-16';
        const px = compact ? 'px-5 sm:px-8' : 'px-6 sm:px-10';
        const titleSize = compact
            ? 'text-3xl sm:text-4xl md:text-5xl'
            : 'text-3xl sm:text-4xl md:text-5xl lg:text-6xl';

        return (
            <div
                className={`
                relative w-full max-w-3xl mx-auto pointer-events-auto
                transition-all duration-700 ease-[cubic-bezier(.4,0,.2,1)]
                ${mounted ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-2'}
                ${className}
            `}
            >
                {mounted && (
                    <>
                        {/* Layer A — outermost soft halo */}
                        <div
                            aria-hidden
                            className="pointer-events-none absolute"
                            style={{
                                inset: '-100px',
                                borderRadius: '4.5rem',
                                background: `radial-gradient(ellipse at 50% 50%,
                                rgba(180, 162, 192, 0.12) 0%,
                                rgba(134, 107, 150, 0.06) 48%,
                                transparent 70%)`,
                                filter: 'blur(80px)',
                                zIndex: 0,
                            }}
                        />

                        {/* Layer B — crisper mid glow ring */}
                        <div
                            aria-hidden
                            className="pointer-events-none absolute"
                            style={{
                                inset: '-40px',
                                borderRadius: '3rem',
                                background: `radial-gradient(ellipse at 50% 50%,
                                rgba(158, 135, 172, 0.083) 0%,
                                rgba(134, 107, 150, 0.053) 55%,
                                transparent 72%)`,
                                filter: 'blur(32px)',
                                zIndex: 0,
                            }}
                        />

                        {/* Layer C — gradient stroke border (plum via mask) */}
                        <div
                            aria-hidden
                            className="pointer-events-none absolute inset-0"
                            style={{
                                borderRadius: '2rem',
                                padding: '24px',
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

                        {/* Layer D — drop shadow glow */}
                        <div
                            aria-hidden
                            className="pointer-events-none absolute inset-0 rounded-[2rem]"
                            style={{
                                boxShadow: `
                                0 0 24px 3px rgba(198, 184, 210, 0.165),
                                0 0 64px 12px rgba(158, 135, 172, 0.113),
                                0 0 140px 24px rgba(134, 107, 150, 0.060)
                            `,
                                zIndex: 0,
                            }}
                        />
                    </>
                )}

                {/* Main Panel — warm off-white beige surface */}
                <div
                    className="relative overflow-hidden rounded-[2rem]"
                    style={{
                        background: `linear-gradient(
                        160deg,
                        rgba(255, 253, 250, 0.76) 0%,
                        rgba(252, 248, 242, 0.72) 45%,
                        rgba(250, 245, 238, 0.68) 100%
                    )`,
                        backdropFilter: 'blur(32px) saturate(1.6) brightness(1.02)',
                        WebkitBackdropFilter: 'blur(32px) saturate(1.6) brightness(1.02)',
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

                    {/* Content */}
                    <div
                        className={`relative z-10 flex flex-col items-center justify-center ${px} ${py}`}
                    >
                        {/* Logo */}
                        {showLogo && (
                            <motion.div
                                initial={{ opacity: 0, scale: 0.92 }}
                                whileInView={{ opacity: 1, scale: 1 }}
                                viewport={{ once: true }}
                                transition={{
                                    duration: 0.55,
                                    delay: 0.15,
                                    ease: [0.22, 1, 0.36, 1],
                                }}
                                className="flex justify-center mb-5"
                            >
                                <Image
                                    src="/Kwiatek.png"
                                    alt="Art Medical Center"
                                    width={44}
                                    height={44}
                                    className="object-contain"
                                />
                            </motion.div>
                        )}

                        {/* Wordmark */}
                        <motion.div
                            initial={{ opacity: 0, y: 8 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            viewport={{ once: true }}
                            transition={{ duration: 0.5, delay: 0.22 }}
                            className="flex items-center gap-3 mb-4"
                        >
                            <div
                                className="h-px w-6 sm:w-8"
                                style={{
                                    background:
                                        'linear-gradient(90deg, transparent, rgba(206,163,120,0.38))',
                                }}
                            />
                            <span
                                className="text-[0.65rem] sm:text-xs uppercase font-medium"
                                style={{ letterSpacing: '0.22em', color: 'rgba(46,25,43,0.82)' }}
                            >
                                {wordmark}
                            </span>
                            <div
                                className="h-px w-6 sm:w-8"
                                style={{
                                    background:
                                        'linear-gradient(270deg, transparent, rgba(206,163,120,0.38))',
                                }}
                            />
                        </motion.div>

                        {/* Diamond separator */}
                        <motion.div
                            initial={{ opacity: 0 }}
                            whileInView={{ opacity: 1 }}
                            viewport={{ once: true }}
                            transition={{ duration: 0.5, delay: 0.28 }}
                            className="flex items-center gap-2 mb-6"
                        >
                            <div
                                className="h-px w-8 sm:w-10"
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
                                className="h-px w-8 sm:w-10"
                                style={{
                                    background:
                                        'linear-gradient(270deg, transparent, rgba(206,163,120,0.32))',
                                }}
                            />
                        </motion.div>

                        {/* Title */}
                        <motion.h2
                            initial={{ opacity: 0, y: 18 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            viewport={{ once: true }}
                            transition={{ duration: 0.65, delay: 0.32, ease: [0.22, 1, 0.36, 1] }}
                            className={`font-script relative ${titleSize} px-2 leading-[1.15] tracking-tight text-center`}
                        >
                            {titleHtml ? (
                                <span
                                    style={{ color: 'rgba(46,25,43,0.85)' }}
                                    dangerouslySetInnerHTML={{ __html: titleHtml }}
                                />
                            ) : (
                                <span style={{ color: 'rgba(46,25,43,0.85)' }}>{title}</span>
                            )}
                            {highlight && (
                                <span
                                    className="block pb-1 mt-1"
                                    style={{
                                        background:
                                            'linear-gradient(135deg, #c9935a 0%, #cea378 45%, #b8845a 100%)',
                                        WebkitBackgroundClip: 'text',
                                        WebkitTextFillColor: 'transparent',
                                        backgroundClip: 'text',
                                    }}
                                >
                                    {highlight}
                                </span>
                            )}
                        </motion.h2>

                        {/* Subtitle */}
                        {subtitle && (
                            <motion.p
                                initial={{ opacity: 0, y: 12 }}
                                whileInView={{ opacity: 1, y: 0 }}
                                viewport={{ once: true }}
                                transition={{ duration: 0.55, delay: 0.42 }}
                                className="relative text-sm sm:text-base md:text-lg max-w-xl mx-auto px-2 leading-relaxed font-light tracking-wide mt-6 text-center"
                                style={{ color: 'rgba(46,25,43,0.78)' }}
                            >
                                {subtitle}
                            </motion.p>
                        )}

                        {/* Bottom ornament */}
                        <motion.div
                            initial={{ opacity: 0 }}
                            whileInView={{ opacity: 1 }}
                            viewport={{ once: true }}
                            transition={{ duration: 0.5, delay: subtitle ? 0.52 : 0.42 }}
                            className={`flex items-center gap-3 ${subtitle ? 'mt-8' : 'mt-6'}`}
                        >
                            <div
                                className="h-px w-6"
                                style={{
                                    background:
                                        'linear-gradient(90deg, transparent, rgba(206,163,120,0.30))',
                                }}
                            />
                            <div
                                className="w-1.5 h-1.5 rounded-full"
                                style={{ background: 'rgba(206,163,120,0.40)' }}
                            />
                            <div
                                className="h-px w-6"
                                style={{
                                    background:
                                        'linear-gradient(270deg, transparent, rgba(206,163,120,0.30))',
                                }}
                            />
                        </motion.div>
                    </div>
                </div>
            </div>
        );
    }
);

SectionIntroPanel.displayName = 'SectionIntroPanel';
export default SectionIntroPanel;
