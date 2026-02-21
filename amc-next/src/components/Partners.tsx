'use client';

import { useRef } from 'react';
import { motion, useInView, useReducedMotion } from 'framer-motion';
import { GlassPanel } from './shared/GlassPanel';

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

const PartnerLogo = ({ partner, index }: { partner: (typeof partnerLogos)[0]; index: number }) => {
    const logoRef = useRef<HTMLDivElement>(null);
    const isInView = useInView(logoRef, { once: true, amount: 0.3 });
    const prefersReducedMotion = useReducedMotion();

    const delay = index * 0.1;

    return (
        <motion.div
            ref={logoRef}
            className="flex items-center justify-center p-6 rounded-2xl bg-white/60 dark:bg-slate-900/40 backdrop-blur-sm border border-white/40 dark:border-primary/20 shadow-lg hover:shadow-xl transition-all duration-500 group cursor-pointer"
            initial={{
                opacity: 0,
                y: prefersReducedMotion ? 0 : 30,
                scale: prefersReducedMotion ? 1 : 0.9,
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
            whileHover={{
                scale: 1.05,
                y: -5,
                boxShadow: '0 20px 40px -10px rgba(var(--primary-rgb), 0.3)',
            }}
            style={{
                minHeight: '100px',
            }}
        >
            <motion.img
                src={partner.src}
                alt={partner.alt}
                className="max-h-16 w-auto object-contain filter grayscale hover:grayscale-0 transition-all duration-500 group-hover:grayscale-0"
                width={160}
                height={64}
                loading="lazy"
                decoding="async"
                initial={{ filter: 'grayscale(100%)' }}
                whileHover={{ filter: 'grayscale(0%)' }}
            />
        </motion.div>
    );
};

const Partners = () => {
    const sectionRef = useRef<HTMLElement>(null);
    const isInView = useInView(sectionRef, { once: true, amount: 0.2 });

    return (
        <section
            ref={sectionRef}
            data-bp="partners"
            className="py-16 md:py-24 relative overflow-hidden"
        >
            {/* Background glow effects */}
            <motion.div
                className="absolute inset-0 pointer-events-none"
                initial={{ opacity: 0 }}
                animate={isInView ? { opacity: 1 } : {}}
                transition={{ duration: 1.5 }}
            >
                <div
                    className="absolute top-1/2 left-1/4 w-96 h-96 rounded-full -translate-y-1/2"
                    style={{
                        background:
                            'radial-gradient(circle, rgba(var(--primary-rgb), 0.3), transparent 70%)',
                        filter: 'blur(80px)',
                    }}
                />
                <div
                    className="absolute top-1/2 right-1/4 w-96 h-96 rounded-full -translate-y-1/2"
                    style={{
                        background:
                            'radial-gradient(circle, rgba(var(--primary-rgb), 0.2), transparent 70%)',
                        filter: 'blur(80px)',
                    }}
                />
            </motion.div>

            <div className="max-w-[1600px] mx-auto px-4 sm:px-6 md:px-8 lg:px-12 xl:px-16 2xl:px-20 relative z-10">
                {/* Section Header in Glass Panel */}
                <GlassPanel className="mb-12 md:mb-16" showDecorations={true} hoverScale={1.01} hoverY={-2}>
                    <div className="relative z-10 flex flex-col items-center justify-center w-full">
                        <div className="space-y-8 relative">
                                                {/* Top decorative line */}
                                                <motion.div
                                                    className="h-[2px] w-48 mx-auto mb-6"
                                                    style={{
                                                        background:
                                                            'linear-gradient(90deg, transparent 0%, var(--line-color-1-hex) 25%, var(--line-color-2-hex) 75%, transparent 100%)',
                                                        transformOrigin: 'center',
                                                    }}
                                                    initial={{ scaleX: 0, opacity: 0 }}
                                                    animate={
                                                        isInView ? { scaleX: 1, opacity: 1 } : {}
                                                    }
                                                    transition={{
                                                        duration: 0.9,
                                                        delay: 0.2,
                                                        ease: [0.22, 1, 0.36, 1],
                                                    }}
                                                />

                                                <motion.h2
                                                    className="text-2xl sm:text-3xl md:text-4xl font-black text-foreground tracking-tight leading-[1.15] text-center group-hover:scale-[1.02] transition-transform duration-300"
                                                    initial={{ opacity: 0, y: 20 }}
                                                    animate={isInView ? { opacity: 1, y: 0 } : {}}
                                                    transition={{ duration: 0.6, delay: 0.1 }}
                                                >
                                                    <span className="text-foreground drop-shadow-sm group-hover:drop-shadow-md transition-all duration-300">
                                                        Our Partners
                                                    </span>
                                                </motion.h2>

                                                <motion.p
                                                    className="text-base sm:text-lg md:text-xl max-w-2xl mx-auto leading-relaxed font-light text-foreground/70 text-center"
                                                    initial={{ opacity: 0, y: 20 }}
                                                    animate={isInView ? { opacity: 1, y: 0 } : {}}
                                                    transition={{ duration: 0.6, delay: 0.2 }}
                                                >
                                                    We collaborate with leading medical
                                                    organizations and institutions worldwide
                                                </motion.p>

                                                {/* Bottom decorative line */}
                                                <motion.div
                                                    className="h-[2px] w-48 mx-auto mt-6"
                                                    style={{
                                                        background:
                                                            'linear-gradient(90deg, transparent 0%, var(--line-color-1-hex) 25%, var(--line-color-2-hex) 75%, transparent 100%)',
                                                        transformOrigin: 'center',
                                                    }}
                                                    initial={{ scaleX: 0, opacity: 0 }}
                                                    animate={
                                                        isInView ? { scaleX: 1, opacity: 1 } : {}
                                                    }
                                                    transition={{
                                                        duration: 0.9,
                                                        delay: 0.3,
                                                        ease: [0.22, 1, 0.36, 1],
                                                    }}
                                                />
                        </div>
                    </div>
                </GlassPanel>

                {/* Partners Grid with spectacular animations */}
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6 md:gap-8">
                    {partnerLogos.map((partner, index) => (
                        <PartnerLogo key={partner.name} partner={partner} index={index} />
                    ))}
                </div>

                {/* Bottom accent with animated shimmer */}
                <motion.div
                    className="mt-12 md:mt-16 relative overflow-hidden"
                    initial={{ opacity: 0 }}
                    animate={isInView ? { opacity: 1 } : {}}
                    transition={{ duration: 0.8, delay: 0.8 }}
                >
                    <div
                        className="h-[1px] w-full"
                        style={{
                            background:
                                'linear-gradient(90deg, transparent, rgba(var(--primary-rgb), 0.25), rgba(var(--accent-rgb), 0.38), rgba(var(--primary-rgb), 0.25), transparent)',
                        }}
                    />

                    {/* Shimmer effect */}
                    <motion.div
                        className="absolute top-0 h-[1px] w-32"
                        style={{
                            background:
                                'linear-gradient(90deg, transparent, hsl(var(--accent)), transparent)',
                        }}
                        animate={{
                            x: ['-100%', '100%'],
                            left: ['0%', '100%'],
                        }}
                        transition={{
                            duration: 3,
                            repeat: Infinity,
                            ease: 'linear',
                            delay: 1.5,
                        }}
                    />
                </motion.div>
            </div>
        </section>
    );
};

export default Partners;
