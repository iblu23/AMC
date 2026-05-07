import { useMemo, useRef } from 'react';
import { motion, useInView } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import Image from 'next/image';

interface SafetyPillar {
    icon: React.JSX.Element;
    key: string;
}

const itemCardClassName =
    'relative overflow-hidden rounded-[1.5rem] border border-[color:var(--beige-medium-hex,#ddcab7)]/70 bg-gradient-to-r from-[color:var(--beige-pearl-hex,#fbf7f1)] via-[color:var(--beige-lightest-hex,#f6ede3)] to-[color:var(--beige-light-hex,#e8d9ca)] shadow-[0_14px_30px_rgba(135,99,72,0.12)] hover:shadow-[0_20px_38px_rgba(135,99,72,0.17)] hover:border-[color:var(--beige-rich-hex,#d6b79a)] transition-all duration-500 min-h-[108px] sm:min-h-[116px] p-4 sm:p-5 flex items-center gap-4 sm:gap-5 cursor-pointer';

const iconShellClassName =
    'relative flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-xl border border-[color:var(--beige-medium-hex,#ddcab7)]/60 bg-[color:var(--beige-pearl-hex,#fbf7f1)]/80 backdrop-blur-md shadow-[0_8px_20px_rgba(123,90,65,0.18)] transition-all duration-300 group-hover/pillar:bg-[color:var(--beige-lightest-hex,#f6ede3)]';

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
                        src="/rygor.png"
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
                        src="/weryfik.png"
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
                        src="/jednooosobowe.png"
                        alt="Isolation and comfort"
                        width={32}
                        height={32}
                        className="w-8 h-8 object-contain"
                        unoptimized
                    />
                ),
                key: 'isolation',
            },
            {
                icon: (
                    <Image
                        src="/dedykowany.png"
                        alt="Dedicated staff"
                        width={32}
                        height={32}
                        className="w-8 h-8 object-contain"
                        unoptimized
                    />
                ),
                key: 'staff',
            },
            {
                icon: (
                    <Image
                        src="/rrygor%20scisly.png"
                        alt="Extended diagnostics"
                        width={32}
                        height={32}
                        className="w-8 h-8 object-contain"
                        unoptimized
                    />
                ),
                key: 'diagnostics',
            },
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

                <div className="relative z-10 flex flex-col justify-between h-full space-y-4">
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
                            <div className={itemCardClassName}>
                                <div className="absolute inset-0 bg-gradient-to-r from-[color:var(--beige-pearl-hex,#fbf7f1)]/75 via-[color:var(--beige-lightest-hex,#f6ede3)]/45 to-transparent pointer-events-none" />

                                <div className={iconShellClassName}>
                                    <motion.div
                                        animate={{ y: [0, -3, 0] }}
                                        whileHover={{ rotate: 10, scale: 1.08 }}
                                        transition={{
                                            y: { duration: 3, repeat: Infinity, ease: 'easeInOut' },
                                        }}
                                        className="relative z-10 flex items-center justify-center"
                                    >
                                        {pillar.icon}
                                    </motion.div>
                                </div>

                                <div className="relative z-10 min-w-0 flex-1">
                                    <h4 className="truncate text-sm font-semibold tracking-tight text-[color:var(--beige-ebony-hex,#3e2f25)] sm:text-base font-[family-name:var(--font-josefin-sans)]">
                                        {t(`ourCenter.safety.pillars.${pillar.key}.title`)}
                                    </h4>
                                    <p className="mt-1 text-xs leading-relaxed text-[color:var(--beige-dark-hex,#6f5542)]/90 sm:text-sm line-clamp-2 font-[family-name:var(--font-josefin-sans)]">
                                        {t(`ourCenter.safety.pillars.${pillar.key}.desc`)}
                                    </p>
                                </div>

                                <motion.div
                                    className="absolute inset-0 pointer-events-none"
                                    style={{
                                        background:
                                            'linear-gradient(105deg, transparent 40%, rgba(255, 245, 234, 0.65) 50%, transparent 60%)',
                                    }}
                                    initial={{ x: '-100%' }}
                                    whileHover={{ x: '200%' }}
                                    transition={{ duration: 1.5, ease: 'easeInOut' }}
                                />

                                <div className="absolute top-3 right-3 h-2 w-2 rounded-full bg-[color:var(--beige-richest-hex,#cea277)]/75 shadow-lg shadow-[rgba(206,162,119,0.35)] opacity-0 transition-opacity duration-500 group-hover/pillar:opacity-100" />
                            </div>
                        </motion.div>
                    ))}
                </div>
            </div>
        </div>
    );
};

export default SafetyPillars;
