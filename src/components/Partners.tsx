'use client';

import { useRef } from 'react';
import { motion, useInView } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { usePerformanceMode } from '../hooks/useReducedMotion';
import SmartImage from '@/components/images/SmartImage';

/* ─── Design tokens aligned with FuturisticHeroPanel / IntroGlassPanel ──── */

const PARTNERS_DECORATIVE_LINE_GRADIENT =
    'linear-gradient(90deg, transparent 0%, rgba(174, 145, 157, 0.45) 12%, rgba(174, 145, 159, 0.45) 24%, rgba(151, 124, 137, 0.45) 36%, rgba(143, 116, 129, 0.45) 48%, rgba(134, 104, 119, 0.45) 60%, rgba(119, 82, 98, 0.45) 72%, rgba(91, 59, 74, 0.45) 84%, rgba(63, 33, 46, 0.45) 92%, transparent 100%)';

const PARTNERS_DECORATIVE_DOT_COLOR = 'rgba(119, 82, 98, 0.35)';

// Import partner logos
const partnerLogos = [
    { name: 'EACS', src: '/partners/EACS.jpg', alt: 'European Academy of Cosmetic Surgery' },
    {
        name: 'Aesthetik Institut Berlin',
        src: '/partners/Logo-3-Aesthetik-Institut-Berlin.png',
        alt: 'Aesthetik Institut Berlin',
    },
    { name: 'PTLO', src: '/partners/PTLO.png', alt: 'PTLO' },
    {
        name: 'IPRAS',
        src: '/partners/ipras.jpg',
        alt: 'International Confederation for Plastic Reconstructive and Aesthetic Surgery',
    },
    {
        name: 'SICPRE',
        src: '/partners/logo-orizzontale.svg',
        alt: 'SICPRE - Italian Society of Plastic Reconstructive and Aesthetic Surgery',
    },
    { name: 'Partner', src: '/partners/logo.png', alt: 'Partner Organization' },
    {
        name: 'PTChPRiE',
        src: '/partners/logo.svg',
        alt: 'Polish Society of Plastic, Reconstructive and Aesthetic Surgery',
    },
    { name: 'Orthosport', src: '/partners/orthosport-logo-poziom.png', alt: 'Orthosport' },
];

interface PartnerLogoProps {
    partner: (typeof partnerLogos)[0];
    index: number;
}

const PartnerLogo = ({ partner, index }: PartnerLogoProps) => {
    const logoRef = useRef<HTMLDivElement>(null);
    const isInView = useInView(logoRef, { once: true, amount: 0.3 });
    const { shouldReduceAnimations } = usePerformanceMode();

    const delay = index * 0.08;

    return (
        <motion.div
            ref={logoRef}
            className="group/logo relative"
            initial={
                shouldReduceAnimations
                    ? false
                    : {
                          opacity: 0,
                          y: 25,
                          scale: 0.92,
                      }
            }
            animate={
                shouldReduceAnimations
                    ? undefined
                    : isInView
                      ? {
                            opacity: 1,
                            y: 0,
                            scale: 1,
                        }
                      : {}
            }
            transition={
                shouldReduceAnimations
                    ? undefined
                    : {
                          duration: 0.6,
                          delay,
                          ease: [0.22, 1, 0.36, 1],
                      }
            }
        >
            {/* Layer 1: Outer glow - matches testimonial cards */}
            <div
                className="absolute -inset-4 rounded-[2rem] blur-2xl group-hover/logo:blur-3xl transition-all duration-500 -z-10"
                style={{
                    background:
                        'linear-gradient(135deg, rgba(139, 92, 246, 0.08) 0%, rgba(206, 162, 119, 0.06) 50%, rgba(255, 255, 255, 0.04) 100%)',
                    opacity: '0.2',
                }}
            />

            {/* Layer 2: Gradient border - matches hero/glass panels */}
            <div className="absolute inset-0 rounded-[2rem] -z-10">
                <div className="w-full h-full rounded-[2rem] p-px">
                    <div className="w-full h-full rounded-[2rem] bg-gradient-to-br from-white/30 via-white/10 to-white/20 dark:from-white/15 dark:via-white/05 dark:to-white/10" />
                </div>
            </div>

            {/* Layer 3: Main glass panel - matches hero style */}
            <div className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-white/40 via-white/25 to-white/35 dark:from-white/08 dark:via-white/04 dark:to-white/06 backdrop-blur-[20px] border border-white/15 dark:border-white/05 shadow-lg group-hover/logo:shadow-xl transition-all duration-500 fine-pointer:hover:scale-[1.02] fine-pointer:hover:-translate-y-1">
                {/* Inner shimmer layers */}
                <div className="absolute inset-0 bg-gradient-to-br from-white/25 via-transparent to-transparent opacity-25 pointer-events-none" />
                <div className="absolute inset-0 rounded-[2rem] bg-gradient-to-tl from-white/08 via-transparent to-transparent opacity-15 pointer-events-none" />

                <div className="relative z-10 flex items-center justify-center p-8 min-h-[120px]">
                    {/* Logo with premium CSS hover effect */}
                    <div className="relative group-hover/logo:scale-105 transition-transform duration-300">
                        <SmartImage
                            src={partner.src}
                            alt={partner.alt}
                            className="max-h-14 w-auto object-contain filter grayscale opacity-70 group-hover/logo:grayscale-0 group-hover/logo:opacity-100 transition-all duration-500"
                            width={140}
                            height={56}
                            sizes="140px"
                            criticalVisual
                        />
                        {/* Subtle glow on hover */}
                        <div
                            className="absolute inset-0 -z-10 opacity-0 group-hover/logo:opacity-100 transition-opacity duration-300 blur-xl"
                            style={{
                                background:
                                    'radial-gradient(circle, rgba(139, 92, 246, 0.2) 0%, transparent 70%)',
                            }}
                        />
                    </div>
                </div>

                {/* Corner accent decoration */}
                <div className="absolute top-0 right-0 w-16 h-16 overflow-hidden">
                    <div className="absolute top-1 right-1 w-8 h-8 rotate-45 translate-x-4 -translate-y-4 bg-gradient-to-br from-primary/10 to-transparent" />
                </div>
            </div>

            {/* Partner name on hover */}
            <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 translate-y-full opacity-0 group-hover/logo:translate-y-0 group-hover/logo:opacity-100 transition-all duration-300">
                <span className="text-xs uppercase tracking-[0.15em] text-foreground/50 whitespace-nowrap">
                    {partner.name}
                </span>
            </div>
        </motion.div>
    );
};

const Partners = () => {
    const { t } = useTranslation();
    const sectionRef = useRef<HTMLElement>(null);
    const isInView = useInView(sectionRef, { once: true, amount: 0.2 });
    const { shouldReduceAnimations } = usePerformanceMode();

    return (
        <section ref={sectionRef} data-bp="partners" className="py-0 relative overflow-hidden">
            <div className="max-w-[1400px] mx-auto px-4 sm:px-6 md:px-8 relative z-10">
                {/* Premium Header — Hero-style Glass Panel */}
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
                    className="group relative max-w-[800px] mx-auto mb-16"
                >
                    {/* ═══ BORDER — Mask-based gradient stroke (1/3 of hero = ~5 px) ═══ */}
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

                    {/* ═══ MAIN PANEL — warm off-white beige glass surface ═══ */}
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
                        {/* Top decorative rule */}
                        <div
                            aria-hidden
                            className="absolute top-0 inset-x-0 h-px pointer-events-none"
                            style={{ background: PARTNERS_DECORATIVE_LINE_GRADIENT }}
                        />
                        {/* Bottom decorative rule */}
                        <div
                            aria-hidden
                            className="absolute bottom-0 inset-x-0 h-px pointer-events-none"
                            style={{ background: PARTNERS_DECORATIVE_LINE_GRADIENT }}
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

                        <div className="relative z-10 p-6 md:p-8 lg:p-10">
                            <div className="space-y-6">
                                {/* Tag with plum decorative lines */}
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
                                        {t('partners.label', 'Współpraca')}
                                    </span>
                                    <div
                                        className="h-px w-8"
                                        style={{ background: PARTNERS_DECORATIVE_LINE_GRADIENT }}
                                    />
                                </motion.div>

                                {/* Title */}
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
                                    {t('partners.title', 'Our Partners')}
                                </motion.h2>

                                {/* Plum decorative divider */}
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

                                {/* Description */}
                                <motion.p
                                    initial={{ opacity: 0, y: 10 }}
                                    animate={isInView ? { opacity: 1, y: 0 } : {}}
                                    transition={{ duration: 0.42, delay: 0.32 }}
                                    className="text-base sm:text-lg md:text-xl max-w-2xl mx-auto leading-relaxed font-light text-center"
                                    style={{ color: 'rgba(46, 25, 43, 0.70)' }}
                                >
                                    {t(
                                        'partners.description',
                                        'We collaborate with leading medical organizations and institutions worldwide to deliver exceptional care.'
                                    )}
                                </motion.p>

                                {/* Bottom ornament — diamond dot motif */}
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

                {/* Partners Grid - Premium Cards */}
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6">
                    {partnerLogos.map((partner, index) => (
                        <PartnerLogo key={partner.name} partner={partner} index={index} />
                    ))}
                </div>
            </div>
        </section>
    );
};

export default Partners;
