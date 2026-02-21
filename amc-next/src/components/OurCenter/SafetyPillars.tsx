'use client';

import { useMemo } from 'react';
import { motion } from 'framer-motion';
import { useTranslations } from 'next-intl';
import { UserCheck, BedDouble, Stethoscope, Droplets, Microscope } from 'lucide-react';
import { GlassPanel } from '../shared/GlassPanel';

interface SafetyPillar {
    icon: React.ReactElement;
    key: string;
}

const SafetyPillars = () => {
    const t = useTranslations();

    // Top 5 Safety Pillars from the website
    const safetyPillars = useMemo<SafetyPillar[]>(
        () => [
            { icon: <Droplets className="text-emerald-500" size={32} />, key: 'sanitary' },
            { icon: <UserCheck className="text-primary" size={32} />, key: 'verification' },
            { icon: <BedDouble className="text-rose-500" size={32} />, key: 'isolation' },
            { icon: <Stethoscope className="text-primary" size={32} />, key: 'staff' },
            { icon: <Microscope className="text-amber-500" size={32} />, key: 'diagnostics' },
        ],
        []
    );

    return (
        <div className="lg:col-span-5 flex flex-col justify-between">
            <GlassPanel className="h-full" showDecorations={false} hoverScale={1.01} hoverY={-2}>
                <div className="flex flex-col justify-between h-full space-y-2">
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
                                                <h4 className="font-normal text-base text-slate-600 dark:text-slate-400 group-hover:text-primary transition-colors duration-300 uppercase tracking-normal">
                                                    {t(
                                                        `ourCenter.safety.pillars.${pillar.key}.title`
                                                    )}
                                                </h4>
                                                <p className="text-sm text-slate-600 dark:text-slate-400 leading-tight mt-1">
                                                    {t(
                                                        `ourCenter.safety.pillars.${pillar.key}.desc`
                                                    )}
                                                </p>
                                            </div>
                                            <div className="absolute inset-0 rounded-2xl bg-gradient-to-br from-primary/5 via-transparent to-primary/10 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none" />
                                        </motion.div>
                                    ))}
                </div>
            </GlassPanel>
        </div>
    );
};

export default SafetyPillars;
