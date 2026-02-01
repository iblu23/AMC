import { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
    ShieldCheck,
    MonitorPlay,
    Thermometer,
    UserCheck,
    Microscope,
    Building2,
    Wifi,
    BedDouble,
    Stethoscope,
    Droplets,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';

const OurCenterContent = () => {
    const { t } = useTranslation();

    const introTitleSegments = t('ourCenter.intro.title')
        .split('.')
        .map((segment) => segment.trim())
        .filter(Boolean);

    // Gallery images from public folder - referenced directly by URL
    const galleryImages: string[] = useMemo(() => {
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

    // State for cycling images
    const [currentSet, setCurrentSet] = useState([0, 1, 2, 3]);

    useEffect(() => {
        if (galleryImages.length <= 4) return;

        const interval = setInterval(() => {
            setCurrentSet((prev) => {
                // Use Set for O(1) lookup instead of array.includes
                const currentSet = new Set(prev);
                const availableIndices = Array.from(
                    { length: galleryImages.length },
                    (_, i) => i
                ).filter((i) => !currentSet.has(i));

                if (availableIndices.length < 4) return prev;

                // Fisher-Yates shuffle for better randomness and performance
                for (let i = availableIndices.length - 1; i > 0; i--) {
                    const j = Math.floor(Math.random() * (i + 1));
                    [availableIndices[i], availableIndices[j]] = [
                        availableIndices[j],
                        availableIndices[i],
                    ];
                }

                return availableIndices.slice(0, 4);
            });
        }, 5000); // Change every 5 seconds

        return () => clearInterval(interval);
    }, [galleryImages.length]);

    // Top 5 Safety Pillars from the website - Updated to match Innovation icon style
    const safetyPillars = useMemo(
        () => [
            { icon: <Droplets className="text-emerald-500" size={32} />, key: 'sanitary' },
            { icon: <UserCheck className="text-purple-500" size={32} />, key: 'verification' },
            { icon: <BedDouble className="text-rose-500" size={32} />, key: 'isolation' },
            { icon: <Stethoscope className="text-purple-500" size={32} />, key: 'staff' },
            { icon: <Microscope className="text-amber-500" size={32} />, key: 'diagnostics' },
        ],
        []
    );

    // Facility Stats
    const facilityStats = useMemo(
        () => [
            { value: '1400', unit: 'm²', key: 'area' },
            { value: '2', unit: '', key: 'theaters' },
            { value: '16', unit: '', key: 'beds' },
            { value: 'ISO', unit: '', key: 'standards' },
        ],
        []
    );

    // Technology Features
    const techFeatures = useMemo(
        () => [
            {
                key: 'integra',
                icon: <MonitorPlay className="text-purple-500" size={32} />,
            },
            {
                key: 'biocare',
                icon: <ShieldCheck className="text-emerald-500" size={32} />,
            },
            {
                key: 'hvac',
                icon: <Thermometer className="text-rose-500" size={32} />,
            },
            {
                key: 'transmission',
                icon: <Wifi className="text-purple-500" size={32} />,
            },
            {
                key: 'apartment',
                icon: <Building2 className="text-amber-500" size={32} />,
            },
        ],
        []
    );

    return (
        <div className="space-y-8">
            {/* 1. Intro & Mission */}
            <section className="relative pb-12 overflow-visible">
                <div className="max-w-[1600px] mx-auto px-4 sm:px-12 lg:px-20 xl:px-32 text-center">
                    <motion.div
                        className="relative group inline-block w-full max-w-[1200px]"
                        initial={{ opacity: 0, y: 30 }}
                        animate={{ opacity: 1, y: 0 }}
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

                                        <motion.h1 className="font-script text-2xl sm:text-3xl md:text-4xl font-semibold tracking-tight text-center group-hover:scale-[1.02] transition-transform duration-300 leading-tight">
                                            <span className="text-gradient drop-shadow-sm group-hover:drop-shadow-md transition-all duration-300">
                                                {introTitleSegments.map((segment, index) => (
                                                    <span key={segment + index}>
                                                        <span>{segment}</span>
                                                        {index < introTitleSegments.length - 1 && (
                                                            <span>.</span>
                                                        )}
                                                        {index ===
                                                            introTitleSegments.length - 1 && (
                                                            <span>.</span>
                                                        )}
                                                        {index === 1 && <br className="block" />}
                                                    </span>
                                                ))}
                                            </span>
                                        </motion.h1>

                                        <motion.p className="text-sm sm:text-base md:text-lg max-w-2xl mx-auto leading-relaxed subpixel-antialiased text-center">
                                            <span className="text-slate-800 dark:text-slate-200 drop-shadow-sm font-medium">
                                                {t('ourCenter.intro.mission')}
                                            </span>
                                        </motion.p>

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
                </div>
            </section>

            {/* 2 & 3. Combined Video & Safety Section */}
            <section className="py-12 overflow-hidden">
                <div className="max-w-[1600px] mx-auto px-4 sm:px-12 lg:px-20 xl:px-32">
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-stretch">
                        {/* Video Side */}
                        <div className="lg:col-span-7 flex flex-col">
                            <motion.div
                                initial={{ opacity: 0, x: -40 }}
                                whileInView={{ opacity: 1, x: 0 }}
                                viewport={{ once: true }}
                                transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
                                className="relative group mb-1.5"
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
                                                {/* Top decorative line */}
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

                                                <h3 className="font-script text-2xl sm:text-3xl md:text-4xl font-semibold tracking-tight text-center group-hover:scale-[1.02] transition-transform duration-300 leading-tight">
                                                    <span className="text-gradient drop-shadow-sm group-hover:drop-shadow-md transition-all duration-300">
                                                        RIGOROUS PROCEDURES THAT PROTECT YOUR HEALTH
                                                    </span>
                                                </h3>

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
                            <div className="relative flex-1">
                                <div className="absolute -inset-4 bg-primary/20 blur-[80px] rounded-[2.5rem]" />
                                <div className="relative w-full h-full rounded-[2rem] overflow-hidden border border-primary/10 aspect-video">
                                    <iframe
                                        className="absolute inset-0 h-full w-full"
                                        src="https://www.youtube.com/embed/XbMxDeFye3Y?rel=0"
                                        title={t('ourCenter.video.title')}
                                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                                        allowFullScreen
                                    />
                                </div>
                            </div>
                        </div>

                        {/* Pillars Side */}
                        <div className="lg:col-span-5 flex flex-col justify-between">
                            {safetyPillars.map((pillar, idx) => (
                                <motion.div
                                    key={idx}
                                    whileHover={{
                                        scale: 1.03,
                                        y: -2,
                                        zIndex: 10,
                                    }}
                                    className="group relative security-pillar-card p-5 rounded-2xl flex items-center gap-5 cursor-pointer ring-1 ring-primary/5 group-hover:ring-primary/30 transition-all duration-300"
                                >
                                    <div className="relative flex-shrink-0 w-12 h-12 bg-slate-100 dark:bg-white/5 rounded-xl flex items-center justify-center text-primary group-hover:text-white transition-all duration-500 ring-1 ring-primary/10 group-hover:ring-primary/40">
                                        <div className="absolute inset-0 bg-primary/40 blur-xl opacity-0 group-hover:opacity-100 transition-opacity duration-500 rounded-full" />
                                        <motion.div
                                            animate={{ y: [0, -4, 0] }}
                                            whileHover={{ rotate: 15, scale: 1.1 }}
                                            transition={{
                                                y: {
                                                    duration: 3,
                                                    repeat: Infinity,
                                                    ease: 'easeInOut',
                                                },
                                                rotate: {
                                                    type: 'spring',
                                                    stiffness: 300,
                                                    damping: 10,
                                                },
                                            }}
                                            className="relative z-10 flex items-center justify-center transition-all duration-500"
                                        >
                                            {pillar.icon}
                                        </motion.div>
                                    </div>
                                    <div>
                                        <h4 className="font-normal text-base text-slate-900 dark:text-white group-hover:text-primary transition-colors duration-300 subpixel-antialiased uppercase tracking-wide">
                                            {t(`ourCenter.safety.pillars.${pillar.key}.title`)}
                                        </h4>
                                        <p className="text-sm text-slate-700 dark:text-slate-300 leading-tight mt-1">
                                            {t(`ourCenter.safety.pillars.${pillar.key}.desc`)}
                                        </p>
                                    </div>
                                    <div className="absolute inset-0 rounded-2xl bg-gradient-to-br from-primary/5 via-transparent to-primary/10 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none" />
                                </motion.div>
                            ))}
                        </div>
                    </div>
                </div>
            </section>

            {/* 4. Facility Stats */}
            <section>
                <div className="max-w-[1600px] mx-auto px-4 sm:px-12 lg:px-20 xl:px-32">
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
                        {facilityStats.map((stat, idx) => (
                            <motion.div
                                key={idx}
                                whileHover={{
                                    scale: 1.05,
                                    zIndex: 10,
                                }}
                                className="group relative text-center p-8 rounded-3xl bg-white dark:bg-[#201526] border border-primary/10 ring-2 ring-primary/5 group-hover:ring-primary/30 transition-all duration-300 cursor-pointer"
                            >
                                <div className="text-4xl md:text-5xl font-black text-transparent bg-clip-text bg-gradient-to-r from-primary to-accent mb-2 subpixel-antialiased">
                                    {stat.value}
                                    <span className="text-2xl ml-1">{stat.unit}</span>
                                </div>
                                <div className="text-sm font-normal uppercase tracking-wider text-slate-700 dark:text-slate-300 group-hover:text-primary transition-colors duration-300">
                                    {t(`ourCenter.stats.${stat.key}.label`)}
                                </div>
                                <div className="absolute inset-0 rounded-3xl bg-gradient-to-br from-primary/5 via-transparent to-primary/10 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none" />
                            </motion.div>
                        ))}
                    </div>
                </div>
            </section>

            {/* 5. Technology Grid */}
            <section className="relative overflow-hidden">
                <div className="max-w-[1600px] mx-auto px-4 sm:px-12 lg:px-20 xl:px-32">
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-start">
                        <div>
                            <motion.div
                                initial={{ opacity: 0, x: -40 }}
                                whileInView={{ opacity: 1, x: 0 }}
                                viewport={{ once: true }}
                                transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
                                className="relative group mb-8"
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
                                                {/* Top decorative line */}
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

                                                <h2 className="font-sans text-xs font-normal text-primary uppercase tracking-[0.3em] text-center group-hover:scale-105 transition-transform duration-300">
                                                    {t('ourCenter.innovation.tag')}
                                                </h2>
                                                <h3 className="font-script text-2xl sm:text-3xl md:text-4xl font-semibold tracking-tight text-center group-hover:scale-[1.02] transition-transform duration-300 leading-tight">
                                                    <span className="text-gradient drop-shadow-sm group-hover:drop-shadow-md transition-all duration-300">
                                                        {t('ourCenter.innovation.title')
                                                            .split('\n')
                                                            .map((line, i) => (
                                                                <span key={i}>
                                                                    {line}
                                                                    {i === 0 && <br />}
                                                                </span>
                                                            ))}
                                                    </span>
                                                </h3>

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
                            <div className="space-y-4">
                                {techFeatures.map((tech, idx) => (
                                    <motion.div
                                        key={idx}
                                        whileHover={{
                                            scale: 1.05,
                                            zIndex: 10,
                                        }}
                                        className="group relative bg-white dark:bg-[#201526] border border-primary/10 p-5 rounded-2xl flex items-center gap-5 cursor-pointer ring-2 ring-primary/5 group-hover:ring-primary/30 transition-all duration-300"
                                    >
                                        <div className="relative flex-shrink-0 w-12 h-12 bg-slate-100 dark:bg-white/5 rounded-xl flex items-center justify-center text-primary group-hover:text-white transition-all duration-500 ring-1 ring-primary/10 group-hover:ring-primary/40">
                                            <div className="absolute inset-0 bg-primary/40 blur-xl opacity-0 group-hover:opacity-100 transition-opacity duration-500 rounded-full" />
                                            <motion.div
                                                animate={{ y: [0, -4, 0] }}
                                                whileHover={{ rotate: 15, scale: 1.1 }}
                                                transition={{
                                                    y: {
                                                        duration: 3,
                                                        repeat: Infinity,
                                                        ease: 'easeInOut',
                                                    },
                                                    rotate: {
                                                        type: 'spring',
                                                        stiffness: 300,
                                                        damping: 10,
                                                    },
                                                }}
                                                className="relative z-10 flex items-center justify-center transition-all duration-500"
                                            >
                                                {tech.icon}
                                            </motion.div>
                                        </div>
                                        <div>
                                            <h4 className="font-normal text-base text-slate-900 dark:text-white group-hover:text-primary transition-colors duration-300 subpixel-antialiased uppercase tracking-wide">
                                                {t(`ourCenter.innovation.items.${tech.key}.title`)}
                                            </h4>
                                            <p className="text-sm text-slate-700 dark:text-slate-300 leading-tight mt-1">
                                                {t(`ourCenter.innovation.items.${tech.key}.desc`)}
                                            </p>
                                        </div>
                                        <div className="absolute inset-0 rounded-2xl bg-gradient-to-br from-primary/5 via-transparent to-primary/10 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none" />
                                    </motion.div>
                                ))}
                            </div>
                        </div>
                        <div className="relative">
                            <motion.div
                                initial={{ opacity: 0, x: 40 }}
                                whileInView={{ opacity: 1, x: 0 }}
                                viewport={{ once: true }}
                                transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
                                className="relative group"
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
                                            <div className="absolute inset-0 bg-gradient-to-r from-primary/20 to-purple-500/20 blur-[100px] rounded-full" />

                                            {/* Gallery Grid for Innovation */}
                                            <div className="relative z-10 grid grid-cols-2 gap-4">
                                                <div className="col-span-2 overflow-hidden rounded-[2.5rem] h-80 relative group/img">
                                                    <AnimatePresence mode="wait">
                                                        <motion.img
                                                            key={currentSet[0]}
                                                            animate={{ opacity: 1, scale: 1 }}
                                                            exit={{ opacity: 0, scale: 0.95 }}
                                                            transition={{ duration: 1 }}
                                                            src={
                                                                galleryImages[currentSet[0]] ||
                                                                'https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?ixlib=rb-4.0.3&auto=format&fit=crop&w=1000&q=80'
                                                            }
                                                            alt="Sala Operacyjna AMC"
                                                            className="w-full h-full object-cover transition-transform duration-700 group-hover/img:scale-105"
                                                        />
                                                    </AnimatePresence>
                                                    <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent pointer-events-none" />
                                                </div>
                                                <div className="overflow-hidden rounded-[2rem] h-48 relative group/img">
                                                    <AnimatePresence mode="wait">
                                                        <motion.img
                                                            key={currentSet[1]}
                                                            animate={{ opacity: 1, x: 0 }}
                                                            exit={{ opacity: 0, x: -20 }}
                                                            transition={{ duration: 0.8 }}
                                                            src={
                                                                galleryImages[currentSet[1]] ||
                                                                'https://images.unsplash.com/photo-1551076805-e1869033e561?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80'
                                                            }
                                                            alt="Sprzęt Medyczny"
                                                            className="w-full h-full object-cover transition-transform duration-700 group-hover/img:scale-110"
                                                        />
                                                    </AnimatePresence>
                                                </div>
                                                <div className="overflow-hidden rounded-[2rem] h-48 relative group/img">
                                                    <AnimatePresence mode="wait">
                                                        <motion.img
                                                            key={currentSet[2]}
                                                            animate={{ opacity: 1, x: 0 }}
                                                            exit={{ opacity: 0, x: 20 }}
                                                            transition={{ duration: 0.8 }}
                                                            src={
                                                                galleryImages[currentSet[2]] ||
                                                                'https://images.unsplash.com/photo-1579684385127-1ef15d508118?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80'
                                                            }
                                                            alt="Nowoczesny Sprzęt"
                                                            className="w-full h-full object-cover transition-transform duration-700 group-hover/img:scale-110"
                                                        />
                                                    </AnimatePresence>
                                                </div>
                                                <div className="col-span-2 overflow-hidden rounded-[2rem] h-64 relative group/img">
                                                    <AnimatePresence mode="wait">
                                                        <motion.img
                                                            key={currentSet[3]}
                                                            animate={{ opacity: 1, scale: 1 }}
                                                            exit={{ opacity: 0, scale: 0.95 }}
                                                            transition={{ duration: 1 }}
                                                            src={
                                                                galleryImages[currentSet[3]] ||
                                                                'https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80'
                                                            }
                                                            alt="Gabinet Zabiegowy"
                                                            className="w-full h-full object-cover transition-transform duration-700 group-hover/img:scale-105"
                                                        />
                                                    </AnimatePresence>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </motion.div>
                        </div>
                    </div>
                </div>
            </section>
        </div>
    );
};

export default OurCenterContent;
