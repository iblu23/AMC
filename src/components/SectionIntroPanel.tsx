'use client';

import { type ReactNode, useState, useEffect, memo } from 'react';
import { motion } from 'framer-motion';
import Image from 'next/image';

const INTRO_DECORATIVE_LINE_GRADIENT =
    'linear-gradient(90deg, transparent 0%, rgba(174, 145, 157, 0.5) 12%, rgba(174, 145, 159, 0.5) 24%, rgba(151, 124, 137, 0.5) 36%, rgba(143, 116, 129, 0.5) 48%, rgba(134, 104, 119, 0.5) 60%, rgba(119, 82, 98, 0.5) 72%, rgba(91, 59, 74, 0.5) 84%, rgba(63, 33, 46, 0.5) 92%, transparent 100%)';
const INTRO_DECORATIVE_ACCENT_GRADIENT =
    'linear-gradient(140deg, rgb(174, 145, 157) 0%, rgb(174, 145, 159) 14%, rgb(151, 124, 137) 28%, rgb(143, 116, 129) 42%, rgb(134, 104, 119) 58%, rgb(119, 82, 98) 74%, rgb(91, 59, 74) 88%, rgb(63, 33, 46) 100%)';
const INTRO_DECORATIVE_DOT_COLOR = 'rgba(119, 82, 98, 0.42)';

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
    /** Override heading colour for both title and highlight (solid colour, e.g. 'rgb(119,82,98)') */
    headingColor?: string;
    /** When set, the main title uses this font stack instead of the script heading font. */
    titleFontFamily?: string;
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
        headingColor,
        titleFontFamily,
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
                        {/* Layer C — gradient stroke border (plum via mask) */}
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
                            background: INTRO_DECORATIVE_LINE_GRADIENT,
                        }}
                    />
                    {/* Bottom champagne rule */}
                    <div
                        aria-hidden
                        className="absolute bottom-0 inset-x-0 h-px pointer-events-none"
                        style={{
                            background: INTRO_DECORATIVE_LINE_GRADIENT,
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
                                    background: INTRO_DECORATIVE_LINE_GRADIENT,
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
                                    background: INTRO_DECORATIVE_LINE_GRADIENT,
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
                                    background: INTRO_DECORATIVE_LINE_GRADIENT,
                                }}
                            />
                            <div
                                className="w-1 h-1 rotate-45"
                                style={{ background: INTRO_DECORATIVE_ACCENT_GRADIENT }}
                            />
                            <div
                                className="h-px w-8 sm:w-10"
                                style={{
                                    background: INTRO_DECORATIVE_LINE_GRADIENT,
                                }}
                            />
                        </motion.div>

                        {/* Title */}
                        <motion.h2
                            initial={{ y: 18 }}
                            whileInView={{ y: 0 }}
                            viewport={{ once: true }}
                            transition={{ duration: 0.65, delay: 0.32, ease: [0.22, 1, 0.36, 1] }}
                            className={`relative ${titleSize} px-2 leading-[1.15] tracking-tight text-center text-safe-reveal ${
                                titleFontFamily ? 'font-semibold' : 'font-script'
                            }`}
                            style={
                                titleFontFamily
                                    ? { fontFamily: titleFontFamily }
                                    : undefined
                            }
                        >
                            {titleHtml ? (
                                <span
                                    style={{ color: headingColor ?? 'rgba(46,25,43,0.85)' }}
                                    dangerouslySetInnerHTML={{ __html: titleHtml }}
                                />
                            ) : (
                                <span style={{ color: headingColor ?? 'rgba(46,25,43,0.85)' }}>
                                    {title}
                                </span>
                            )}
                            {highlight &&
                                (headingColor ? (
                                    <span
                                        className="block pb-1 mt-1"
                                        style={{ color: headingColor }}
                                    >
                                        {highlight}
                                    </span>
                                ) : (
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
                                ))}
                        </motion.h2>

                        {/* Subtitle */}
                        {subtitle && (
                            <motion.p
                                initial={{ y: 12 }}
                                whileInView={{ y: 0 }}
                                viewport={{ once: true }}
                                transition={{ duration: 0.55, delay: 0.42 }}
                                className="relative text-sm sm:text-base md:text-lg max-w-xl mx-auto px-2 leading-relaxed font-light tracking-wide mt-6 text-center text-safe-reveal"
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
                                    background: INTRO_DECORATIVE_LINE_GRADIENT,
                                }}
                            />
                            <div
                                className="w-1.5 h-1.5 rounded-full"
                                style={{ background: INTRO_DECORATIVE_DOT_COLOR }}
                            />
                            <div
                                className="h-px w-6"
                                style={{
                                    background: INTRO_DECORATIVE_LINE_GRADIENT,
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
