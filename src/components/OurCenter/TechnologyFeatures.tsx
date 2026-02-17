import { useMemo } from 'react';
import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { MonitorPlay, ShieldCheck, Thermometer, Wifi, Building2 } from 'lucide-react';

interface TechFeature {
    key: string;
    icon: JSX.Element;
}

const TechnologyFeatures = () => {
    const { t } = useTranslation();

    // Technology Features
    const techFeatures = useMemo<TechFeature[]>(
        () => [
            {
                key: 'integra',
                icon: <MonitorPlay className="text-primary" size={32} />,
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
                icon: <Wifi className="text-primary" size={32} />,
            },
            {
                key: 'apartment',
                icon: <Building2 className="text-amber-500" size={32} />,
            },
        ],
        []
    );

    return (
        <div data-bp="technology">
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
                    className="absolute -inset-1 rounded-[1.25rem] blur-lg group-hover:blur-xl transition-all duration-300"
                    style={{
                        background:
                            'linear-gradient(135deg, var(--glow-color-1-hex) 0%, var(--glow-color-2-hex) 100%)',
                        opacity: 'var(--glow-opacity, 0.35)',
                    }}
                />

                {/* Layer 2: Gradient border */}
                <div
                    className="absolute -inset-[1px] bg-gradient-to-r from-primary to-accent dark:from-accent dark:to-primary opacity-30 group-hover:opacity-60 group-hover:shadow-2xl transition-all duration-300"
                    style={{ borderRadius: 'var(--glass-radius, 2rem)' }}
                />

                {/* Layer 3: Main panel */}
                <div
                    className="relative overflow-hidden bg-gradient-medical shadow-xl border border-primary/10 group-hover:shadow-2xl transition-all duration-300"
                    style={{ borderRadius: 'var(--glass-radius, 2rem)' }}
                >
                    <div className="relative z-10 flex flex-col items-center justify-center p-3 md:p-4">
                        {/* Layer 4: Outer Glass Panel (Hero Icon Panel Style) */}
                        <div
                            className="relative bg-white/30 dark:bg-white/5 backdrop-blur-md shadow-xl border border-white/20 p-2 w-full"
                            style={{ borderRadius: 'var(--glass-radius, 2rem)' }}
                        >
                            {/* Layer 5: Inner Glass Panel */}
                            <div
                                className="w-full bg-white/40 dark:bg-black/20 backdrop-blur-sm p-8 transition-all duration-300 overflow-hidden"
                                style={{ borderRadius: 'calc(var(--glass-radius, 2rem) * 0.75)' }}
                            >
                                <div className="relative z-10 space-y-3">
                                    {/* Top decorative line */}
                                    <motion.div
                                        className="h-[2px] w-20 mx-auto"
                                        style={{
                                            background:
                                                'linear-gradient(90deg, transparent 0%, var(--line-color-1-hex) 30%, var(--line-color-2-hex) 70%, transparent 100%)',
                                        }}
                                        initial={{ width: 0, opacity: 0 }}
                                        whileInView={{ width: 80, opacity: 1 }}
                                        viewport={{ once: true }}
                                        transition={{ duration: 0.8, delay: 0.2 }}
                                    />

                                    <p className="font-sans text-xs font-normal text-primary uppercase tracking-[0.08em] text-center group-hover:scale-105 transition-transform duration-300">
                                        {t('ourCenter.innovation.tag')}
                                    </p>
                                    <h3 className="font-script text-2xl sm:text-3xl md:text-4xl font-semibold tracking-tight text-center group-hover:scale-[1.02] transition-transform duration-300 leading-tight">
                                        <span className="text-slate-600 dark:text-slate-400 drop-shadow-sm group-hover:drop-shadow-md transition-all duration-300">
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
                                                'linear-gradient(90deg, transparent 0%, var(--line-color-2-hex) 30%, var(--line-color-1-hex) 70%, transparent 100%)',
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
                            <h4 className="font-normal text-base text-slate-600 dark:text-slate-400 group-hover:text-primary transition-colors duration-300 uppercase tracking-normal">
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
    );
};

export default TechnologyFeatures;
