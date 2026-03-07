import { useMemo, useRef } from 'react';
import { motion, useInView } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { Stethoscope, Microscope } from 'lucide-react';
import Image from 'next/image';

interface SafetyPillar {
    icon: React.JSX.Element;
    key: string;
}

const SafetyPillars = () => {
    const { t } = useTranslation();
    const sectionRef = useRef<HTMLDivElement>(null);
    const isInView = useInView(sectionRef, { once: true, amount: 0.2 });

    // Top 5 Safety Pillars from the website
    const safetyPillars = useMemo<SafetyPillar[]>(
        () => [
            {
                icon: (
                    <Image
                        src="/immunity_10835630.svg"
                        alt="Strict sanitary rigor"
                        width={32}
                        height={32}
                        className="w-8 h-8 object-contain"
                        unoptimized
                    />
                ),
                key: 'sanitary',
            },
            {
                icon: (
                    <Image
                        src="/diagnostic_17808354.svg"
                        alt="Patient verification"
                        width={32}
                        height={32}
                        className="w-8 h-8 object-contain"
                        unoptimized
                    />
                ),
                key: 'verification',
            },
            {
                icon: (
                    <Image
                        src="/work_14309135.svg"
                        alt="Isolation and comfort"
                        width={32}
                        height={32}
                        className="w-8 h-8 object-contain"
                        unoptimized
                    />
                ),
                key: 'isolation',
            },
            { icon: <Stethoscope className="text-primary" size={32} />, key: 'staff' },
            { icon: <Microscope className="text-amber-500" size={32} />, key: 'diagnostics' },
        ],
        []
    );

    return (
        <div
            ref={sectionRef}
            className="lg:col-span-5 flex flex-col justify-between relative group"
        >
            {/* Container glow */}
            <div
                className="absolute -inset-4 rounded-[2.5rem] blur-2xl group-hover:blur-3xl transition-all duration-700 -z-10"
                style={{
                    background:
                        'linear-gradient(135deg, rgba(139, 92, 246, 0.08) 0%, rgba(206, 162, 119, 0.06) 50%, rgba(255, 255, 255, 0.04) 100%)',
                    opacity: '0.2',
                }}
            />

            {/* Gradient border */}
            <div className="absolute inset-0 rounded-[2.5rem] -z-10">
                <div className="w-full h-full rounded-[2.5rem] p-px">
                    <div className="w-full h-full rounded-[2.5rem] bg-gradient-to-br from-white/30 via-white/10 to-white/20 dark:from-white/15 dark:via-white/05 dark:to-white/10" />
                </div>
            </div>

            {/* Main glass panel */}
            <div className="relative overflow-hidden rounded-[2.5rem] bg-gradient-to-br from-white/35 via-white/20 to-white/30 dark:from-white/06 dark:via-white/03 dark:to-white/05 backdrop-blur-[20px] shadow-xl border border-white/15 dark:border-white/04 group-hover:shadow-xl transition-all duration-500 p-6">
                {/* Inner shimmer */}
                <div className="absolute inset-0 bg-gradient-to-br from-white/20 via-transparent to-transparent opacity-15 pointer-events-none" />

                <div className="relative z-10 flex flex-col justify-between h-full space-y-3">
                    {safetyPillars.map((pillar, idx) => (
                        <motion.div
                            key={idx}
                            initial={{ opacity: 0, x: -20 }}
                            animate={isInView ? { opacity: 1, x: 0 } : {}}
                            transition={{
                                duration: 0.5,
                                delay: 0.2 + idx * 0.1,
                                ease: [0.22, 1, 0.36, 1],
                            }}
                            whileHover={{ scale: 1.02, y: -2 }}
                            className="group/pillar relative"
                        >
                            {/* Card glow */}
                            <div
                                className="absolute -inset-2 rounded-[1.25rem] blur-xl group-hover/pillar:blur-2xl transition-all duration-500 -z-10"
                                style={{
                                    background:
                                        'linear-gradient(135deg, rgba(139, 92, 246, 0.05) 0%, rgba(206, 162, 119, 0.03) 50%, rgba(255, 255, 255, 0.02) 100%)',
                                    opacity: '0.1',
                                }}
                            />

                            {/* Card border */}
                            <div className="absolute inset-0 rounded-[1.25rem] -z-10">
                                <div className="w-full h-full rounded-[1.25rem] p-px">
                                    <div className="w-full h-full rounded-[1.25rem] bg-gradient-to-br from-white/20 via-white/06 to-white/12 dark:from-white/08 dark:via-white/03 dark:to-white/05" />
                                </div>
                            </div>

                            {/* Main card */}
                            <div className="relative overflow-hidden rounded-[1.25rem] bg-gradient-to-br from-white/30 via-white/15 to-white/25 dark:from-white/05 dark:via-white/02 dark:to-white/03 backdrop-blur-[12px] shadow-md border border-white/10 dark:border-white/03 group-hover/pillar:shadow-lg transition-all duration-300 p-4 flex items-center gap-4 cursor-pointer">
                                {/* Inner shimmer */}
                                <div className="absolute inset-0 bg-gradient-to-br from-white/12 via-transparent to-transparent opacity-10 pointer-events-none" />

                                {/* Icon container */}
                                <div className="relative flex-shrink-0 w-11 h-11 bg-gradient-to-br from-white/35 to-white/15 dark:from-white/08 dark:to-white/03 rounded-xl flex items-center justify-center ring-1 ring-white/15 group-hover/pillar:ring-primary/25 transition-all duration-500">
                                    <div className="absolute inset-0 bg-primary/8 blur-md opacity-0 group-hover/pillar:opacity-100 transition-opacity duration-500 rounded-xl" />
                                    <motion.div
                                        animate={{ y: [0, -3, 0] }}
                                        whileHover={{ rotate: 10, scale: 1.1 }}
                                        transition={{
                                            y: { duration: 3, repeat: Infinity, ease: 'easeInOut' },
                                        }}
                                        className="relative z-10"
                                    >
                                        {pillar.icon}
                                    </motion.div>
                                </div>

                                {/* Content */}
                                <div className="flex-grow min-w-0">
                                    <h4 className="font-medium text-foreground text-sm group-hover/pillar:text-primary transition-colors duration-300 truncate">
                                        {t(`ourCenter.safety.pillars.${pillar.key}.title`)}
                                    </h4>
                                    <p className="text-xs text-foreground/60 leading-tight mt-0.5 line-clamp-2">
                                        {t(`ourCenter.safety.pillars.${pillar.key}.desc`)}
                                    </p>
                                </div>

                                {/* Corner accent */}
                                <div className="absolute top-0 right-0 w-10 h-10 overflow-hidden pointer-events-none">
                                    <div className="absolute top-1 right-1 w-5 h-5 rotate-45 translate-x-3 -translate-y-3 bg-gradient-to-br from-primary/10 to-transparent" />
                                </div>
                            </div>
                        </motion.div>
                    ))}
                </div>
            </div>
        </div>
    );
};

export default SafetyPillars;
