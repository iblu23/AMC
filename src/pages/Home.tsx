import { useEffect, useMemo, useState, memo, useCallback } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import Hero from '../components/Hero';
import News from '../components/News';

const Home = memo(() => {
    const { t } = useTranslation();
    const [isMobile, setIsMobile] = useState(false);
    const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

    const featuredImages = useMemo(() => {
        const imports = import.meta.glob('../../Gallery/*.jpg', {
            eager: true,
            import: 'default',
        }) as Record<string, string>;

        return Object.keys(imports)
            .sort()
            .map((key) => imports[key]);
    }, []);

    const [currentImageIndex, setCurrentImageIndex] = useState(0);
    const [direction, setDirection] = useState(0);

    // Detect mobile and reduced motion
    useEffect(() => {
        const checkMobile = () => setIsMobile(window.innerWidth < 768);
        const checkReducedMotion = () =>
            setPrefersReducedMotion(window.matchMedia('(prefers-reduced-motion: reduce)').matches);

        checkMobile();
        checkReducedMotion();

        window.addEventListener('resize', checkMobile);
        return () => window.removeEventListener('resize', checkMobile);
    }, []);

    const paginate = useCallback(
        (newDirection: number) => {
            setDirection(newDirection);
            setCurrentImageIndex((prev) => {
                let next = prev + newDirection;
                if (next < 0) next = featuredImages.length - 1;
                if (next >= featuredImages.length) next = 0;
                return next;
            });
        },
        [featuredImages.length]
    );

    const slideVariants = {
        enter: (direction: number) => ({
            x: direction > 0 ? '100%' : '-100%',
            opacity: 0,
        }),
        center: {
            x: 0,
            opacity: 1,
        },
        exit: (direction: number) => ({
            x: direction < 0 ? '100%' : '-100%',
            opacity: 0,
        }),
    };

    useEffect(() => {
        if (featuredImages.length <= 1 || isMobile || prefersReducedMotion) {
            return;
        }

        const interval = window.setInterval(() => {
            paginate(1);
        }, 6000);

        return () => window.clearInterval(interval);
    }, [featuredImages.length, isMobile, prefersReducedMotion, paginate]);

    const currentFeatureImage =
        featuredImages.length > 0 ? featuredImages[currentImageIndex % featuredImages.length] : '';

    const featuredProcedures = [
        {
            translationKey: 'augmentation',
            image: 'https://images.unsplash.com/photo-1576091160550-2173dba999ef?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80',
            link: '/zabiegi',
        },
        {
            translationKey: 'rhinoplasty',
            image: 'https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80',
            link: '/zabiegi',
        },
        {
            translationKey: 'liposuction',
            image: 'https://images.unsplash.com/photo-1516549655169-df83a0774514?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80',
            link: '/zabiegi',
        },
        {
            translationKey: 'facelift',
            image: 'https://images.unsplash.com/photo-1527613426441-4da17471b66d?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80',
            link: '/zabiegi',
        },
    ];

    return (
        <div className="pt-0">
            {/* Hero Section */}
            <Hero />

            {/* Section 1: About AMC Plastic Surgery Clinic */}
            <section className="py-4 bg-background">
                <div className="max-w-[1600px] mx-auto px-4 sm:px-12 lg:px-20">
                    {/* Two-column grid layout */}
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                        <motion.div
                            initial={{ opacity: 0, x: -40 }}
                            whileInView={{ opacity: 1, x: 0 }}
                            viewport={{ once: true }}
                            transition={{ duration: 0.8 }}
                            className="relative overflow-hidden rounded-[2.5rem] shadow-2xl min-h-[400px] group"
                        >
                            <AnimatePresence initial={false} custom={direction} mode="popLayout">
                                {currentFeatureImage && (
                                    <motion.img
                                        key={currentImageIndex}
                                        src={currentFeatureImage}
                                        custom={direction}
                                        variants={slideVariants}
                                        initial="enter"
                                        animate="center"
                                        exit="exit"
                                        transition={{
                                            x: { type: 'spring', stiffness: 300, damping: 30 },
                                            opacity: { duration: 0.2 },
                                        }}
                                        alt={`AMC gallery slide ${currentImageIndex + 1}`}
                                        className="w-full h-full object-cover object-top absolute inset-0"
                                    />
                                )}
                            </AnimatePresence>

                            {/* Carousel Controls */}
                            <div className="absolute inset-x-0 bottom-8 flex justify-center gap-4 z-20 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                                <button
                                    onClick={() => paginate(-1)}
                                    className="p-3 rounded-full bg-white/20 backdrop-blur-md border border-white/30 text-white hover:bg-white/40 transition-colors"
                                    aria-label="Previous slide"
                                >
                                    <ChevronLeft size={24} />
                                </button>
                                <button
                                    onClick={() => paginate(1)}
                                    className="p-3 rounded-full bg-white/20 backdrop-blur-md border border-white/30 text-white hover:bg-white/40 transition-colors"
                                    aria-label="Next slide"
                                >
                                    <ChevronRight size={24} />
                                </button>
                            </div>

                            {/* Overlay gradient for better text readability */}
                            <div className="absolute inset-0 bg-gradient-to-t from-black/30 via-transparent to-transparent pointer-events-none" />
                        </motion.div>

                        <motion.div
                            initial={{ opacity: 0, x: 40 }}
                            whileInView={{ opacity: 1, x: 0 }}
                            viewport={{ once: true }}
                            transition={{ duration: 0.8 }}
                            className="relative group"
                            whileHover={{
                                scale: 1.02,
                                y: -5,
                                transition: { duration: 0.3, ease: 'easeOut' },
                            }}
                        >
                            {/* Glow effect */}
                            <div className="absolute -inset-1 bg-gradient-to-r from-primary/20 via-[#9b7fb2]/20 to-accent/20 rounded-[2.5rem] blur-lg opacity-75 group-hover:opacity-100 group-hover:blur-xl transition-all duration-300" />

                            {/* Gradient border */}
                            <div className="absolute -inset-[2px] bg-gradient-to-r from-primary via-[#9b7fb2] to-accent dark:from-[#e2d5ec] dark:via-[#b395ca] dark:to-accent rounded-[2.5rem] opacity-30 group-hover:opacity-60 group-hover:shadow-2xl transition-all duration-300" />

                            {/* Main panel */}
                            <div className="relative overflow-hidden rounded-[2.5rem] bg-gradient-medical shadow-xl border border-primary/10 group-hover:shadow-2xl transition-all duration-300">
                                <div className="relative z-10 flex min-h-[400px] items-center justify-center p-6 md:p-12">
                                    <div className="w-full rounded-[2rem] border border-white/40 dark:border-white/10 bg-white/40 dark:bg-slate-900/40 p-8 backdrop-blur-xl shadow-xl group-hover:bg-white/50 dark:group-hover:bg-slate-900/50 transition-all duration-300 overflow-hidden">
                                        {/* Subtle gradient overlay */}
                                        <div className="absolute inset-0 bg-gradient-to-tl from-primary/5 via-transparent to-accent/5 pointer-events-none" />

                                        {/* Animated shimmer effect */}
                                        <div className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/10 dark:via-white/5 to-transparent group-hover:translate-x-full transition-transform duration-1000 ease-out pointer-events-none" />

                                        <div className="space-y-6 relative z-10">
                                            <div className="space-y-2">
                                                <motion.h2
                                                    initial={{ opacity: 0, y: 20 }}
                                                    whileInView={{ opacity: 1, y: 0 }}
                                                    viewport={{ once: true }}
                                                    transition={{ duration: 0.8, delay: 0.1 }}
                                                    className="text-xs font-normal text-primary uppercase tracking-[0.3em] group-hover:scale-105 transition-transform duration-300"
                                                >
                                                    {t('home.about.tag')}
                                                </motion.h2>
                                                <motion.h3
                                                    initial={{ opacity: 0, y: 20 }}
                                                    whileInView={{ opacity: 1, y: 0 }}
                                                    viewport={{ once: true }}
                                                    transition={{ duration: 0.8, delay: 0.2 }}
                                                    className="text-3xl md:text-4xl font-black tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-primary via-[#9b7fb2] to-accent dark:from-[#e2d5ec] dark:via-[#b395ca] dark:to-accent group-hover:scale-105 transition-transform duration-300"
                                                >
                                                    {t('home.about.title')}
                                                </motion.h3>
                                            </div>
                                            <motion.div
                                                initial={{ opacity: 0, y: 20 }}
                                                whileInView={{ opacity: 1, y: 0 }}
                                                viewport={{ once: true }}
                                                transition={{ duration: 0.8, delay: 0.3 }}
                                                className="space-y-4 text-sm md:text-base leading-relaxed text-slate-600 dark:text-slate-300"
                                            >
                                                <p className="group-hover:text-slate-700 dark:group-hover:text-slate-200 transition-colors duration-300">
                                                    {t('home.about.paragraph1')}
                                                </p>
                                                <p className="group-hover:text-slate-700 dark:group-hover:text-slate-200 transition-colors duration-300">
                                                    {t('home.about.paragraph2')}
                                                </p>
                                            </motion.div>
                                            <motion.div
                                                initial={{ opacity: 0, y: 20 }}
                                                whileInView={{ opacity: 1, y: 0 }}
                                                viewport={{ once: true }}
                                                transition={{ duration: 0.8, delay: 0.4 }}
                                            >
                                                <Link
                                                    to="/nasze-centrum"
                                                    className="btn-premium inline-flex items-center gap-3 self-start rounded-full bg-primary/80 px-6 py-3 text-xs font-normal uppercase tracking-widest text-white transition shadow-lg shadow-primary/20 hover:bg-primary/90 hover:shadow-primary/30 hover:scale-105 transform group-hover:bg-primary/90 group-hover:shadow-primary/30"
                                                >
                                                    {t('buttons.readMore')} <ArrowRight size={16} />
                                                </Link>
                                            </motion.div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </motion.div>
                    </div>
                </div>
            </section>

            {/* Section 2: We Especially Recommend */}
            <section className="py-6 bg-background">
                <div className="max-w-[1600px] mx-auto px-4 sm:px-12 lg:px-20">
                    <div className="text-center mb-6 sm:mb-8">
                        <h2 className="text-xs sm:text-sm font-medium text-primary uppercase tracking-[0.25em] sm:tracking-[0.3em] mb-3 sm:mb-4">
                            {t('home.recommended.tag')}
                        </h2>
                        <h3 className="text-3xl sm:text-4xl md:text-5xl font-black text-transparent bg-clip-text bg-gradient-to-r from-primary via-[#9b7fb2] to-accent dark:from-[#e2d5ec] dark:via-[#b395ca] dark:to-accent mb-4 sm:mb-6 leading-tight px-2">
                            {t('home.recommended.title.regular')}{' '}
                            <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary via-[#9b7fb2] to-accent dark:from-[#e2d5ec] dark:via-[#b395ca] dark:to-accent">
                                {t('home.recommended.title.highlight')}
                            </span>
                        </h3>
                        <p className="text-base sm:text-lg text-slate-600 dark:text-slate-400 max-w-2xl sm:max-w-3xl mx-auto px-4">
                            {t('home.recommended.subtitle')}
                        </p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-8">
                        {featuredProcedures.map((procedure, index) => (
                            <motion.div
                                key={procedure.translationKey}
                                initial={{ opacity: 0, y: 20 }}
                                whileInView={{ opacity: 1, y: 0 }}
                                viewport={{ once: true }}
                                transition={{ delay: index * 0.1 }}
                            >
                                <Link
                                    to={procedure.link}
                                    className="group block bg-card rounded-2xl sm:rounded-[2rem] overflow-hidden shadow-lg border border-primary/10 active:border-primary/30 sm:hover:border-primary/30 transition-all duration-300 active:scale-[0.98] sm:hover:scale-[1.02]"
                                >
                                    <div className="relative h-48 sm:h-64 overflow-hidden">
                                        <img
                                            src={procedure.image}
                                            alt={t(
                                                `home.recommended.procedures.${procedure.translationKey}.title`
                                            )}
                                            loading={index < 2 ? 'eager' : 'lazy'}
                                            decoding="async"
                                            fetchPriority={index === 0 ? 'high' : 'auto'}
                                            width="800"
                                            height="600"
                                            className="w-full h-full object-cover transform group-hover:scale-110 transition-transform duration-700"
                                        />
                                        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/20 to-transparent" />
                                    </div>
                                    <div className="p-4 sm:p-6">
                                        <h4 className="text-lg sm:text-xl font-medium sm:font-normal text-slate-900 dark:text-white mb-2 sm:mb-3 group-hover:text-primary transition-colors leading-tight">
                                            {t(
                                                `home.recommended.procedures.${procedure.translationKey}.title`
                                            )}
                                        </h4>
                                        <p className="text-slate-600 dark:text-slate-400 text-sm leading-relaxed mb-3 sm:mb-4 line-clamp-3">
                                            {t(
                                                `home.recommended.procedures.${procedure.translationKey}.description`
                                            )}
                                        </p>
                                        <div className="flex items-center gap-2 text-primary font-medium text-sm group-hover:gap-4 transition-all">
                                            {t('buttons.seeMore')} <ArrowRight size={16} />
                                        </div>
                                    </div>
                                </Link>
                            </motion.div>
                        ))}
                    </div>
                </div>
            </section>
            <News />
        </div>
    );
});

Home.displayName = 'Home';

export default Home;
