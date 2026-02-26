'use client';

import { useRef } from 'react';
import { motion, useInView, useReducedMotion } from 'framer-motion';
import { useTranslation } from 'react-i18next';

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
    const prefersReducedMotion = useReducedMotion();

    const delay = index * 0.08;

    return (
        <motion.div
            ref={logoRef}
            className="group/logo relative"
            initial={{
                opacity: 0,
                y: prefersReducedMotion ? 0 : 25,
                scale: prefersReducedMotion ? 1 : 0.92,
            }}
            animate={
                isInView
                    ? {
                          opacity: 1,
                          y: 0,
                          scale: 1,
                      }
                    : {}
            }
            transition={{
                duration: 0.6,
                delay,
                ease: [0.22, 1, 0.36, 1],
            }}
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
            <motion.div
                className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-white/40 via-white/25 to-white/35 dark:from-white/08 dark:via-white/04 dark:to-white/06 backdrop-blur-[20px] border border-white/15 dark:border-white/05 shadow-lg group-hover/logo:shadow-xl transition-all duration-500"
                whileHover={{
                    scale: 1.02,
                    y: -4,
                }}
            >
                {/* Inner shimmer layers */}
                <div className="absolute inset-0 bg-gradient-to-br from-white/25 via-transparent to-transparent opacity-25 pointer-events-none" />
                <div className="absolute inset-0 rounded-[2rem] bg-gradient-to-tl from-white/08 via-transparent to-transparent opacity-15 pointer-events-none" />

                <div className="relative z-10 flex items-center justify-center p-8 min-h-[120px]">
                    {/* Logo with premium hover effect */}
                    <motion.div
                        className="relative"
                        whileHover={{ scale: 1.05 }}
                        transition={{ duration: 0.3 }}
                    >
                        <motion.img
                            src={partner.src}
                            alt={partner.alt}
                            className="max-h-14 w-auto object-contain filter grayscale opacity-70 group-hover/logo:grayscale-0 group-hover/logo:opacity-100 transition-all duration-500"
                            width={140}
                            height={56}
                            loading="lazy"
                            decoding="async"
                            initial={{ filter: 'grayscale(100%)', opacity: 0.6 }}
                            whileHover={{ filter: 'grayscale(0%)' }}
                        />
                        {/* Subtle glow on hover */}
                        <div
                            className="absolute inset-0 -z-10 opacity-0 group-hover/logo:opacity-100 transition-opacity duration-300 blur-xl"
                            style={{
                                background:
                                    'radial-gradient(circle, rgba(139, 92, 246, 0.2) 0%, transparent 70%)',
                            }}
                        />
                    </motion.div>
                </div>

                {/* Corner accent decoration */}
                <div className="absolute top-0 right-0 w-16 h-16 overflow-hidden">
                    <div className="absolute top-1 right-1 w-8 h-8 rotate-45 translate-x-4 -translate-y-4 bg-gradient-to-br from-primary/10 to-transparent" />
                </div>
            </motion.div>

            {/* Partner name on hover */}
            <motion.div className="absolute -bottom-2 left-1/2 -translate-x-1/2 translate-y-full opacity-0 group-hover/logo:translate-y-0 group-hover/logo:opacity-100 transition-all duration-300">
                <span className="text-xs uppercase tracking-[0.15em] text-foreground/50 whitespace-nowrap">
                    {partner.name}
                </span>
            </motion.div>
        </motion.div>
    );
};

const Partners = () => {
    const { t } = useTranslation();
    const sectionRef = useRef<HTMLElement>(null);
    const isInView = useInView(sectionRef, { once: true, amount: 0.2 });
    const prefersReducedMotion = useReducedMotion();

    return (
        <section
            ref={sectionRef}
            data-bp="partners"
            className="py-16 md:py-24 relative overflow-hidden"
        >
            {/* Background Layer - matches hero */}
            <div className="absolute inset-0 pointer-events-none">
                <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-purple-100/30 via-transparent to-transparent dark:from-purple-900/10" />
                <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_bottom_left,_var(--tw-gradient-stops))] from-amber-50/30 via-transparent to-transparent dark:from-amber-900/08" />
                {/* Subtle glow orbs */}
                <motion.div
                    className="absolute top-1/3 left-1/4 w-[500px] h-[500px] rounded-full pointer-events-none"
                    style={{
                        background:
                            'radial-gradient(circle, rgba(139, 92, 246, 0.08) 0%, transparent 70%)',
                        filter: 'blur(60px)',
                    }}
                    initial={{ opacity: 0 }}
                    animate={isInView ? { opacity: 1 } : {}}
                    transition={{ duration: 1.5 }}
                />
                <motion.div
                    className="absolute bottom-1/3 right-1/4 w-[400px] h-[400px] rounded-full pointer-events-none"
                    style={{
                        background:
                            'radial-gradient(circle, rgba(206, 162, 119, 0.06) 0%, transparent 70%)',
                        filter: 'blur(60px)',
                    }}
                    initial={{ opacity: 0 }}
                    animate={isInView ? { opacity: 1 } : {}}
                    transition={{ duration: 1.5, delay: 0.3 }}
                />
            </div>

            <div className="max-w-[1400px] mx-auto px-4 sm:px-6 md:px-8 relative z-10">
                {/* Premium Header - Hero-style Glass Panel */}
                <motion.div
                    initial={{ opacity: 0, y: 40 }}
                    animate={isInView ? { opacity: 1, y: 0 } : {}}
                    transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
                    className="group relative max-w-[800px] mx-auto mb-16"
                >
                    {/* Layer 1: Outer glow */}
                    <div
                        className="absolute -inset-8 rounded-[3rem] blur-3xl group-hover:blur-[4rem] transition-all duration-700"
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
                        <div className="absolute inset-0 rounded-[3rem] bg-gradient-to-tl from-white/10 via-transparent to-transparent opacity-2 pointer-events-none" />

                        <div className="relative z-10 flex flex-col items-center justify-center px-6 py-12 md:py-16">
                            {/* Top decorative lines */}
                            <motion.div
                                className="absolute top-0 inset-x-0 h-px bg-gradient-to-r from-transparent via-primary/20 to-transparent"
                                initial={{ scaleX: 0 }}
                                animate={isInView ? { scaleX: 1 } : {}}
                                transition={{ duration: 1.2, delay: 0.1 }}
                            />
                            <motion.div
                                className="absolute top-0.5 inset-x-0 h-px bg-gradient-to-r from-transparent via-warm/12 to-transparent"
                                initial={{ scaleX: 0 }}
                                animate={isInView ? { scaleX: 1 } : {}}
                                transition={{ duration: 1.5, delay: 0.2 }}
                            />

                            {/* Premium label */}
                            <motion.div
                                initial={{ opacity: 0, y: 10 }}
                                animate={isInView ? { opacity: 1, y: 0 } : {}}
                                transition={{ duration: 0.6, delay: 0.15 }}
                                className="flex items-center gap-3 mb-6"
                            >
                                <div className="h-px w-10 bg-gradient-to-r from-transparent to-primary/25" />
                                <span className="text-xs uppercase tracking-[0.25em] text-foreground/35 font-medium">
                                    {t('partners.label', 'Współpraca')}
                                </span>
                                <div className="h-px w-10 bg-gradient-to-l from-transparent to-primary/25" />
                            </motion.div>

                            {/* Decorative icon */}
                            <motion.div
                                initial={{ opacity: 0, scale: 0.8 }}
                                animate={isInView ? { opacity: 1, scale: 1 } : {}}
                                transition={{ duration: 0.6, delay: 0.2 }}
                                className="mb-6"
                            >
                                <div className="relative">
                                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary/10 via-primary/5 to-transparent flex items-center justify-center border border-primary/15">
                                        <svg
                                            className="w-4 h-4 text-primary/50"
                                            fill="none"
                                            viewBox="0 0 24 24"
                                            stroke="currentColor"
                                        >
                                            <path
                                                strokeLinecap="round"
                                                strokeLinejoin="round"
                                                strokeWidth={1.5}
                                                d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"
                                            />
                                        </svg>
                                    </div>
                                    <div
                                        className="absolute inset-0 rounded-full -z-10 blur-md"
                                        style={{
                                            background:
                                                'radial-gradient(circle, rgba(139, 92, 246, 0.12) 0%, transparent 70%)',
                                        }}
                                    />
                                </div>
                            </motion.div>

                            {/* Title */}
                            <motion.h2
                                initial={{ opacity: 0, y: 15 }}
                                animate={isInView ? { opacity: 1, y: 0 } : {}}
                                transition={{
                                    duration: 0.6,
                                    delay: 0.25,
                                    ease: [0.22, 1, 0.36, 1],
                                }}
                                className="font-script text-3xl sm:text-4xl md:text-5xl font-semibold tracking-tight text-center leading-tight mb-4"
                            >
                                <span className="bg-gradient-to-r from-foreground via-foreground/85 to-foreground bg-clip-text text-transparent">
                                    {t('partners.title', 'Our Partners')}
                                </span>
                            </motion.h2>

                            {/* Description */}
                            <motion.p
                                initial={{ opacity: 0, y: 15 }}
                                animate={isInView ? { opacity: 1, y: 0 } : {}}
                                transition={{
                                    duration: 0.6,
                                    delay: 0.35,
                                    ease: [0.22, 1, 0.36, 1],
                                }}
                                className="text-sm sm:text-base md:text-lg max-w-xl mx-auto leading-relaxed text-center text-foreground/55 font-light"
                            >
                                {t(
                                    'partners.description',
                                    'We collaborate with leading medical organizations and institutions worldwide to deliver exceptional care.'
                                )}
                            </motion.p>

                            {/* Bottom decorative lines */}
                            <motion.div
                                className="absolute bottom-0.5 inset-x-0 h-px bg-gradient-to-r from-transparent via-warm/12 to-transparent"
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

                {/* Partners Grid - Premium Cards */}
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6">
                    {partnerLogos.map((partner, index) => (
                        <PartnerLogo key={partner.name} partner={partner} index={index} />
                    ))}
                </div>

                {/* Bottom accent with shimmer */}
                <motion.div
                    className="mt-16 relative overflow-hidden"
                    initial={{ opacity: 0 }}
                    animate={isInView ? { opacity: 1 } : {}}
                    transition={{ duration: 0.8, delay: 0.8 }}
                >
                    <div
                        className="h-px w-full"
                        style={{
                            background:
                                'linear-gradient(90deg, transparent, rgba(139, 92, 246, 0.15), rgba(206, 162, 119, 0.2), rgba(139, 92, 246, 0.15), transparent)',
                        }}
                    />

                    {/* Shimmer effect */}
                    {!prefersReducedMotion && (
                        <motion.div
                            className="absolute top-0 h-px w-24"
                            style={{
                                background:
                                    'linear-gradient(90deg, transparent, hsl(var(--accent)), transparent)',
                            }}
                            animate={{
                                x: ['-100%', '200%'],
                                left: ['0%', '100%'],
                            }}
                            transition={{
                                duration: 3,
                                repeat: Infinity,
                                ease: 'linear',
                                delay: 1.5,
                            }}
                        />
                    )}
                </motion.div>
            </div>
        </section>
    );
};

export default Partners;
