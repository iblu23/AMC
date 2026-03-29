'use client';

import { useRef } from 'react';
import { motion, useInView } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { usePerformanceMode } from '../hooks/useReducedMotion';
import { TransitionLink } from './TransitionLink';

const HERO_SECTION_DIVIDER_BACKGROUND =
    'linear-gradient(90deg, transparent 0%, rgba(139, 92, 246, 0.4) 30%, rgba(206, 162, 119, 0.4) 70%, transparent 100%)';
const futuraFontStack = 'Futura, "Futura PT", "Avenir Next", Avenir, "Century Gothic", sans-serif';

const AboutSection = () => {
    const { t } = useTranslation();
    const { shouldReduceAnimations } = usePerformanceMode();
    const sectionRef = useRef<HTMLDivElement>(null);
    const isInView = useInView(sectionRef, { once: true, amount: 0.3 });

    return (
        <motion.div
            ref={sectionRef}
            data-bp="about"
            className="relative group h-full lg:max-h-[70vh]"
            initial={shouldReduceAnimations ? false : { opacity: 0, y: 40 }}
            animate={shouldReduceAnimations ? undefined : isInView ? { opacity: 1, y: 0 } : {}}
            transition={
                shouldReduceAnimations ? undefined : { duration: 0.8, ease: [0.22, 1, 0.36, 1] }
            }
        >
            {/* Layer 1: Outer glow - Premium hero style */}
            <div
                className="absolute -inset-6 rounded-[3rem] blur-3xl group-hover:blur-[4rem] transition-all duration-700 -z-10"
                style={{
                    background:
                        'linear-gradient(135deg, rgba(139, 92, 246, 0.1) 0%, rgba(206, 162, 119, 0.08) 50%, rgba(255, 255, 255, 0.05) 100%)',
                    opacity: '0.25',
                }}
            />

            {/* Layer 2: Gradient border */}
            <div className="absolute inset-0 rounded-[3rem] -z-10">
                <div className="w-full h-full rounded-[3rem] p-px">
                    <div className="w-full h-full rounded-[3rem] bg-gradient-to-br from-white/35 via-white/12 to-white/25 dark:from-white/2 dark:via-white/08 dark:to-white/15" />
                </div>
            </div>

            {/* Layer 3: Main glass panel */}
            <div className="relative h-full lg:max-h-[70vh] overflow-hidden rounded-[3rem] bg-gradient-to-br from-white/40 via-white/25 to-white/35 dark:from-white/08 dark:via-white/04 dark:to-white/06 backdrop-blur-[20px] shadow-2xl border border-white/15 dark:border-white/05 group-hover:shadow-xl transition-all duration-500">
                {/* Inner shimmer layers */}
                <div className="absolute inset-0 bg-gradient-to-br from-white/25 via-transparent to-transparent opacity-20 pointer-events-none" />
                <div className="absolute inset-0 rounded-[3rem] bg-gradient-to-tl from-white/10 via-transparent to-transparent opacity-15 pointer-events-none" />

                <div className="relative z-10 flex h-full items-center justify-center w-full p-6 md:p-8 lg:p-12">
                    <div className="space-y-6 relative z-10 w-full max-w-2xl mx-auto text-center">
                        {/* Premium label */}
                        <motion.div
                            initial={{ opacity: 0, y: 10 }}
                            animate={isInView ? { opacity: 1, y: 0 } : {}}
                            transition={{ duration: 0.6, delay: 0.15 }}
                            className="flex items-center justify-center gap-3"
                        >
                            <div className="h-px w-8 bg-gradient-to-r from-transparent to-primary/25" />
                            <span className="text-xs uppercase tracking-[0.2em] text-foreground/40 font-medium">
                                {t('home.about.tag')}
                            </span>
                            <div className="h-px w-8 bg-gradient-to-l from-transparent to-primary/25" />
                        </motion.div>

                        {/* Title */}
                        <motion.div
                            initial={{ opacity: 0, y: 15 }}
                            animate={isInView ? { opacity: 1, y: 0 } : {}}
                            transition={{ duration: 0.6, delay: 0.25, ease: [0.22, 1, 0.36, 1] }}
                            className="space-y-1 text-center"
                        >
                            <h2 className="font-script text-4xl md:text-5xl lg:text-6xl font-semibold tracking-tight text-foreground leading-tight text-center">
                                {t('home.about.title')}
                            </h2>
                        </motion.div>

                        <motion.div
                            className="flex justify-center"
                            initial={{ opacity: 0, scaleX: 0 }}
                            animate={isInView ? { opacity: 1, scaleX: 1 } : {}}
                            transition={{ duration: 0.6, delay: 0.3 }}
                            style={{ transformOrigin: 'center center' }}
                        >
                            <div className="h-px w-20 relative overflow-hidden">
                                <div
                                    className="absolute inset-0"
                                    style={{
                                        background: HERO_SECTION_DIVIDER_BACKGROUND,
                                    }}
                                />
                            </div>
                        </motion.div>

                        {/* Description */}
                        <motion.div
                            initial={{ opacity: 0, y: 15 }}
                            animate={isInView ? { opacity: 1, y: 0 } : {}}
                            transition={{ duration: 0.6, delay: 0.35, ease: [0.22, 1, 0.36, 1] }}
                            className="space-y-4 relative text-base sm:text-lg md:text-xl max-w-2xl mx-auto px-4 leading-relaxed font-light tracking-wide mt-8 text-center font-sans"
                            style={{ color: 'rgba(46,25,43,0.82)' }}
                        >
                            <p>{t('home.about.paragraph1')}</p>
                            <p>{t('home.about.paragraph2')}</p>
                        </motion.div>

                        <motion.div
                            className="flex justify-center"
                            initial={{ opacity: 0 }}
                            animate={isInView ? { opacity: 1 } : {}}
                            transition={{ duration: 0.4, delay: 0.5 }}
                        >
                            <div className="flex items-center gap-2">
                                <div className="h-px w-5 bg-gradient-to-r from-transparent to-primary/30" />
                                <div className="w-1 h-1 rounded-full bg-primary/40" />
                                <div className="h-px w-5 bg-gradient-to-l from-transparent to-primary/30" />
                            </div>
                        </motion.div>

                        {/* CTA Button - Premium style */}
                        <motion.div
                            className="flex justify-center"
                            initial={{ opacity: 0, y: 15 }}
                            animate={isInView ? { opacity: 1, y: 0 } : {}}
                            transition={{ duration: 0.6, delay: 0.45, ease: [0.22, 1, 0.36, 1] }}
                        >
                            <TransitionLink
                                to="/nasze-centrum"
                                className="group/cta relative inline-flex items-center gap-3 px-8 py-4 rounded-full bg-gradient-to-r from-primary/8 via-primary/4 to-transparent text-foreground/70 font-medium tracking-[0.1em] text-sm uppercase border border-primary/20 hover:border-primary/40 backdrop-blur-sm transition-all duration-300 hover:shadow-[0_0_25px_rgba(139,92,�12)]"
                            >
                                <span
                                    className="relative z-10 flex items-center gap-2"
                                    style={{ fontFamily: futuraFontStack }}
                                >
                                    {t('buttons.readMore')}
                                    <ArrowRight
                                        size={16}
                                        className="group-hover/cta:translate-x-1 transition-transform duration-300"
                                    />
                                </span>
                                <div className="absolute inset-0 rounded-full bg-gradient-to-r from-primary/5 to-transparent opacity-0 group-hover/cta:opacity-100 transition-opacity duration-300" />
                            </TransitionLink>
                        </motion.div>
                    </div>
                </div>
            </div>
        </motion.div>
    );
};

export default AboutSection;
