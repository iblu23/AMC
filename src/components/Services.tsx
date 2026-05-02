'use client';

import { memo, useRef } from 'react';
import Link from 'next/link';
import { motion, useInView } from 'framer-motion';
import { useTranslation } from 'react-i18next';

const premiumUiSansFontFamily = 'var(--font-body, sans-serif)';
const SERVICES_DECORATIVE_LINE_GRADIENT =
    'linear-gradient(90deg, transparent 0%, rgba(174, 145, 157, 0.45) 12%, rgba(174, 145, 159, 0.45) 24%, rgba(151, 124, 137, 0.45) 36%, rgba(143, 116, 129, 0.45) 48%, rgba(134, 104, 119, 0.45) 60%, rgba(119, 82, 98, 0.45) 72%, rgba(91, 59, 74, 0.45) 84%, rgba(63, 33, 46, 0.45) 92%, transparent 100%)';
const SERVICES_DECORATIVE_DOT_COLOR = 'rgba(119, 82, 98, 0.35)';

const Services = memo(() => {
    const { t, i18n } = useTranslation();
    const currentLang = (i18n.resolvedLanguage || i18n.language || 'pl').split('-')[0];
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
                transition={{ duration: 0.8, ease: [0.22, 0.61, 0.36, 1] }}
                className="relative group max-w-[900px] mx-auto mb-16"
            >
                <div
                    aria-hidden
                    className="pointer-events-none absolute inset-0"
                    style={{
                        borderRadius: '2rem',
                        padding: '5px',
                        background: `linear-gradient(
                            148deg,
                            rgba(91, 59, 74, 0.55) 0%,
                            rgba(119, 82, 98, 0.55) 18%,
                            rgba(151, 124, 137, 0.55) 38%,
                            rgba(174, 145, 157, 0.55) 50%,
                            rgba(151, 124, 137, 0.55) 62%,
                            rgba(134, 104, 119, 0.55) 82%,
                            rgba(63, 33, 46, 0.55) 100%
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
                        style={{ background: SERVICES_DECORATIVE_LINE_GRADIENT }}
                    />
                    <div
                        aria-hidden
                        className="absolute bottom-0 inset-x-0 h-px pointer-events-none"
                        style={{ background: SERVICES_DECORATIVE_LINE_GRADIENT }}
                    />
                    <div
                        aria-hidden
                        className="absolute inset-0 rounded-[2rem] pointer-events-none"
                        style={{
                            background:
                                'radial-gradient(ellipse at 50% 0%, rgba(255,255,255,0.15) 0%, transparent 60%)',
                        }}
                    />

                    <div className="relative z-10 px-6 py-12 md:py-14">
                        <motion.div
                            initial={{ opacity: 0, y: 8 }}
                            animate={isInView ? { opacity: 1, y: 0 } : {}}
                            transition={{
                                duration: 0.32,
                                delay: 0.08,
                                ease: [0.22, 0.61, 0.36, 1],
                            }}
                            className="flex items-center justify-center gap-3 mb-5"
                        >
                            <div
                                className="h-px w-8"
                                style={{ background: SERVICES_DECORATIVE_LINE_GRADIENT }}
                            />
                            <span
                                className="text-xs uppercase font-medium"
                                style={{
                                    letterSpacing: '0.22em',
                                    color: 'rgba(46, 25, 43, 0.55)',
                                }}
                            >
                                {t('services.section.tag')}
                            </span>
                            <div
                                className="h-px w-8"
                                style={{ background: SERVICES_DECORATIVE_LINE_GRADIENT }}
                            />
                        </motion.div>

                        <motion.h3
                            initial={{ opacity: 0, y: 14 }}
                            animate={isInView ? { opacity: 1, y: 0 } : {}}
                            transition={{
                                duration: 0.42,
                                delay: 0.16,
                                ease: [0.22, 0.61, 0.36, 1],
                            }}
                            className="font-script text-3xl sm:text-4xl md:text-5xl font-semibold tracking-tight text-center mb-8"
                            style={{ color: 'rgb(119, 82, 98)' }}
                        >
                            {t('services.section.title')} {t('services.section.titleHighlight')}
                        </motion.h3>

                        <motion.div
                            className="flex justify-center mb-8"
                            initial={{ opacity: 0, scaleX: 0 }}
                            animate={isInView ? { opacity: 1, scaleX: 1 } : {}}
                            transition={{ duration: 0.5, delay: 0.24, ease: [0.22, 0.61, 0.36, 1] }}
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

                        <motion.div
                            initial={{ opacity: 0, y: 14 }}
                            animate={isInView ? { opacity: 1, y: 0 } : {}}
                            transition={{
                                duration: 0.34,
                                delay: 0.32,
                                ease: [0.22, 0.61, 0.36, 1],
                            }}
                            className="flex flex-wrap items-center justify-center gap-3"
                        >
                            <Link
                                href={`/${currentLang}/cennik`}
                                prefetch={false}
                                className="group/btn relative px-8 py-3 rounded-full text-sm uppercase transition-all duration-300"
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
                                    className="relative z-10 font-medium"
                                    style={{
                                        fontFamily: premiumUiSansFontFamily,
                                        letterSpacing: '0.14em',
                                        color: 'rgba(46, 25, 43, 0.75)',
                                    }}
                                >
                                    {t('services.section.priceListButton')}
                                </span>
                            </Link>
                            <Link
                                href={`/${currentLang}/galeria`}
                                prefetch={false}
                                className="group/btn relative px-8 py-3 rounded-full text-sm uppercase transition-all duration-300"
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
                                    className="relative z-10 font-medium"
                                    style={{
                                        fontFamily: premiumUiSansFontFamily,
                                        letterSpacing: '0.14em',
                                        color: 'rgba(46, 25, 43, 0.75)',
                                    }}
                                >
                                    {t('services.section.galleryButton')}
                                </span>
                            </Link>
                            <Link
                                href={`/${currentLang}/zabiegi`}
                                prefetch={false}
                                className="group/btn relative px-8 py-3 rounded-full text-sm uppercase transition-all duration-300"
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
                                    className="relative z-10 font-medium"
                                    style={{
                                        fontFamily: premiumUiSansFontFamily,
                                        letterSpacing: '0.14em',
                                        color: 'rgba(46, 25, 43, 0.75)',
                                    }}
                                >
                                    {t('services.section.allButton')}
                                </span>
                            </Link>
                        </motion.div>

                        <motion.div
                            className="flex justify-center mt-8"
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
                                    style={{ background: SERVICES_DECORATIVE_DOT_COLOR }}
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
            </motion.div>
        </section>
    );
});

Services.displayName = 'Services';

export default Services;
