'use client';

import { useMemo } from 'react';
import { motion } from 'framer-motion';
import { useTranslations } from 'next-intl';
import { MonitorPlay, ShieldCheck, Thermometer, Wifi, Building2 } from 'lucide-react';
import { GlassPanel } from '../shared/GlassPanel';

interface TechFeature {
    key: string;
    icon: React.ReactElement;
}

const TechnologyFeatures = () => {
    const t = useTranslations();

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
            <GlassPanel className="mb-8" showDecorations={false} hoverScale={1.01} hoverY={-2}>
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
            </GlassPanel>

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
