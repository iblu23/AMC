import { motion } from 'framer-motion';
import { ClipboardList, Bed, Coffee } from 'lucide-react';
import { useTranslation } from 'react-i18next';

const ForPatients = () => {
    const { t } = useTranslation();

    // Split title segments like in OurCenterContent
    const introTitleSegments = `${t('patients.title')} ${t('patients.titleHighlight')}`
        .split(' ')
        .map((segment) => segment.trim())
        .filter(Boolean);

    const info = [
        {
            icon: <ClipboardList className="text-blue-500" size={32} />,
            key: 'prep',
        },
        {
            icon: <Bed className="text-emerald-500" size={32} />,
            key: 'recovery',
        },
        {
            icon: <Coffee className="text-amber-500" size={32} />,
            key: 'stay',
        },
    ];

    return (
        <section id="dla-pacjentow" className="py-6 bg-background relative">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 md:px-12 xl:px-16">
                {/* Intro & Mission Section */}
                <section className="relative pt-12 pb-16 overflow-visible">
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
                            className="relative group w-full"
                            whileHover={{
                                scale: 1.01,
                                y: -2,
                                transition: { duration: 0.3, ease: 'easeOut' },
                            }}
                        >
                            {/* Layer 1: Glow effect */}
                            <div className="absolute -inset-1 bg-gradient-to-r from-primary/20 via-[#9b7fb2]/20 to-accent/20 rounded-[2.5rem] blur-lg opacity-75 group-hover:opacity-100 group-hover:blur-xl transition-all duration-300" />

                            {/* Layer 2: Gradient border */}
                            <div className="absolute -inset-[2px] bg-gradient-to-r from-primary via-[#9b7fb2] to-accent dark:from-[#e2d5ec] dark:via-[#b395ca] dark:to-accent rounded-[2.5rem] opacity-30 group-hover:opacity-60 group-hover:shadow-2xl transition-all duration-300" />

                            {/* Layer 3: Main panel */}
                            <div className="relative overflow-hidden rounded-[2.5rem] bg-gradient-medical shadow-xl border border-primary/10 group-hover:shadow-2xl transition-all duration-300">
                                <div className="relative z-10 flex flex-col items-center justify-center p-6 md:p-12">
                                    {/* Layer 4: Interior Glass Panel */}
                                    <div className="w-full rounded-[2rem] border border-white/40 dark:border-white/10 bg-white/40 dark:bg-slate-900/40 p-8 sm:p-12 backdrop-blur-xl shadow-xl group-hover:bg-white/50 dark:group-hover:bg-slate-900/50 transition-all duration-300 overflow-hidden">
                                        {/* Subtle gradient overlay */}
                                        <div className="absolute inset-0 bg-gradient-to-tl from-primary/5 via-transparent to-accent/5 pointer-events-none" />

                                        {/* Animated shimmer effect */}
                                        <div className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/10 dark:via-white/5 to-transparent group-hover:translate-x-full transition-transform duration-1000 ease-out pointer-events-none" />

                                        <div className="relative z-10 space-y-6">
                                            <motion.h1
                                                initial={{ opacity: 0, y: 30 }}
                                                animate={{ opacity: 1, y: 0 }}
                                                transition={{
                                                    duration: 0.8,
                                                    delay: 0.1,
                                                    ease: 'easeOut',
                                                }}
                                                className="text-4xl sm:text-6xl md:text-7xl font-black text-slate-900 dark:text-white tracking-tight sm:tracking-tighter leading-[1.15] sm:leading-[1.1] text-center px-2 group-hover:scale-[1.03] transition-transform duration-300"
                                            >
                                                <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary via-[#9b7fb2] to-accent dark:from-[#e2d5ec] dark:via-[#b395ca] dark:to-accent drop-shadow-sm group-hover:drop-shadow-md transition-all duration-300">
                                                    {introTitleSegments.map((segment, index) => (
                                                        <span key={segment + index}>
                                                            <span>{segment}</span>
                                                            {index <
                                                                introTitleSegments.length - 1 && (
                                                                <span> </span>
                                                            )}
                                                        </span>
                                                    ))}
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
                                                className="text-lg sm:text-xl md:text-2xl mb-2 max-w-3xl mx-auto leading-relaxed subpixel-antialiased text-center px-4"
                                            >
                                                <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary via-[#6b4691] to-[#5a3d7a] dark:from-[#c9a8d8] dark:via-[#8b6aa8] dark:to-[#5a3d7a] drop-shadow-sm font-medium">
                                                    {t('patients.subtitle')}
                                                </span>
                                            </motion.p>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </motion.div>
                    </div>
                </section>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                    {info.map((item, index) => (
                        <motion.div
                            key={index}
                            whileHover={{
                                scale: 1.05,
                                zIndex: 10,
                            }}
                            className="group relative bg-white dark:bg-[#201526] p-8 rounded-3xl text-center cursor-pointer border border-primary/10 ring-2 ring-primary/5 group-hover:ring-primary/30 transition-all duration-300"
                        >
                            <div className="w-16 h-16 bg-slate-100 dark:bg-white/5 text-primary rounded-2xl flex items-center justify-center mx-auto mb-6 ring-1 ring-primary/10 group-hover:ring-primary/40 transition-all duration-300">
                                {item.icon}
                            </div>
                            <h3 className="text-xl font-normal text-primary mb-4 subpixel-antialiased uppercase tracking-wide">
                                {t(`patients.items.${item.key}.title`)}
                            </h3>
                            <p className="text-slate-700 dark:text-slate-300 text-sm leading-relaxed">
                                {t(`patients.items.${item.key}.desc`)}
                            </p>
                            <div className="absolute inset-0 rounded-3xl bg-gradient-to-br from-primary/5 via-transparent to-primary/10 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none" />
                        </motion.div>
                    ))}
                </div>
            </div>
        </section>
    );
};

export default ForPatients;
