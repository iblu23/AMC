import { useRef } from 'react';
import { motion, useInView, useReducedMotion } from 'framer-motion';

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
    const prefersReducedMotion = useReducedMotion();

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
                <motion.div
                    className="text-center mb-12 md:mb-16"
                    initial={{ opacity: 0, y: prefersReducedMotion ? 0 : 30 }}
                    animate={isInView ? { opacity: 1, y: 0 } : {}}
                    transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
                >
                    <motion.div
                        className="relative group w-full"
                        whileHover={{
                            scale: 1.005,
                            y: -4,
                            transition: { duration: 0.4, ease: 'easeOut' },
                        }}
                        style={{ willChange: 'transform' }}
                    >
                        {/* Layer 0: Beige glow (behind purple) */}
                        <div
                            className="absolute -inset-6 rounded-[2.5rem] blur-3xl group-hover:blur-[3.5rem] transition-all duration-700"
                            style={{
                                background:
                                    'linear-gradient(135deg, var(--beige-iris-hex, #ede8f5) 0%, var(--beige-cashmere-hex, #f0e8ef) 50%, var(--beige-richest-hex, #cea277) 100%)',
                                opacity: '0.18',
                            }}
                        />

                        {/* Layer 1: Glow effect */}
                        <div
                            className="absolute -inset-4 rounded-[2.5rem] blur-2xl group-hover:blur-3xl transition-all duration-500"
                            style={{
                                background:
                                    'linear-gradient(135deg, var(--glow-color-1-hex) 0%, var(--glow-color-2-hex) 100%)',
                                opacity: '0.2',
                            }}
                        />

                        {/* Layer 2: Gradient border */}
                        <div className="absolute -inset-[1px] bg-gradient-to-r from-primary to-accent dark:from-accent dark:to-primary rounded-[2rem] opacity-30 group-hover:opacity-60 group-hover:shadow-2xl transition-all duration-300" />

                        {/* Layer 3: Main panel */}
                        <div className="relative overflow-hidden rounded-[2rem] bg-gradient-medical shadow-xl border border-primary/10 group-hover:shadow-2xl transition-all duration-300">
                            <div className="relative z-10 flex flex-col items-center justify-center p-2">
                                {/* Layer 4: Outer Glass Panel (Hero Icon Panel Style) */}
                                <div className="relative rounded-[2rem] bg-white/30 dark:bg-white/5 backdrop-blur-md shadow-xl border border-white/20 p-2 w-full">
                                    {/* Layer 5: Inner Glass Panel */}
                                    <div className="w-full rounded-[1.5rem] bg-white/40 dark:bg-black/20 backdrop-blur-sm p-8 transition-all duration-300 overflow-hidden">
                                        {/* Inner Shimmer */}
                                        <div className="absolute inset-0 bg-gradient-to-br from-white/40 via-transparent to-transparent opacity-50 pointer-events-none" />

                                        <div className="relative z-10 flex flex-col items-center justify-center">
                                            {/* Decorative top accent line */}
                                            <motion.div
                                                className="absolute top-0 inset-x-0 h-px bg-gradient-to-r from-transparent via-primary/30 to-transparent"
                                                initial={{ scaleX: 0 }}
                                                animate={isInView ? { scaleX: 1 } : {}}
                                                transition={{ duration: 1.5, delay: 0.2 }}
                                            />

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
                                    </div>
                                </div>
                            </div>
                        </div>
                    </motion.div>
                </motion.div>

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
