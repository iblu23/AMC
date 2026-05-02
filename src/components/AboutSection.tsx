'use client';

import { useRef, memo } from 'react';
import Link from 'next/link';
import { motion, useInView } from 'framer-motion';
import { ChevronRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { usePerformanceMode } from '../hooks/useReducedMotion';

/* ─── Design tokens aligned with FuturisticHeroPanel / IntroGlassPanel ──── */

const ABOUT_EASE: [number, number, number, number] = [0.22, 0.61, 0.36, 1];

const ABOUT_DECORATIVE_LINE_GRADIENT =
    'linear-gradient(90deg, transparent 0%, rgba(174, 145, 157, 0.45) 12%, rgba(174, 145, 159, 0.45) 24%, rgba(151, 124, 137, 0.45) 36%, rgba(143, 116, 129, 0.45) 48%, rgba(134, 104, 119, 0.45) 60%, rgba(119, 82, 98, 0.45) 72%, rgba(91, 59, 74, 0.45) 84%, rgba(63, 33, 46, 0.45) 92%, transparent 100%)';

const ABOUT_DECORATIVE_DOT_COLOR = 'rgba(119, 82, 98, 0.35)';

const premiumUiSansFontFamily = 'var(--font-body, sans-serif)';

/* ─── Glass Shimmer (subtle variant) ────────────────────────────────────── */

const AboutGlassShimmer = memo(() => (
    <div
        aria-hidden
        className="absolute inset-0 overflow-hidden rounded-[2rem] pointer-events-none"
    >
        <div
            className="absolute inset-0 opacity-[0.025]"
            style={{
                background: `linear-gradient(
                    120deg,
                    transparent 20%,
                    rgba(206,163,120,0.35) 36%,
                    rgba(255,253,250,0.5) 42%,
                    rgba(206,163,120,0.35) 48%,
                    transparent 64%
                )`,
                backgroundSize: '200% 100%',
                animation: 'aboutGlassShimmer 8s ease-in-out infinite',
            }}
        />
        <style>{`
            @keyframes aboutGlassShimmer {
                0%, 100% { background-position: 200% center; }
                50%      { background-position: -200% center; }
            }
        `}</style>
    </div>
));
AboutGlassShimmer.displayName = 'AboutGlassShimmer';

/* ─── Component ─────────────────────────────────────────────────────────── */

const AboutSection = () => {
    const { t, i18n } = useTranslation();
    const currentLang = (i18n.resolvedLanguage || i18n.language || 'pl').split('-')[0];
    const { shouldReduceAnimations } = usePerformanceMode();
    const sectionRef = useRef<HTMLDivElement>(null);
    const isInView = useInView(sectionRef, { once: true, amount: 0.3 });

    const stagger = 0.08;

    return (
        <motion.div
            ref={sectionRef}
            data-bp="about"
            className="relative group h-full lg:max-h-[70vh]"
            initial={shouldReduceAnimations ? false : { opacity: 0, y: 40 }}
            animate={shouldReduceAnimations ? undefined : isInView ? { opacity: 1, y: 0 } : {}}
            transition={shouldReduceAnimations ? undefined : { duration: 0.8, ease: ABOUT_EASE }}
        >
            {/* ═══ BORDER — Mask-based gradient stroke (1/3 of hero's 16 px = ~5 px) ═══ */}
            <div
                aria-hidden
                className="pointer-events-none absolute inset-0"
                style={{
                    borderRadius: '2rem',
                    padding: '5px',
                    background: `linear-gradient(
                        148deg,
                        rgba(91, 59, 74, 0.55)     0%,
                        rgba(119, 82, 98, 0.55)   18%,
                        rgba(151, 124, 137, 0.55)  38%,
                        rgba(174, 145, 157, 0.55)  50%,
                        rgba(151, 124, 137, 0.55)  62%,
                        rgba(134, 104, 119, 0.55)  82%,
                        rgba(63, 33, 46, 0.55)    100%
                    )`,
                    WebkitMask: 'linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)',
                    WebkitMaskComposite: 'xor',
                    maskComposite: 'exclude',
                    zIndex: 10,
                }}
            />

            {/* ═══ MAIN PANEL — warm off-white beige glass surface ═══ */}
            <div
                className="relative h-full lg:max-h-[70vh] overflow-hidden rounded-[2rem]"
                style={{
                    background: `linear-gradient(
                        160deg,
                        rgba(255, 253, 250, 0.78) 0%,
                        rgba(252, 248, 242, 0.74) 45%,
                        rgba(250, 245, 238, 0.70) 100%
                    )`,
                    backdropFilter: 'blur(28px) saturate(1.6) brightness(1.02)',
                    WebkitBackdropFilter: 'blur(28px) saturate(1.6) brightness(1.02)',
                    border: '1px solid rgba(206, 163, 120, 0.18)',
                    boxShadow: '0 1px 0 rgba(255,255,255,0.88) inset, 0 6px 28px rgba(0,0,0,0.05)',
                    zIndex: 2,
                }}
            >
                <AboutGlassShimmer />

                {/* Top decorative rule */}
                <div
                    aria-hidden
                    className="absolute top-0 inset-x-0 h-px pointer-events-none"
                    style={{ background: ABOUT_DECORATIVE_LINE_GRADIENT }}
                />
                {/* Bottom decorative rule */}
                <div
                    aria-hidden
                    className="absolute bottom-0 inset-x-0 h-px pointer-events-none"
                    style={{ background: ABOUT_DECORATIVE_LINE_GRADIENT }}
                />

                {/* Subtle inner radial highlight */}
                <div
                    aria-hidden
                    className="absolute inset-0 rounded-[2rem] pointer-events-none"
                    style={{
                        background:
                            'radial-gradient(ellipse at 50% 0%, rgba(255,255,255,0.15) 0%, transparent 60%)',
                    }}
                />

                {/* ── Content ─────────────────────────────────────── */}
                <div className="relative z-10 flex h-full items-center justify-center w-full p-6 md:p-8 lg:p-12">
                    <div className="space-y-6 relative z-10 w-full max-w-2xl mx-auto text-center">
                        {/* Premium label with plum decorative lines */}
                        <motion.div
                            initial={{ opacity: 0, y: 8 }}
                            animate={isInView ? { opacity: 1, y: 0 } : {}}
                            transition={{ duration: 0.32, delay: stagger, ease: ABOUT_EASE }}
                            className="flex items-center justify-center gap-3"
                        >
                            <div
                                className="h-px w-8"
                                style={{ background: ABOUT_DECORATIVE_LINE_GRADIENT }}
                            />
                            <span
                                className="text-xs uppercase font-medium"
                                style={{
                                    letterSpacing: '0.22em',
                                    color: 'rgba(46, 25, 43, 0.55)',
                                }}
                            >
                                {t('home.about.tag')}
                            </span>
                            <div
                                className="h-px w-8"
                                style={{ background: ABOUT_DECORATIVE_LINE_GRADIENT }}
                            />
                        </motion.div>

                        {/* Title */}
                        <motion.div
                            initial={{ opacity: 0, y: 14 }}
                            animate={isInView ? { opacity: 1, y: 0 } : {}}
                            transition={{ duration: 0.42, delay: stagger * 2, ease: ABOUT_EASE }}
                            className="text-center"
                        >
                            <h2
                                className="font-script text-4xl md:text-5xl lg:text-6xl font-semibold tracking-tight leading-tight text-center"
                                style={{ color: 'rgb(119, 82, 98)' }}
                            >
                                {t('home.about.title')}
                            </h2>
                        </motion.div>

                        {/* Plum decorative divider */}
                        <motion.div
                            className="flex justify-center"
                            initial={{ opacity: 0, scaleX: 0 }}
                            animate={isInView ? { opacity: 1, scaleX: 1 } : {}}
                            transition={{ duration: 0.5, delay: stagger * 3, ease: ABOUT_EASE }}
                            style={{ transformOrigin: 'center center' }}
                        >
                            <div
                                className="h-[2px] w-20 rounded-full"
                                style={{
                                    background:
                                        'linear-gradient(90deg, transparent 0%, rgba(119, 82, 98, 0.5) 25%, rgba(91, 59, 74, 0.7) 50%, rgba(119, 82, 98, 0.5) 75%, transparent 100%)',
                                }}
                            />
                        </motion.div>

                        {/* Description */}
                        <motion.div
                            initial={{ opacity: 0, y: 14 }}
                            animate={isInView ? { opacity: 1, y: 0 } : {}}
                            transition={{ duration: 0.42, delay: stagger * 4, ease: ABOUT_EASE }}
                            className="space-y-4 relative text-base sm:text-lg md:text-xl max-w-2xl mx-auto px-4 leading-relaxed font-light tracking-wide mt-8 text-center"
                            style={{ color: 'rgba(46, 25, 43, 0.82)' }}
                        >
                            <p>{t('home.about.paragraph1')}</p>
                            <p>{t('home.about.paragraph2')}</p>
                        </motion.div>

                        {/* Bottom ornament — dot-and-line motif from hero */}
                        <motion.div
                            className="flex justify-center"
                            initial={{ opacity: 0 }}
                            animate={isInView ? { opacity: 1 } : {}}
                            transition={{ duration: 0.4, delay: stagger * 5 }}
                        >
                            <div className="flex items-center gap-2">
                                <div
                                    className="h-px w-7"
                                    style={{
                                        background:
                                            'linear-gradient(to right, transparent, rgba(143, 116, 129, 0.30))',
                                    }}
                                />
                                <div
                                    className="w-1 h-1 rotate-45"
                                    style={{ background: ABOUT_DECORATIVE_DOT_COLOR }}
                                />
                                <div
                                    className="h-px w-7"
                                    style={{
                                        background:
                                            'linear-gradient(to left, transparent, rgba(143, 116, 129, 0.30))',
                                    }}
                                />
                            </div>
                        </motion.div>

                        {/* CTA — hero-style pill */}
                        <motion.div
                            className="flex justify-center"
                            initial={{ opacity: 0, y: 14 }}
                            animate={isInView ? { opacity: 1, y: 0 } : {}}
                            transition={{ duration: 0.34, delay: stagger * 6, ease: ABOUT_EASE }}
                        >
                            <Link
                                href={`/${currentLang}/nasze-centrum`}
                                prefetch={false}
                                className="group/cta relative inline-flex items-center gap-2 px-9 py-3.5 rounded-full overflow-hidden transition-all duration-300"
                                style={{
                                    background: 'rgba(255, 252, 248, 0.88)',
                                    backdropFilter: 'blur(12px)',
                                    WebkitBackdropFilter: 'blur(12px)',
                                    border: '1px solid rgba(206, 163, 120, 0.32)',
                                    boxShadow:
                                        '0 2px 12px rgba(46, 25, 43, 0.06), 0 1px 0 rgba(255,255,255,0.9) inset',
                                }}
                            >
                                <span
                                    className="relative z-10 flex items-center gap-2 font-medium text-sm uppercase"
                                    style={{
                                        letterSpacing: '0.14em',
                                        color: 'rgba(46, 25, 43, 0.75)',
                                        fontFamily: premiumUiSansFontFamily,
                                    }}
                                >
                                    {t('buttons.readMore')}
                                    <ChevronRight
                                        size={14}
                                        className="group-hover/cta:translate-x-0.5 transition-transform duration-200"
                                    />
                                </span>
                            </Link>
                        </motion.div>
                    </div>
                </div>
            </div>
        </motion.div>
    );
};

export default AboutSection;
