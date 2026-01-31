import { motion } from 'framer-motion';
import { memo, useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { MagneticButton } from './MagneticButton';

// Import 2D specialty icons
import {
    PlasticSurgeryIcon,
    GeneralSurgeryIcon,
    AestheticMedicineIcon,
    LaryngologyIcon,
    OrthopedicsIcon,
    AestheticGynecologyIcon,
} from './icons';

// Fallback images
import aestheticMedicineImg from '../../icons/aesthetic medicine.png';
import cosmeticSurgeryImg from '../../icons/cosmetic surgery.png';
import generalSurgeryImg from '../../icons/general surgery.png';
import laryngologyImg from '../../icons/laryngology.png';
import orthopedicsImg from '../../icons/orthopedics.png';
import aestheticGynecologyImg from '../../icons/aesthetic gynecology.png';

const Hero = memo(() => {
    const { t } = useTranslation();
    const [currentIndex, setCurrentIndex] = useState(0);
    const [isMobile, setIsMobile] = useState(false);
    const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

    const specialties = [
        {
            IconComponent: AestheticMedicineIcon,
            image: aestheticMedicineImg,
            labelKey: 'home.specialties.aestheticMedicine',
        },
        {
            IconComponent: PlasticSurgeryIcon,
            image: cosmeticSurgeryImg,
            labelKey: 'home.specialties.cosmeticSurgery',
        },
        {
            IconComponent: GeneralSurgeryIcon,
            image: generalSurgeryImg,
            labelKey: 'home.specialties.generalSurgery',
        },
        {
            IconComponent: LaryngologyIcon,
            image: laryngologyImg,
            labelKey: 'home.specialties.laryngology',
        },
        {
            IconComponent: OrthopedicsIcon,
            image: orthopedicsImg,
            labelKey: 'home.specialties.orthopedics',
        },
        {
            IconComponent: AestheticGynecologyIcon,
            image: aestheticGynecologyImg,
            labelKey: 'home.specialties.aestheticGynecology',
        },
    ];

    // Detect mobile and reduced motion preference
    useEffect(() => {
        const checkMobile = () => setIsMobile(window.innerWidth < 768);
        const checkReducedMotion = () =>
            setPrefersReducedMotion(window.matchMedia('(prefers-reduced-motion: reduce)').matches);

        checkMobile();
        checkReducedMotion();

        window.addEventListener('resize', checkMobile);
        return () => window.removeEventListener('resize', checkMobile);
    }, []);

    // Auto-scroll carousel effect - disabled on mobile and reduced motion for performance
    useEffect(() => {
        if (isMobile || prefersReducedMotion) return;

        const interval = setInterval(() => {
            setCurrentIndex((prev) => (prev + 1) % specialties.length);
        }, 3000);

        return () => clearInterval(interval);
    }, [specialties.length, isMobile, prefersReducedMotion]);

    return (
        <section
            id="start"
            className="relative min-h-screen flex items-center justify-center overflow-hidden bg-transparent pt-32"
        >
            {/* Background Decorations */}
            <div className="absolute top-0 left-0 w-full h-full pointer-events-none">
                <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-primary/10 blur-[120px] rounded-full animate-pulse" />
                <div
                    className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-[#d7c1e4]/20 blur-[120px] rounded-full animate-pulse"
                    style={{ animationDelay: '2s' }}
                />
            </div>

            <div className="max-w-[1600px] mx-auto px-4 sm:px-12 lg:px-20 py-6 relative z-10">
                <div className="text-center">
                    <motion.div
                        className="relative group"
                        whileHover={
                            !isMobile
                                ? {
                                      scale: 1.02,
                                      y: -5,
                                      transition: { duration: 0.3, ease: 'easeOut' },
                                  }
                                : undefined
                        }
                        style={{ willChange: 'transform' }}
                    >
                        {/* Layer 1: Glow effect */}
                        <div className="absolute -inset-1 bg-gradient-to-r from-primary/20 via-[#9b7fb2]/20 to-accent/20 rounded-[2.5rem] blur-lg opacity-75 group-hover:opacity-100 group-hover:blur-xl transition-all duration-300" />

                        {/* Layer 2: Gradient border */}
                        <div className="absolute -inset-[2px] bg-gradient-to-r from-primary via-[#9b7fb2] to-accent dark:from-[#e2d5ec] dark:via-[#b395ca] dark:to-accent rounded-[2.5rem] opacity-30 group-hover:opacity-60 group-hover:shadow-2xl transition-all duration-300" />

                        {/* Layer 3: Main panel with gradient background */}
                        <div className="relative overflow-hidden rounded-[2.5rem] bg-gradient-medical shadow-xl border border-primary/10 group-hover:shadow-2xl transition-all duration-300">
                            <div className="relative z-10 flex flex-col items-center justify-center p-6 md:p-12">
                                {/* Layer 4: Interior Glass Panel */}
                                <div className="w-full rounded-[2rem] border border-white/40 dark:border-white/10 bg-white/40 dark:bg-slate-900/40 p-8 sm:p-12 backdrop-blur-xl shadow-xl max-w-6xl mx-auto overflow-hidden group-hover:bg-white/50 dark:group-hover:bg-slate-900/50 transition-all duration-300">
                                    {/* Subtle gradient overlay */}
                                    <div className="absolute inset-0 bg-gradient-to-tl from-primary/5 via-transparent to-accent/5 pointer-events-none" />

                                    {/* Animated shimmer effect */}
                                    <div className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/10 dark:via-white/5 to-transparent group-hover:translate-x-full transition-transform duration-1000 ease-out pointer-events-none" />

                                    <motion.h1
                                        initial={{ opacity: 0, y: 30 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        transition={{ duration: 0.8, delay: 0.1, ease: 'easeOut' }}
                                        className="relative text-5xl sm:text-6xl md:text-7xl mb-6 sm:mb-8 px-2 group-hover:scale-105 transition-transform duration-300"
                                        style={{
                                            willChange: 'transform',
                                            fontFamily: "'Open Sans', sans-serif",
                                            fontWeight: 400,
                                            lineHeight: 1.625,
                                        }}
                                    >
                                        <span className="text-slate-600 dark:text-slate-400">
                                            {t('hero.headline.line1Start')}{' '}
                                            {t('hero.headline.highlight')}
                                        </span>{' '}
                                        <br />
                                        <span className="text-slate-600 dark:text-slate-400">
                                            {t('hero.headline.line2')}
                                        </span>
                                    </motion.h1>

                                    <motion.p
                                        initial={{ opacity: 0, y: 20 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        transition={{ duration: 0.8, delay: 0.2, ease: 'easeOut' }}
                                        className="relative text-lg sm:text-xl md:text-2xl mb-8 sm:mb-12 max-w-2xl mx-auto px-4"
                                        style={{
                                            fontFamily: "'Open Sans', sans-serif",
                                            fontWeight: 400,
                                            lineHeight: 1.625,
                                        }}
                                    >
                                        <span className="text-slate-600 dark:text-slate-400">
                                            {t('hero.description')}
                                        </span>
                                    </motion.p>

                                    <motion.div
                                        initial={{ opacity: 0, y: 20 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        transition={{ duration: 0.8, delay: 0.4, ease: 'easeOut' }}
                                        className="relative flex flex-col sm:flex-row gap-3 sm:gap-6 justify-center items-stretch sm:items-center px-4 max-w-lg sm:max-w-none mx-auto"
                                    >
                                        <MagneticButton
                                            to="/kontakt"
                                            variant="secondary"
                                            className="btn-premium inline-flex items-center gap-3 self-start rounded-full bg-primary/80 px-6 py-5 text-sm font-normal uppercase tracking-widest text-white transition shadow-lg shadow-primary/20 w-full sm:w-auto min-w-[240px] text-center hover:bg-primary/90 hover:shadow-primary/30 hover:scale-105 transform"
                                        >
                                            {t('hero.primaryCta')}
                                        </MagneticButton>
                                        <MagneticButton
                                            to="/nasze-centrum"
                                            variant="secondary"
                                            className="btn-premium inline-flex items-center gap-3 self-start rounded-full bg-primary/80 px-6 py-5 text-sm font-normal uppercase tracking-widest text-white transition shadow-lg shadow-primary/20 w-full sm:w-auto min-w-[240px] text-center hover:bg-primary/90 hover:shadow-primary/30 hover:scale-105 transform"
                                        >
                                            {t('hero.secondaryCta')}
                                        </MagneticButton>
                                    </motion.div>
                                </div>
                            </div>
                        </div>
                    </motion.div>

                    <motion.div
                        initial={{ opacity: 0, y: 50 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 1, delay: 0.8, ease: 'easeOut' }}
                        className="mt-10 sm:mt-14 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-6 max-w-6xl mx-auto px-2"
                        style={{ perspective: '1000px' }}
                    >
                        {specialties.map((item, index) => {
                            const isActive = index === currentIndex;
                            return (
                                <Link key={item.labelKey} to="/zabiegi">
                                    <motion.div
                                        initial={{ opacity: 0, y: 30, scale: 0.9 }}
                                        animate={
                                            !isMobile && !prefersReducedMotion
                                                ? {
                                                      opacity: 1,
                                                      y: isActive ? -5 : 0,
                                                      scale: isActive ? 1.08 : 1,
                                                      rotateY: isActive ? [0, 8, -8, 0] : 0,
                                                  }
                                                : {
                                                      opacity: 1,
                                                      y: 0,
                                                      scale: 1,
                                                  }
                                        }
                                        transition={{
                                            type: 'spring',
                                            stiffness: 400,
                                            damping: 25,
                                            duration: 0.6,
                                            delay: 0.8 + index * 0.1,
                                            ease: 'easeOut',
                                            rotateY: {
                                                duration: 0.8,
                                                ease: 'easeInOut',
                                            },
                                        }}
                                        className="group relative bg-white/90 dark:bg-[#201526]/90 backdrop-blur-md flex flex-col items-center gap-2 sm:gap-3 rounded-2xl sm:rounded-3xl px-2 sm:px-3 py-4 sm:py-5 cursor-pointer ring-2 ring-primary/10 active:ring-primary/40 transition-all duration-300 min-h-[140px] sm:h-[169px] shadow-lg border border-primary/5 overflow-hidden"
                                    >
                                        {/* Glow effect for icons */}
                                        <div className="absolute -inset-1 bg-gradient-to-r from-primary/15 via-[#9b7fb2]/15 to-accent/15 rounded-2xl sm:rounded-3xl blur-md opacity-50 transition-all duration-300" />

                                        {/* Gradient border for icons */}
                                        <div className="absolute -inset-[1px] bg-gradient-to-r from-primary/30 via-[#9b7fb2]/30 to-accent/30 dark:from-[#e2d5ec]/30 dark:via-[#b395ca]/30 dark:to-accent/30 rounded-2xl sm:rounded-3xl opacity-20 transition-all duration-300" />

                                        {/* Subtle gradient overlay */}
                                        <div className="absolute inset-0 bg-gradient-to-tl from-primary/3 via-transparent to-accent/3 pointer-events-none" />

                                        <div className="relative w-16 h-16 sm:w-24 sm:h-24 rounded-xl sm:rounded-2xl overflow-hidden ring-2 ring-primary/10 active:ring-primary/40 transition-all duration-300 bg-white flex items-center justify-center">
                                            {item.IconComponent && !prefersReducedMotion ? (
                                                <item.IconComponent
                                                    isActive={isActive}
                                                    isHovered={false}
                                                />
                                            ) : (
                                                <img
                                                    src={item.image}
                                                    alt={t(item.labelKey)}
                                                    className="w-full h-full object-cover"
                                                />
                                            )}
                                        </div>
                                        <motion.p
                                            className="text-center text-[10px] sm:text-xs font-medium tracking-tight uppercase text-[#5a4565] dark:text-slate-300 transition-colors active:text-primary sm:group-hover:text-primary max-w-[200px] leading-tight min-h-[2.5rem] flex items-center justify-center px-1 sm:px-2"
                                            initial={{ opacity: 0, y: 20, filter: 'blur(4px)' }}
                                            animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                                            transition={{
                                                duration: 0.7,
                                                delay: 1.4 + index * 0.1,
                                                ease: 'easeOut',
                                                type: 'spring',
                                                stiffness: 350,
                                            }}
                                        >
                                            {t(item.labelKey)}
                                        </motion.p>
                                        <div className="absolute inset-0 rounded-3xl bg-gradient-to-br from-primary/5 via-transparent to-primary/10 opacity-0 group-hover:opacity-100 transition duration-300 pointer-events-none" />
                                    </motion.div>
                                </Link>
                            );
                        })}
                    </motion.div>
                </div>
            </div>
        </section>
    );
});

Hero.displayName = 'Hero';

export default Hero;
