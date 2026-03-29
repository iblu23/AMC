'use client';

import { memo, useRef } from 'react';
import { motion, useInView } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { TransitionLink } from './TransitionLink';

const futuraFontStack = 'Futura, "Futura PT", "Avenir Next", Avenir, "Century Gothic", sans-serif';

const Services = memo(() => {
    const { t } = useTranslation();
    const sectionRef = useRef<HTMLElement>(null);
    const isInView = useInView(sectionRef, { once: true, amount: 0.2 });

    return (
        <section
            ref={sectionRef}
            id="uslugi"
            data-bp="services"
            className="pt-20 pb-4 overflow-hidden bg-transparent relative"
        >
            {/* Background Layer */}
            <div className="absolute inset-0 pointer-events-none">
                <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-purple-100/20 via-transparent to-transparent dark:from-purple-900/08" />
                <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_bottom_left,_var(--tw-gradient-stops))] from-amber-50/20 via-transparent to-transparent dark:from-amber-900/06" />
            </div>

            {/* Premium Header - Hero-style Glass Panel */}
            <motion.div
                initial={{ opacity: 0, y: 40 }}
                animate={isInView ? { opacity: 1, y: 0 } : {}}
                transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
                className="relative group max-w-[900px] mx-auto mb-16"
            >
                {/* Layer 1: Outer glow */}
                <div
                    className="absolute -inset-8 rounded-[3rem] blur-3xl group-hover:blur-[4rem] transition-all duration-700 -z-10"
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
                <div className="relative rounded-[3rem] bg-gradient-to-br from-white/40 via-white/25 to-white/35 dark:from-white/10 dark:via-white/05 dark:to-white/08 backdrop-blur-[24px] shadow-2xl border border-white/20 dark:border-white/06 transition-all duration-500 overflow-hidden">
                    {/* Inner shimmer */}
                    <div className="absolute inset-0 bg-gradient-to-br from-white/30 via-transparent to-transparent opacity-35 pointer-events-none" />
                    <div className="absolute inset-0 rounded-[3rem] bg-gradient-to-br from-white/12 via-white/06 to-white/10 dark:from-white/04 dark:via-white/02 dark:to-white/03 backdrop-blur-[16px] opacity-45 pointer-events-none" />

                    <div className="relative z-10 px-6 py-12 md:py-14">
                        {/* Top decorative lines */}
                        <motion.div
                            className="absolute top-0 inset-x-0 h-px bg-gradient-to-r from-transparent via-primary/20 to-transparent"
                            initial={{ scaleX: 0 }}
                            animate={isInView ? { scaleX: 1 } : {}}
                            transition={{ duration: 1.2, delay: 0.1 }}
                        />
                        <motion.div
                            className="absolute top-0.5 inset-x-0 h-px bg-gradient-to-r from-transparent via-warm/10 to-transparent"
                            initial={{ scaleX: 0 }}
                            animate={isInView ? { scaleX: 1 } : {}}
                            transition={{ duration: 1.5, delay: 0.2 }}
                        />

                        {/* Premium label */}
                        <motion.div
                            initial={{ opacity: 0, y: 10 }}
                            animate={isInView ? { opacity: 1, y: 0 } : {}}
                            transition={{ duration: 0.6, delay: 0.15 }}
                            className="flex items-center justify-center gap-3 mb-5"
                        >
                            <div className="h-px w-8 bg-gradient-to-r from-transparent to-primary/25" />
                            <span className="text-xs uppercase tracking-[0.25em] text-foreground/35 font-medium">
                                {t('services.section.tag')}
                            </span>
                            <div className="h-px w-8 bg-gradient-to-l from-transparent to-primary/25" />
                        </motion.div>

                        {/* Title */}
                        <motion.h3
                            initial={{ opacity: 0, y: 15 }}
                            animate={isInView ? { opacity: 1, y: 0 } : {}}
                            transition={{ duration: 0.6, delay: 0.25, ease: [0.22, 1, 0.36, 1] }}
                            className="font-script text-3xl sm:text-4xl md:text-5xl font-semibold tracking-tight text-center mb-8"
                        >
                            <span className="bg-gradient-to-r from-foreground via-foreground/85 to-foreground bg-clip-text text-transparent">
                                {t('services.section.title')} {t('services.section.titleHighlight')}
                            </span>
                        </motion.h3>

                        {/* Buttons - Premium style */}
                        <motion.div
                            initial={{ opacity: 0, y: 15 }}
                            animate={isInView ? { opacity: 1, y: 0 } : {}}
                            transition={{ duration: 0.6, delay: 0.35, ease: [0.22, 1, 0.36, 1] }}
                            className="flex flex-wrap items-center justify-center gap-3"
                        >
                            <TransitionLink
                                to="/cennik"
                                className="group/btn relative px-8 py-3 rounded-full bg-gradient-to-r from-primary/8 via-primary/4 to-transparent text-foreground/70 font-medium tracking-[0.1em] text-sm uppercase border border-primary/20 hover:border-primary/40 backdrop-blur-sm transition-all duration-300"
                            >
                                <span
                                    className="relative z-10"
                                    style={{ fontFamily: futuraFontStack }}
                                >
                                    {t('services.section.priceListButton')}
                                </span>
                                <div className="absolute inset-0 rounded-full bg-gradient-to-r from-primary/5 to-transparent opacity-0 group-hover/btn:opacity-100 transition-opacity duration-300" />
                            </TransitionLink>
                            <TransitionLink
                                to="/galeria"
                                className="group/btn relative px-8 py-3 rounded-full bg-gradient-to-r from-primary/8 via-primary/4 to-transparent text-foreground/70 font-medium tracking-[0.1em] text-sm uppercase border border-primary/20 hover:border-primary/40 backdrop-blur-sm transition-all duration-300"
                            >
                                <span
                                    className="relative z-10"
                                    style={{ fontFamily: futuraFontStack }}
                                >
                                    {t('services.section.galleryButton')}
                                </span>
                                <div className="absolute inset-0 rounded-full bg-gradient-to-r from-primary/5 to-transparent opacity-0 group-hover/btn:opacity-100 transition-opacity duration-300" />
                            </TransitionLink>
                            <TransitionLink
                                to="/zabiegi"
                                className="group/btn relative px-8 py-3 rounded-full bg-gradient-to-r from-primary/8 via-primary/4 to-transparent text-foreground/70 font-medium tracking-[0.1em] text-sm uppercase border border-primary/20 hover:border-primary/40 backdrop-blur-sm transition-all duration-300"
                            >
                                <span
                                    className="relative z-10"
                                    style={{ fontFamily: futuraFontStack }}
                                >
                                    {t('services.section.allButton')}
                                </span>
                                <div className="absolute inset-0 rounded-full bg-gradient-to-r from-primary/5 to-transparent opacity-0 group-hover/btn:opacity-100 transition-opacity duration-300" />
                            </TransitionLink>
                        </motion.div>

                        {/* Bottom decorative lines */}
                        <motion.div
                            className="absolute bottom-0.5 inset-x-0 h-px bg-gradient-to-r from-transparent via-warm/10 to-transparent"
                            initial={{ scaleX: 0 }}
                            animate={isInView ? { scaleX: 1 } : {}}
                            transition={{ duration: 1.5, delay: 0.3 }}
                        />
                        <motion.div
                            className="absolute bottom-0 inset-x-0 h-px bg-gradient-to-r from-transparent via-primary/20 to-transparent"
                            initial={{ scaleX: 0 }}
                            animate={isInView ? { scaleX: 1 } : {}}
                            transition={{ duration: 1.2, delay: 0.4 }}
                        />
                    </div>
                </div>
            </motion.div>
        </section>
    );
});

Services.displayName = 'Services';

export default Services;
