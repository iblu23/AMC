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
    OrthopedicsIcon,
    AestheticGynecologyIcon,
    LaryngologyIcon,
} from './icons';

// Fallback images
import aestheticMedicineImg from '../../icons/aesthetic medicine.png';
import cosmeticSurgeryImg from '../../icons/cosmetic surgery.png';
import generalSurgeryImg from '../../icons/general surgery.png';
import orthopedicsImg from '../../icons/orthopedics.png';
import aestheticGynecologyImg from '../../icons/aesthetic gynecology.png';

const Hero = memo(() => {
    const { t } = useTranslation();
    const [isMobile, setIsMobile] = useState(false);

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
            IconComponent: OrthopedicsIcon,
            image: orthopedicsImg,
            labelKey: 'home.specialties.orthopedics',
        },
        {
            IconComponent: AestheticGynecologyIcon,
            image: aestheticGynecologyImg,
            labelKey: 'home.specialties.aestheticGynecology',
        },
        {
            IconComponent: LaryngologyIcon,
            image: aestheticMedicineImg, // Fallback reusing existing image
            labelKey: 'home.specialties.laryngology',
        },
    ];

    // Detect mobile for layout adjustments
    useEffect(() => {
        const checkMobile = () => setIsMobile(window.innerWidth < 768);
        checkMobile();
        window.addEventListener('resize', checkMobile);
        return () => window.removeEventListener('resize', checkMobile);
    }, []);

    return (
        <section
            id="start"
            className="relative min-h-screen flex items-center justify-center overflow-hidden bg-transparent pt-32"
        >
            {/* Background Decorations */}
            <div className="absolute top-0 left-0 w-full h-full pointer-events-none z-0">
                <div className="absolute top-[-5%] left-[-5%] w-[80%] h-[45%] md:top-[-10%] md:left-[-10%] md:w-[40%] md:h-[40%] bg-primary/60 md:bg-primary/30 blur-[60px] md:blur-[120px] rounded-full md:animate-pulse" />
                <div
                    className="absolute bottom-[-5%] right-[-5%] w-[80%] h-[45%] md:bottom-[-10%] md:right-[-10%] md:w-[40%] md:h-[40%] bg-[#d7c1e4]/60 md:bg-[#d7c1e4]/40 blur-[60px] md:blur-[120px] rounded-full md:animate-pulse"
                    style={{ animationDelay: '2s' }}
                />
            </div>

            <div className="max-w-[1600px] mx-auto px-4 sm:px-12 lg:px-20 xl:px-32 py-6 relative z-10">
                <div className="text-center">
                    <motion.div
                        className="relative group"
                        initial={{ opacity: 0, y: 30 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
                        whileHover={
                            !isMobile
                                ? {
                                      scale: 1.01,
                                      y: -2,
                                      transition: { duration: 0.3, ease: 'easeOut' },
                                  }
                                : undefined
                        }
                        style={{ willChange: 'transform' }}
                    >
                        {/* Layer 1: Glow effect */}
                        <div className="absolute -inset-1 bg-gradient-to-r from-primary/20 via-[#9b7fb2]/20 to-accent/20 rounded-[1.25rem] blur-lg opacity-75 group-hover:opacity-100 group-hover:blur-xl transition-all duration-300" />

                        {/* Layer 2: Gradient border */}
                        <div className="absolute -inset-[1px] bg-gradient-to-r from-primary via-[#9b7fb2] to-accent dark:from-[#e2d5ec] dark:via-[#b395ca] dark:to-accent rounded-[1.25rem] opacity-30 group-hover:opacity-60 group-hover:shadow-2xl transition-all duration-300" />

                        {/* Layer 3: Main panel with gradient background */}
                        <div className="relative overflow-hidden rounded-[1.25rem] bg-gradient-medical shadow-xl border border-primary/10 group-hover:shadow-2xl transition-all duration-300">
                            <div className="relative z-10 flex flex-col items-center justify-center p-3 md:p-4">
                                {/* Layer 4: Interior Glass Panel */}
                                <div className="w-full rounded-[1rem] border border-white/40 dark:border-white/10 bg-white/40 dark:bg-slate-900/40 p-4 sm:p-5 backdrop-blur-xl shadow-xl max-w-6xl mx-auto overflow-hidden group-hover:bg-white/50 dark:group-hover:bg-slate-900/50 transition-all duration-300">
                                    <div className="relative z-10 space-y-4">
                                        {/* Top decorative line */}
                                        <motion.div
                                            className="h-[2px] w-20 mx-auto"
                                            style={{
                                                background:
                                                    'linear-gradient(90deg, transparent, #6e6185, #b395ca, #6e6185, transparent)',
                                            }}
                                            initial={{ width: 0, opacity: 0 }}
                                            animate={{ width: 80, opacity: 1 }}
                                            transition={{ duration: 0.8, delay: 0.2 }}
                                        />

                                        <motion.h1
                                            initial={{ opacity: 0, y: 30 }}
                                            animate={{ opacity: 1, y: 0 }}
                                            transition={{
                                                duration: 0.8,
                                                delay: 0.1,
                                                ease: 'easeOut',
                                            }}
                                            className="font-script relative text-4xl sm:text-5xl md:text-6xl px-2 group-hover:scale-[1.02] transition-transform duration-300"
                                            style={{
                                                willChange: 'transform',
                                                fontWeight: 600,
                                                lineHeight: 1.625,
                                            }}
                                        >
                                            <span className="text-slate-600 dark:text-slate-400">
                                                {t('hero.headline.line1Start')}{' '}
                                                <span className="text-gradient drop-shadow-sm group-hover:drop-shadow-md transition-all duration-300">
                                                    {t('hero.headline.highlight')}
                                                </span>
                                            </span>{' '}
                                            <br />
                                            <span className="text-slate-600 dark:text-slate-400">
                                                {t('hero.headline.line2')}
                                            </span>
                                        </motion.h1>

                                        <motion.p
                                            initial={{ opacity: 0, y: 20 }}
                                            animate={{ opacity: 1, y: 0 }}
                                            transition={{
                                                duration: 0.8,
                                                delay: 0.2,
                                                ease: 'easeOut',
                                            }}
                                            className="relative text-sm sm:text-base md:text-lg max-w-2xl mx-auto px-4 leading-relaxed subpixel-antialiased text-center"
                                        >
                                            <span className="text-slate-800 dark:text-slate-200 drop-shadow-sm font-medium">
                                                {t('hero.description')}
                                            </span>
                                        </motion.p>

                                        <motion.div
                                            initial={{ opacity: 0, y: 20 }}
                                            animate={{ opacity: 1, y: 0 }}
                                            transition={{
                                                duration: 0.8,
                                                delay: 0.4,
                                                ease: 'easeOut',
                                            }}
                                            className="relative flex flex-col sm:flex-row gap-3 sm:gap-6 justify-center items-stretch sm:items-center px-4 max-w-lg sm:max-w-none mx-auto"
                                        >
                                            <div className="cta-animated-border group w-full sm:w-auto transition-transform duration-300 hover:scale-105">
                                                <MagneticButton
                                                    to="/kontakt"
                                                    variant="secondary"
                                                    className="btn-premium inline-flex items-center gap-3 self-start rounded-full bg-primary/80 px-6 py-5 text-sm font-normal uppercase tracking-widest text-white/80 group-hover:text-white transition-colors duration-300 shadow-lg shadow-primary/20 w-full sm:w-auto min-w-[240px] text-center hover:bg-primary/90 hover:shadow-primary/30"
                                                >
                                                    {t('hero.primaryCta')}
                                                </MagneticButton>
                                            </div>
                                            <div className="cta-animated-border group w-full sm:w-auto transition-transform duration-300 hover:scale-105">
                                                <MagneticButton
                                                    to="/nasze-centrum"
                                                    variant="secondary"
                                                    className="btn-premium inline-flex items-center gap-3 self-start rounded-full bg-primary/80 px-6 py-5 text-sm font-normal uppercase tracking-widest text-white/80 group-hover:text-white transition-colors duration-300 shadow-lg shadow-primary/20 w-full sm:w-auto min-w-[240px] text-center hover:bg-primary/90 hover:shadow-primary/30"
                                                >
                                                    {t('hero.secondaryCta')}
                                                </MagneticButton>
                                            </div>
                                        </motion.div>

                                        {/* Bottom decorative line */}
                                        <motion.div
                                            className="h-[2px] w-20 mx-auto"
                                            style={{
                                                background:
                                                    'linear-gradient(90deg, transparent, #b395ca, #6e6185, #b395ca, transparent)',
                                            }}
                                            initial={{ width: 0, opacity: 0 }}
                                            animate={{ width: 80, opacity: 1 }}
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
                                        animate={{ x: '200%' }}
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

                    <motion.div
                        initial={{ opacity: 0, y: 50 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 1, delay: 0.8, ease: 'easeOut' }}
                        className="mt-10 sm:mt-14 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-6 max-w-7xl mx-auto px-2"
                        style={{ perspective: '1000px' }}
                    >
                        {specialties.map((item, index) => (
                            <motion.div
                                key={item.labelKey}
                                initial={{ opacity: 0, scale: 0, y: 20 }}
                                animate={{ opacity: 1, scale: 1, y: 0 }}
                                transition={{
                                    duration: 0.5,
                                    delay: 1.0 + index * 0.1,
                                    ease: [0.25, 0.46, 0.45, 0.94],
                                }}
                            >
                                <Link to="/zabiegi" className="block h-full">
                                    <div
                                        className="cta-animated-border w-full aspect-square"
                                        style={{ borderRadius: '50%' }}
                                    >
                                        <div
                                            className="group relative bg-white/90 dark:bg-[#201526]/90 backdrop-blur-md flex flex-col items-center justify-center gap-2 rounded-full px-2 py-4 cursor-pointer ring-2 ring-primary/10 active:ring-primary/40 transition-all duration-300 shadow-lg border border-primary/5 overflow-hidden w-full h-full"
                                            style={{ borderRadius: 'inherit' }}
                                        >
                                            {/* Glow effect for icons */}
                                            <div className="absolute -inset-1 bg-gradient-to-r from-primary/15 via-[#9b7fb2]/15 to-accent/15 rounded-full blur-md opacity-50 transition-all duration-300" />

                                            {/* Gradient border for icons */}
                                            <div className="absolute -inset-[1px] bg-gradient-to-r from-primary/30 via-[#9b7fb2]/30 to-accent/30 dark:from-[#e2d5ec]/30 dark:via-[#b395ca]/30 dark:to-accent/30 rounded-full opacity-20 transition-all duration-300" />

                                            {/* Subtle gradient overlay */}
                                            <div className="absolute inset-0 bg-gradient-to-tl from-primary/3 via-transparent to-accent/3 pointer-events-none" />

                                            <div className="relative w-12 h-12 sm:w-16 sm:h-16 rounded-full overflow-hidden ring-2 ring-primary/10 active:ring-primary/40 transition-all duration-300 bg-white flex items-center justify-center">
                                                {item.IconComponent !== undefined ? (
                                                    <div className="transform scale-75 sm:scale-90">
                                                        <item.IconComponent
                                                            isActive={false}
                                                            isHovered={false}
                                                        />
                                                    </div>
                                                ) : (
                                                    <img
                                                        src={item.image}
                                                        alt={t(item.labelKey)}
                                                        className="w-full h-full object-cover"
                                                    />
                                                )}
                                            </div>
                                            <p className="text-center text-[9px] sm:text-[10px] font-medium tracking-tight uppercase text-[#5a4565] dark:text-slate-300 transition-colors active:text-primary sm:group-hover:text-primary max-w-[120px] leading-tight px-1">
                                                {t(item.labelKey)}
                                            </p>
                                            <div className="absolute inset-0 rounded-full bg-gradient-to-br from-primary/5 via-transparent to-primary/10 opacity-0 group-hover:opacity-100 transition duration-300 pointer-events-none" />
                                        </div>
                                    </div>
                                </Link>
                            </motion.div>
                        ))}
                    </motion.div>
                </div>
            </div>
        </section>
    );
});

Hero.displayName = 'Hero';

export default Hero;
