'use client';

import { useRef } from 'react';
import { motion, useInView } from 'framer-motion';
import { usePerformanceMode } from '../hooks/useReducedMotion';

/* ─── Design tokens aligned with FuturisticHeroPanel / IntroGlassPanel ──── */

const PARTNERS_DECORATIVE_LINE_GRADIENT =
    'linear-gradient(90deg, transparent 0%, rgba(174, 145, 157, 0.45) 12%, rgba(174, 145, 159, 0.45) 24%, rgba(151, 124, 137, 0.45) 36%, rgba(143, 116, 129, 0.45) 48%, rgba(134, 104, 119, 0.45) 60%, rgba(119, 82, 98, 0.45) 72%, rgba(91, 59, 74, 0.45) 84%, rgba(63, 33, 46, 0.45) 92%, transparent 100%)';

const PARTNERS_DECORATIVE_DOT_COLOR = 'rgba(119, 82, 98, 0.35)';

interface PartnersClientProps {
    copy: {
        label: string;
        title: string;
        description: string;
    };
}

/**
 * Homepage partners band: editorial header only (no logo grid).
 */
const PartnersClient = ({ copy }: PartnersClientProps) => {
    const sectionRef = useRef<HTMLElement>(null);
    const isInView = useInView(sectionRef, { once: true, amount: 0.2 });
    const { shouldReduceAnimations } = usePerformanceMode();

    return (
        <section ref={sectionRef} data-bp="partners" className="py-0 relative overflow-hidden">
            <div className="max-w-[1400px] mx-auto px-4 sm:px-6 md:px-8 relative z-10 pb-10 sm:pb-12">
                <motion.div
                    initial={shouldReduceAnimations ? false : { opacity: 0, y: 40 }}
                    animate={
                        shouldReduceAnimations ? undefined : isInView ? { opacity: 1, y: 0 } : {}
                    }
                    transition={
                        shouldReduceAnimations
                            ? undefined
                            : { duration: 0.8, ease: [0.22, 0.61, 0.36, 1] }
                    }
                    className="group relative max-w-[800px] mx-auto"
                >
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
                            WebkitMask:
                                'linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)',
                            WebkitMaskComposite: 'xor',
                            maskComposite: 'exclude',
                            zIndex: 10,
                        }}
                    />

                    <div
                        className="relative rounded-[2rem] overflow-hidden"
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
                            boxShadow:
                                '0 1px 0 rgba(255,255,255,0.88) inset, 0 6px 28px rgba(0,0,0,0.05)',
                            zIndex: 2,
                        }}
                    >
                        <div
                            aria-hidden
                            className="absolute top-0 inset-x-0 h-px pointer-events-none"
                            style={{ background: PARTNERS_DECORATIVE_LINE_GRADIENT }}
                        />
                        <div
                            aria-hidden
                            className="absolute bottom-0 inset-x-0 h-px pointer-events-none"
                            style={{ background: PARTNERS_DECORATIVE_LINE_GRADIENT }}
                        />

                        <div
                            aria-hidden
                            className="absolute inset-0 rounded-[2rem] pointer-events-none"
                            style={{
                                background:
                                    'radial-gradient(ellipse at 50% 0%, rgba(255,255,255,0.15) 0%, transparent 60%)',
                            }}
                        />

                        <div className="relative z-10 p-6 md:p-8 lg:p-10">
                            <div className="space-y-6">
                                <motion.div
                                    initial={{ opacity: 0, y: 8 }}
                                    animate={isInView ? { opacity: 1, y: 0 } : {}}
                                    transition={{
                                        duration: 0.32,
                                        delay: 0.08,
                                        ease: [0.22, 0.61, 0.36, 1],
                                    }}
                                    className="flex items-center justify-center gap-3"
                                >
                                    <div
                                        className="h-px w-8"
                                        style={{ background: PARTNERS_DECORATIVE_LINE_GRADIENT }}
                                    />
                                    <span
                                        className="font-sans text-xs font-medium uppercase"
                                        style={{
                                            letterSpacing: '0.22em',
                                            color: 'rgba(46, 25, 43, 0.55)',
                                        }}
                                    >
                                        {copy.label}
                                    </span>
                                    <div
                                        className="h-px w-8"
                                        style={{ background: PARTNERS_DECORATIVE_LINE_GRADIENT }}
                                    />
                                </motion.div>

                                <motion.h2
                                    initial={{ opacity: 0, y: 14 }}
                                    animate={isInView ? { opacity: 1, y: 0 } : {}}
                                    transition={{
                                        duration: 0.42,
                                        delay: 0.16,
                                        ease: [0.22, 0.61, 0.36, 1],
                                    }}
                                    className="font-script text-2xl sm:text-3xl md:text-4xl font-semibold tracking-tight leading-tight text-center"
                                    style={{ color: 'rgb(119, 82, 98)' }}
                                >
                                    {copy.title}
                                </motion.h2>

                                <motion.div
                                    className="flex justify-center"
                                    initial={{ opacity: 0, scaleX: 0 }}
                                    animate={isInView ? { opacity: 1, scaleX: 1 } : {}}
                                    transition={{
                                        duration: 0.5,
                                        delay: 0.24,
                                        ease: [0.22, 0.61, 0.36, 1],
                                    }}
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

                                <motion.p
                                    initial={{ opacity: 0, y: 10 }}
                                    animate={isInView ? { opacity: 1, y: 0 } : {}}
                                    transition={{ duration: 0.42, delay: 0.32 }}
                                    className="text-base sm:text-lg md:text-xl max-w-2xl mx-auto leading-relaxed font-light text-center"
                                    style={{ color: 'rgba(46, 25, 43, 0.70)' }}
                                >
                                    {copy.description}
                                </motion.p>

                                <motion.div
                                    className="flex justify-center"
                                    initial={{ opacity: 0 }}
                                    animate={isInView ? { opacity: 1 } : {}}
                                    transition={{ duration: 0.4, delay: 0.4 }}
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
                                            style={{ background: PARTNERS_DECORATIVE_DOT_COLOR }}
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
                            </div>
                        </div>
                    </div>
                </motion.div>
            </div>
        </section>
    );
};

export default PartnersClient;
