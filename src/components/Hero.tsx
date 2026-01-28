import { motion } from 'framer-motion';
import { memo, useState, useEffect } from 'react';
import { Wand2, HeartPulse, Syringe, Ear, Bone, Sparkles } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { MagneticButton } from './MagneticButton';

const Hero = memo(() => {
    const { t } = useTranslation();
    const [currentIndex, setCurrentIndex] = useState(0);
    const [isMobile, setIsMobile] = useState(false);
    const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

    const specialties = [
        { icon: Wand2, labelKey: 'home.specialties.aestheticMedicine', color: 'text-rose-500' },
        {
            icon: HeartPulse,
            labelKey: 'home.specialties.cosmeticSurgery',
            color: 'text-purple-500',
        },
        { icon: Syringe, labelKey: 'home.specialties.generalSurgery', color: 'text-blue-500' },
        { icon: Ear, labelKey: 'home.specialties.laryngology', color: 'text-emerald-500' },
        { icon: Bone, labelKey: 'home.specialties.orthopedics', color: 'text-amber-500' },
        {
            icon: Sparkles,
            labelKey: 'home.specialties.aestheticGynecology',
            color: 'text-pink-500',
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
            className="relative min-h-screen flex items-center justify-center overflow-hidden bg-background pt-32"
        >
            {/* Background Decorations */}
            <div className="absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none">
                <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-primary/10 blur-[120px] rounded-full animate-pulse" />
                <div
                    className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-[#d7c1e4]/20 blur-[120px] rounded-full animate-pulse"
                    style={{ animationDelay: '2s' }}
                />
            </div>

            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 relative z-10">
                <div className="text-center">
                    <motion.h1
                        initial={{ opacity: 0, y: 30 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.8, ease: 'easeOut' }}
                        className="text-5xl sm:text-6xl md:text-8xl font-black text-slate-900 dark:text-white mb-6 sm:mb-8 tracking-tight sm:tracking-tighter leading-[1.15] sm:leading-[1.1] px-2"
                    >
                        <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary via-[#9b7fb2] to-accent dark:from-[#e2d5ec] dark:via-[#b395ca] dark:to-accent">
                            {t('hero.headline.line1Start')} {t('hero.headline.highlight')}
                        </span>{' '}
                        <br />
                        <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary via-[#9b7fb2] to-accent dark:from-[#e2d5ec] dark:via-[#b395ca] dark:to-accent">
                            {t('hero.headline.line2')}
                        </span>
                    </motion.h1>

                    <motion.p
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.8, delay: 0.2, ease: 'easeOut' }}
                        className="text-lg sm:text-xl md:text-2xl text-slate-700 dark:text-slate-300 mb-8 sm:mb-12 max-w-2xl mx-auto leading-relaxed px-4"
                    >
                        {t('hero.description')}
                    </motion.p>

                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.8, delay: 0.4, ease: 'easeOut' }}
                        className="flex flex-col sm:flex-row gap-3 sm:gap-6 justify-center items-stretch sm:items-center px-4 max-w-lg sm:max-w-none mx-auto"
                    >
                        <MagneticButton
                            to="/kontakt"
                            variant="secondary"
                            className="btn-premium inline-flex items-center gap-3 self-start rounded-full bg-primary/80 px-6 py-5 text-sm font-normal uppercase tracking-widest text-white transition shadow-lg shadow-primary/20 w-full sm:w-auto min-w-[240px] text-center"
                        >
                            {t('hero.primaryCta')}
                        </MagneticButton>
                        <MagneticButton
                            to="/nasze-centrum"
                            variant="secondary"
                            className="btn-premium inline-flex items-center gap-3 self-start rounded-full bg-primary/80 px-6 py-5 text-sm font-normal uppercase tracking-widest text-white transition shadow-lg shadow-primary/20 w-full sm:w-auto min-w-[240px] text-center"
                        >
                            {t('hero.secondaryCta')}
                        </MagneticButton>
                    </motion.div>

                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.8, delay: 0.6, ease: 'easeOut' }}
                        className="mt-10 sm:mt-14 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-6 max-w-6xl mx-auto px-2"
                        style={{ perspective: '1000px' }}
                    >
                        {specialties.map((item, index) => {
                            const IconComponent = item.icon;
                            const isActive = index === currentIndex;
                            return (
                                <Link key={item.labelKey} to="/zabiegi">
                                    <motion.div
                                        whileHover={
                                            !isMobile
                                                ? {
                                                      scale: 1.1,
                                                      zIndex: 10,
                                                  }
                                                : {}
                                        }
                                        animate={
                                            !isMobile && !prefersReducedMotion
                                                ? {
                                                      scale: isActive ? 1.05 : 1,
                                                      rotateY: isActive ? [0, 5, -5, 0] : 0,
                                                  }
                                                : {
                                                      scale: isActive ? 1.02 : 1,
                                                  }
                                        }
                                        transition={{
                                            type: 'spring',
                                            stiffness: 600,
                                            damping: 20,
                                            rotateY: {
                                                duration: 0.6,
                                                ease: 'easeInOut',
                                            },
                                        }}
                                        className="group relative bg-white dark:bg-[#201526] flex flex-col items-center gap-2 sm:gap-3 rounded-2xl sm:rounded-3xl px-2 sm:px-3 py-4 sm:py-5 cursor-pointer ring-2 ring-primary/5 active:ring-primary/30 sm:group-hover:ring-primary/30 transition-all duration-300 min-h-[140px] sm:h-[169px]"
                                        style={
                                            !isMobile
                                                ? {
                                                      transformStyle: 'preserve-3d',
                                                  }
                                                : {}
                                        }
                                    >
                                        <div className="relative w-16 h-16 sm:w-24 sm:h-24 rounded-xl sm:rounded-2xl overflow-hidden ring-2 ring-primary/10 active:ring-primary/40 sm:group-hover:ring-primary/40 transition-all duration-300">
                                            <div className="absolute inset-0 flex items-center justify-center bg-slate-100 dark:bg-white/5">
                                                <motion.div
                                                    animate={
                                                        isActive &&
                                                        !isMobile &&
                                                        !prefersReducedMotion
                                                            ? { rotate: [0, 10, -10, 0] }
                                                            : {}
                                                    }
                                                    transition={{
                                                        duration: 0.6,
                                                        ease: 'easeInOut',
                                                    }}
                                                >
                                                    <IconComponent
                                                        className={`w-8 h-8 sm:w-12 sm:h-12 ${item.color}`}
                                                        aria-hidden
                                                    />
                                                </motion.div>
                                            </div>
                                        </div>
                                        <p className="text-center text-[10px] sm:text-xs font-medium tracking-tight uppercase text-[#5a4565] dark:text-slate-300 transition-colors active:text-primary sm:group-hover:text-primary max-w-[200px] leading-tight min-h-[2.5rem] flex items-center justify-center px-1 sm:px-2">
                                            {t(item.labelKey)}
                                        </p>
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
