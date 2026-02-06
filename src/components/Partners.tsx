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

// Theme colors matching project
const THEME = {
    primary: '#B29B89',
    primaryLight: '#c4ad9d',
    accent: '#d5c8bc',
    warm: '#B29B89',
    glow: 'rgba(178, 155, 137, 0.3)',
    glowWarm: 'rgba(178, 155, 137, 0.4)',
};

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
                boxShadow: `0 20px 40px -10px ${THEME.glow}`,
            }}
            style={{
                minHeight: '100px',
            }}
        >
            <motion.img
                src={partner.src}
                alt={partner.alt}
                className="max-h-16 w-auto object-contain filter grayscale hover:grayscale-0 transition-all duration-500 group-hover:grayscale-0"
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
        <section ref={sectionRef} className="py-16 md:py-24 relative overflow-hidden">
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
                        background: `radial-gradient(circle, ${THEME.glow}, transparent 70%)`,
                        filter: 'blur(80px)',
                    }}
                />
                <div
                    className="absolute top-1/2 right-1/4 w-96 h-96 rounded-full -translate-y-1/2"
                    style={{
                        background:
                            'radial-gradient(circle, rgba(178, 155, 137, 0.2), transparent 70%)',
                        filter: 'blur(80px)',
                    }}
                />
            </motion.div>

            <div className="max-w-[1600px] mx-auto px-4 sm:px-6 md:px-8 lg:px-12 xl:px-16 2xl:px-20 relative z-10">
                {/* Section Header in Glass Panel */}
                <motion.div
                    className="text-center mb-12 md:mb-16 max-w-[1200px] mx-auto"
                    initial={{ opacity: 0, y: prefersReducedMotion ? 0 : 30 }}
                    animate={isInView ? { opacity: 1, y: 0 } : {}}
                    transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
                >
                    <motion.div
                        className="relative group w-full"
                        whileHover={{
                            scale: 1.01,
                            y: -2,
                            transition: { duration: 0.3, ease: 'easeOut' },
                        }}
                    >
                        {/* Layer 1: Glow effect */}
                        <div className="absolute -inset-1 bg-gradient-to-r from-[#B29B89]/20 via-[#c4ad9d]/20 to-[#a08a78]/20 rounded-[1.25rem] blur-lg opacity-75 group-hover:opacity-100 group-hover:blur-xl transition-all duration-300" />

                        {/* Layer 2: Gradient border */}
                        <div className="absolute -inset-[1px] bg-gradient-to-r from-primary via-[#B29B89] to-accent dark:from-[#c4ad9d] dark:via-[#B29B89] dark:to-[#a08a78] rounded-[1.25rem] opacity-30 group-hover:opacity-60 group-hover:shadow-2xl transition-all duration-300" />

                        {/* Layer 3: Main panel */}
                        <div className="relative overflow-hidden rounded-[1.25rem] bg-gradient-medical shadow-xl border border-primary/10 group-hover:shadow-2xl transition-all duration-300">
                            <div className="relative z-10 flex flex-col items-center justify-center p-3 md:p-4">
                                {/* Layer 4: Interior Glass Panel */}
                                <div className="w-full rounded-[1rem] border border-white/40 dark:border-white/10 bg-white/40 dark:bg-slate-900/40 p-4 sm:p-5 backdrop-blur-xl shadow-xl group-hover:bg-white/50 dark:group-hover:bg-slate-900/50 transition-all duration-300 overflow-hidden">
                                    <div className="relative z-10 space-y-3">
                                        {/* Decorative line */}
                                        <motion.div
                                            className="h-[2px] w-20 mx-auto"
                                            style={{
                                                background: `linear-gradient(90deg, transparent, ${THEME.primary}, ${THEME.accent}, ${THEME.primary}, transparent)`,
                                            }}
                                            initial={{ width: 0, opacity: 0 }}
                                            animate={isInView ? { width: 80, opacity: 1 } : {}}
                                            transition={{ duration: 0.8, delay: 0.2 }}
                                        />

                                        <motion.h2
                                            className="text-2xl sm:text-3xl md:text-4xl font-black text-slate-600 dark:text-slate-400 tracking-tight leading-[1.15] text-center group-hover:scale-[1.02] transition-transform duration-300"
                                            initial={{ opacity: 0, y: 20 }}
                                            animate={isInView ? { opacity: 1, y: 0 } : {}}
                                            transition={{ duration: 0.6, delay: 0.1 }}
                                        >
                                            <span className="text-slate-600 dark:text-slate-400 drop-shadow-sm group-hover:drop-shadow-md transition-all duration-300">
                                                Our Partners
                                            </span>
                                        </motion.h2>

                                        <motion.p
                                            className="text-sm sm:text-base md:text-lg max-w-2xl mx-auto leading-relaxed subpixel-antialiased text-center"
                                            initial={{ opacity: 0, y: 20 }}
                                            animate={isInView ? { opacity: 1, y: 0 } : {}}
                                            transition={{ duration: 0.6, delay: 0.2 }}
                                        >
                                            <span className="text-slate-600 dark:text-slate-400 drop-shadow-sm font-medium">
                                                We collaborate with leading medical organizations
                                                and institutions worldwide
                                            </span>
                                        </motion.p>

                                        {/* Bottom decorative line */}
                                        <motion.div
                                            className="h-[2px] w-20 mx-auto"
                                            style={{
                                                background: `linear-gradient(90deg, transparent, ${THEME.accent}, ${THEME.primary}, ${THEME.accent}, transparent)`,
                                            }}
                                            initial={{ width: 0, opacity: 0 }}
                                            animate={isInView ? { width: 80, opacity: 1 } : {}}
                                            transition={{ duration: 0.8, delay: 0.3 }}
                                        />
                                    </div>

                                    {/* Shimmer effect inside panel */}
                                    <motion.div
                                        className="absolute inset-0 pointer-events-none"
                                        style={{
                                            background:
                                                'linear-gradient(105deg, transparent 40%, rgba(255,255,255,0.15) 50%, transparent 60%)',
                                        }}
                                        initial={{ x: '-100%' }}
                                        animate={isInView ? { x: '200%' } : {}}
                                        transition={{
                                            duration: 1.5,
                                            delay: 0.5,
                                            ease: 'easeInOut',
                                        }}
                                    />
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
                            background: `linear-gradient(90deg, transparent, ${THEME.primary}40, ${THEME.accent}60, ${THEME.primary}40, transparent)`,
                        }}
                    />

                    {/* Shimmer effect */}
                    <motion.div
                        className="absolute top-0 h-[1px] w-32"
                        style={{
                            background: `linear-gradient(90deg, transparent, ${THEME.accent}, transparent)`,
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
