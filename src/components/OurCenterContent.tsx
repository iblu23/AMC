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

    const importedImages = import.meta.glob('../../Gallery/*.jpg', {
        eager: true,
        import: 'default',
    }) as Record<string, string>;

    const galleryImages = Object.values(importedImages);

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
                {/* Background Decorations - Copied from Hero */}
                <div className="absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none">
                    <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-primary/10 blur-[120px] rounded-full animate-pulse" />
                    <div
                        className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-[#d7c1e4]/20 blur-[120px] rounded-full animate-pulse"
                        style={{ animationDelay: '2s' }}
                    />
                </div>

                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 md:px-12 xl:px-16 text-center relative z-10">
                    <motion.div
                        initial={{ opacity: 0, y: 30 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.8, ease: 'easeOut' }}
                        className="relative group inline-block w-full"
                        whileHover={{
                            scale: 1.01,
                            y: -3,
                            transition: { duration: 0.3, ease: 'easeOut' },
                        }}
                    >
                        {/* Glow effect */}
                        <div className="absolute -inset-2 bg-gradient-to-r from-primary/20 via-[#9b7fb2]/20 to-accent/20 rounded-[3rem] blur-xl opacity-75 group-hover:opacity-100 group-hover:blur-2xl transition-all duration-300" />

                        {/* Gradient border */}
                        <div className="absolute -inset-[2px] bg-gradient-to-r from-primary via-[#9b7fb2] to-accent dark:from-[#e2d5ec] dark:via-[#b395ca] dark:to-accent rounded-[3rem] opacity-30 group-hover:opacity-60 group-hover:shadow-2xl transition-all duration-300" />

                        {/* Main panel */}
                        <div className="relative overflow-hidden rounded-[3rem] bg-gradient-medical shadow-2xl border border-primary/10 group-hover:shadow-3xl transition-all duration-300">
                            <div className="relative z-10 flex flex-col items-center justify-center p-8 sm:p-12 md:p-16">
                                <div className="w-full rounded-[2.5rem] border border-white/40 dark:border-white/10 bg-white/40 dark:bg-slate-900/40 p-10 sm:p-14 backdrop-blur-2xl shadow-xl group-hover:bg-white/50 dark:group-hover:bg-slate-900/50 transition-all duration-300 overflow-hidden">
                                    {/* Subtle gradient overlay */}
                                    <div className="absolute inset-0 bg-gradient-to-tl from-primary/5 via-transparent to-accent/5 pointer-events-none" />

                                    {/* Animated shimmer effect */}
                                    <div className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/10 dark:via-white/5 to-transparent group-hover:translate-x-full transition-transform duration-1000 ease-out pointer-events-none" />

                                    <div className="relative z-10 space-y-8">
                                        <motion.h1
                                            initial={{ opacity: 0, y: 30 }}
                                            animate={{ opacity: 1, y: 0 }}
                                            transition={{
                                                duration: 0.8,
                                                delay: 0.1,
                                                ease: 'easeOut',
                                            }}
                                            className="text-4xl sm:text-6xl md:text-7xl font-black text-slate-900 dark:text-white tracking-tight sm:tracking-tighter leading-[1.15] sm:leading-[1.1] text-center overflow-visible py-2 group-hover:scale-[1.03] transition-transform duration-300"
                                        >
                                            <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary via-[#9b7fb2] to-accent dark:from-[#e2d5ec] dark:via-[#b395ca] dark:to-accent drop-shadow-sm">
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

                                        <motion.p
                                            initial={{ opacity: 0, y: 20 }}
                                            animate={{ opacity: 1, y: 0 }}
                                            transition={{
                                                duration: 0.8,
                                                delay: 0.3,
                                                ease: 'easeOut',
                                            }}
                                            className="text-lg sm:text-xl md:text-2xl mb-2 max-w-3xl mx-auto leading-relaxed subpixel-antialiased text-center px-4"
                                        >
                                            <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary via-[#6b4691] to-[#5a3d7a] dark:from-[#c9a8d8] dark:via-[#8b6aa8] dark:to-[#5a3d7a] drop-shadow-sm font-medium">
                                                {t('ourCenter.intro.mission')}
                                            </span>
                                        </motion.p>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </motion.div>
                </div>
            </section>

            {/* 2 & 3. Combined Video & Safety Section */}
            <section className="bg-slate-50 dark:bg-slate-900/50 pt-6 pb-3 rounded-[3rem] overflow-hidden">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 md:px-12 xl:px-16">
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-stretch">
                        {/* Video Side */}
                        <div className="lg:col-span-7 flex flex-col">
                            <motion.div
                                initial={{ opacity: 0, x: -40 }}
                                whileInView={{ opacity: 1, x: 0 }}
                                viewport={{ once: true }}
                                transition={{ duration: 0.8 }}
                                className="relative group mb-1.5"
                                whileHover={{
                                    scale: 1.02,
                                    y: -3,
                                    transition: { duration: 0.3, ease: 'easeOut' },
                                }}
                            >
                                {/* Glow effect */}
                                <div className="absolute -inset-1 bg-gradient-to-r from-primary/20 via-[#9b7fb2]/20 to-accent/20 rounded-[2.5rem] blur-lg opacity-75 group-hover:opacity-100 group-hover:blur-xl transition-all duration-300" />

                                {/* Gradient border */}
                                <div className="absolute -inset-[2px] bg-gradient-to-r from-primary via-[#9b7fb2] to-accent dark:from-[#e2d5ec] dark:via-[#b395ca] dark:to-accent rounded-[2.5rem] opacity-30 group-hover:opacity-60 group-hover:shadow-2xl transition-all duration-300" />

                                {/* Main panel */}
                                <div className="relative overflow-hidden rounded-[2.5rem] bg-gradient-medical shadow-xl border border-primary/10 group-hover:shadow-2xl transition-all duration-300">
                                    <div className="relative z-10 flex items-center justify-start p-6 md:p-8">
                                        <div className="w-full rounded-[2rem] border border-white/40 dark:border-white/10 bg-white/40 dark:bg-slate-900/40 p-6 backdrop-blur-xl shadow-xl group-hover:bg-white/50 dark:group-hover:bg-slate-900/50 transition-all duration-300 overflow-hidden">
                                            {/* Subtle gradient overlay */}
                                            <div className="absolute inset-0 bg-gradient-to-tl from-primary/5 via-transparent to-accent/5 pointer-events-none" />

                                            {/* Animated shimmer effect */}
                                            <div className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/10 dark:via-white/5 to-transparent group-hover:translate-x-full transition-transform duration-1000 ease-out pointer-events-none" />

                                            <div className="space-y-4 relative z-10">
                                                <h2 className="text-xs font-normal text-primary uppercase tracking-[0.3em] group-hover:scale-105 transition-transform duration-300">
                                                    {t('ourCenter.safety.subtitle')}
                                                </h2>
                                                <h3 className="text-2xl md:text-3xl font-black tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-primary via-[#9b7fb2] to-accent dark:from-[#e2d5ec] dark:via-[#b395ca] dark:to-accent group-hover:scale-105 transition-transform duration-300 leading-tight">
                                                    {t('ourCenter.safety.title')
                                                        .split('\n')
                                                        .map((line, i) => (
                                                            <span key={i}>
                                                                {line}
                                                                {i === 0 && <br />}
                                                            </span>
                                                        ))}
                                                </h3>
                                            </div>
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
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 md:px-12 xl:px-16">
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
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 md:px-12 xl:px-16">
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-start">
                        <div>
                            <motion.div
                                initial={{ opacity: 0, x: -40 }}
                                whileInView={{ opacity: 1, x: 0 }}
                                viewport={{ once: true }}
                                transition={{ duration: 0.8 }}
                                className="relative group mb-8"
                                whileHover={{
                                    scale: 1.02,
                                    y: -3,
                                    transition: { duration: 0.3, ease: 'easeOut' },
                                }}
                            >
                                {/* Glow effect */}
                                <div className="absolute -inset-1 bg-gradient-to-r from-primary/20 via-[#9b7fb2]/20 to-accent/20 rounded-[2.5rem] blur-lg opacity-75 group-hover:opacity-100 group-hover:blur-xl transition-all duration-300" />

                                {/* Gradient border */}
                                <div className="absolute -inset-[2px] bg-gradient-to-r from-primary via-[#9b7fb2] to-accent dark:from-[#e2d5ec] dark:via-[#b395ca] dark:to-accent rounded-[2.5rem] opacity-30 group-hover:opacity-60 group-hover:shadow-2xl transition-all duration-300" />

                                {/* Main panel */}
                                <div className="relative overflow-hidden rounded-[2.5rem] bg-gradient-medical shadow-xl border border-primary/10 group-hover:shadow-2xl transition-all duration-300">
                                    <div className="relative z-10 flex items-center justify-start p-6 md:p-8">
                                        <div className="w-full rounded-[2rem] border border-white/40 dark:border-white/10 bg-white/40 dark:bg-slate-900/40 p-6 backdrop-blur-xl shadow-xl group-hover:bg-white/50 dark:group-hover:bg-slate-900/50 transition-all duration-300 overflow-hidden">
                                            {/* Subtle gradient overlay */}
                                            <div className="absolute inset-0 bg-gradient-to-tl from-primary/5 via-transparent to-accent/5 pointer-events-none" />

                                            {/* Animated shimmer effect */}
                                            <div className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/10 dark:via-white/5 to-transparent group-hover:translate-x-full transition-transform duration-1000 ease-out pointer-events-none" />

                                            <div className="space-y-2 relative z-10">
                                                <h1 className="text-xs font-normal text-primary uppercase tracking-[0.3em] group-hover:scale-105 transition-transform duration-300 mb-2">
                                                    {t('ourCenter.innovation.tag')}
                                                </h1>
                                                <h3 className="text-3xl md:text-4xl font-black tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-primary via-[#9b7fb2] to-accent dark:from-[#e2d5ec] dark:via-[#b395ca] dark:to-accent group-hover:scale-105 transition-transform duration-300 leading-tight">
                                                    {t('ourCenter.innovation.title')
                                                        .split('\n')
                                                        .map((line, i) => (
                                                            <span key={i}>
                                                                {line}
                                                                {i === 0 && <br />}
                                                            </span>
                                                        ))}
                                                </h3>
                                            </div>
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
                            <div className="absolute inset-0 bg-gradient-to-r from-primary/20 to-purple-500/20 blur-[100px] rounded-full" />

                            {/* Gallery Grid for Innovation */}
                            <div className="relative z-10 grid grid-cols-2 gap-4">
                                <div className="col-span-2 overflow-hidden rounded-[2.5rem] h-80 relative group">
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
                                            className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                                        />
                                    </AnimatePresence>
                                    <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent pointer-events-none" />
                                </div>
                                <div className="overflow-hidden rounded-[2rem] h-48 relative group">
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
                                            className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
                                        />
                                    </AnimatePresence>
                                </div>
                                <div className="overflow-hidden rounded-[2rem] h-48 relative group">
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
                                            className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
                                        />
                                    </AnimatePresence>
                                </div>
                                <div className="col-span-2 overflow-hidden rounded-[2rem] h-64 relative group">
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
                                            className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                                        />
                                    </AnimatePresence>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </section>
        </div>
    );
};

export default OurCenterContent;
