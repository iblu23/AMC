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

    // Gallery images from public folder - referenced directly by URL
    const featuredImages = useMemo(() => {
        return [
            '/Gallery/0fb9952b69426281e7a98.jpg',
            '/Gallery/1920b85cf806417bdec25.jpg',
            '/Gallery/1cefb993c068d640bfd95.jpg',
            '/Gallery/206ff2747f59873cfdf66.jpg',
            '/Gallery/2f88139868a6557fb4e19.jpg',
            '/Gallery/49e973b87f94376dd3326.jpg',
            '/Gallery/5fc29fb995c82c6a8bfe2.jpg',
            '/Gallery/68e8f744c2234fe33b914.jpg',
            '/Gallery/6d5dff9765f1543116c39.jpg',
            '/Gallery/81785a16a576aea1883f4.jpg',
            '/Gallery/ce577e5a96d1b4e36b5e2.jpg',
            '/Gallery/ea806a71c525dc8c04e65.jpg',
            '/Gallery/f443aa5400739abe91e85.jpg',
            '/Gallery/fdf8f31f452adfaaa27e3.jpg',
            '/Gallery/fe97df897999faefa0950.jpg',
        ];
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
        enter: {
            x: '100%',
            opacity: 0,
        },
        center: {
            x: 0,
            opacity: 1,
        },
        exit: {
            x: '-100%',
            opacity: 0,
        },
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

    const currentFeatureImage: string =
        featuredImages.length > 0
            ? String(featuredImages[currentImageIndex % featuredImages.length])
            : '';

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
            <section className="py-4 bg-transparent relative z-10">
                <div className="max-w-[1600px] mx-auto px-4 sm:px-12 lg:px-20 xl:px-32">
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
                                                    className="text-xs font-normal text-black uppercase tracking-[0.3em] group-hover:scale-105 transition-transform duration-300"
                                                >
                                                    {t('home.about.tag')}
                                                </motion.h2>
                                                <motion.h3
                                                    initial={{ opacity: 0, y: 20 }}
                                                    whileInView={{ opacity: 1, y: 0 }}
                                                    viewport={{ once: true }}
                                                    transition={{ duration: 0.8, delay: 0.2 }}
                                                    className="text-3xl md:text-4xl font-black tracking-tight text-black group-hover:scale-105 transition-transform duration-300"
                                                >
                                                    {t('home.about.title')}
                                                </motion.h3>
                                            </div>
                                            <motion.div
                                                initial={{ opacity: 0, y: 20 }}
                                                whileInView={{ opacity: 1, y: 0 }}
                                                viewport={{ once: true }}
                                                transition={{ duration: 0.8, delay: 0.3 }}
                                                className="space-y-4 text-sm md:text-base leading-relaxed text-black"
                                            >
                                                <p className="group-hover:text-black transition-colors duration-300">
                                                    {t('home.about.paragraph1')}
                                                </p>
                                                <p className="group-hover:text-black transition-colors duration-300">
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
            <section className="py-6 bg-transparent relative z-10">
                <div className="max-w-[1600px] mx-auto px-4 sm:px-12 lg:px-20 xl:px-32">
                    <div className="text-center mb-6 sm:mb-8 max-w-[1200px] mx-auto">
                        <motion.div
                            className="relative group w-full"
                            initial={{ opacity: 0, y: 30 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            viewport={{ once: true }}
                            transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
                            whileHover={{
                                scale: 1.01,
                                y: -2,
                                transition: { duration: 0.3, ease: 'easeOut' },
                            }}
                        >
                            {/* Layer 1: Glow effect */}
                            <div className="absolute -inset-1 bg-gradient-to-r from-primary/20 via-[#9b7fb2]/20 to-accent/20 rounded-[1.25rem] blur-lg opacity-75 group-hover:opacity-100 group-hover:blur-xl transition-all duration-300" />

                            {/* Layer 2: Gradient border */}
                            <div className="absolute -inset-[1px] bg-gradient-to-r from-primary via-[#9b7fb2] to-accent dark:from-[#e2d5ec] dark:via-[#b395ca] dark:to-accent rounded-[1.25rem] opacity-30 group-hover:opacity-60 group-hover:shadow-2xl transition-all duration-300" />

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
                                                    background:
                                                        'linear-gradient(90deg, transparent, #6e6185, #b395ca, #6e6185, transparent)',
                                                }}
                                                initial={{ width: 0, opacity: 0 }}
                                                whileInView={{ width: 80, opacity: 1 }}
                                                viewport={{ once: true }}
                                                transition={{ duration: 0.8, delay: 0.2 }}
                                            />

                                            <h2 className="text-xs sm:text-sm font-medium text-slate-600 uppercase tracking-[0.25em] sm:tracking-[0.3em]">
                                                {t('home.recommended.tag')}
                                            </h2>

                                            <h3 className="text-2xl sm:text-3xl md:text-4xl font-black text-slate-900 dark:text-white tracking-tight leading-[1.15] group-hover:scale-[1.02] transition-transform duration-300">
                                                {t('home.recommended.title.regular')}{' '}
                                                <span className="text-gradient drop-shadow-sm group-hover:drop-shadow-md transition-all duration-300">
                                                    {t('home.recommended.title.highlight')}
                                                </span>
                                            </h3>

                                            <p className="text-sm sm:text-base md:text-lg max-w-2xl mx-auto leading-relaxed subpixel-antialiased text-center">
                                                <span className="text-slate-800 dark:text-slate-200 drop-shadow-sm font-medium">
                                                    {t('home.recommended.subtitle')}
                                                </span>
                                            </p>

                                            {/* Bottom decorative line */}
                                            <motion.div
                                                className="h-[2px] w-20 mx-auto"
                                                style={{
                                                    background:
                                                        'linear-gradient(90deg, transparent, #b395ca, #6e6185, #b395ca, transparent)',
                                                }}
                                                initial={{ width: 0, opacity: 0 }}
                                                whileInView={{ width: 80, opacity: 1 }}
                                                viewport={{ once: true }}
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
                                            whileInView={{ x: '200%' }}
                                            viewport={{ once: true }}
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
                                            width="800"
                                            height="600"
                                            className="w-full h-full object-cover transform group-hover:scale-110 transition-transform duration-700"
                                        />
                                        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/20 to-transparent" />
                                    </div>
                                    <div className="p-4 sm:p-6">
                                        <h4 className="text-lg sm:text-xl font-medium sm:font-normal text-black mb-2 sm:mb-3 group-hover:text-primary transition-colors leading-tight">
                                            {t(
                                                `home.recommended.procedures.${procedure.translationKey}.title`
                                            )}
                                        </h4>
                                        <p className="text-black text-sm leading-relaxed mb-3 sm:mb-4 line-clamp-3">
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
