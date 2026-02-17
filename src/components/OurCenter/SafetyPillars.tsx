import { useMemo } from 'react';
import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { UserCheck, BedDouble, Stethoscope, Droplets, Microscope } from 'lucide-react';

interface SafetyPillar {
    icon: JSX.Element;
    key: string;
}

const SafetyPillars = () => {
    const { t } = useTranslation();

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
            <motion.div
                initial={{ opacity: 0, x: 40 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
                className="relative group h-full"
                whileHover={{
                    scale: 1.005,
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
                    className="relative overflow-hidden bg-gradient-medical shadow-xl border border-primary/10 group-hover:shadow-2xl transition-all duration-300 h-full"
                    style={{ borderRadius: 'var(--glass-radius, 2rem)' }}
                >
                    <div className="relative z-10 flex flex-col items-center justify-center p-3">
                        {/* Layer 4: Outer Glass Panel (Hero Icon Panel Style) */}
                        <div
                            className="relative bg-white/30 dark:bg-white/5 backdrop-blur-md shadow-xl border border-white/20 p-2 w-full h-full"
                            style={{ borderRadius: 'var(--glass-radius, 2rem)' }}
                        >
                            {/* Layer 5: Inner Glass Panel */}
                            <div
                                className="w-full h-full bg-white/40 dark:bg-black/20 backdrop-blur-sm p-4 transition-all duration-300 overflow-hidden"
                                style={{ borderRadius: 'calc(var(--glass-radius, 2rem) * 0.75)' }}
                            >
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
                            </div>
                        </div>
                    </div>
                </div>
            </motion.div>
        </div>
    );
};

export default SafetyPillars;
