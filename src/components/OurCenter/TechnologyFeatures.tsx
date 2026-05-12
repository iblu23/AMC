import { useMemo, useRef } from 'react';
import { motion, useInView } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { Wifi } from 'lucide-react';
import Image from 'next/image';

interface TechFeature {
    key: string;
    icon: React.JSX.Element;
}

const featureCardClassName =
    'relative overflow-hidden rounded-[1.5rem] border border-[color:var(--beige-medium-hex,#ddcab7)]/70 bg-gradient-to-r from-[color:var(--beige-pearl-hex,#fbf7f1)] via-[color:var(--beige-lightest-hex,#f6ede3)] to-[color:var(--beige-light-hex,#e8d9ca)] shadow-[0_14px_30px_rgba(135,99,72,0.12)] hover:shadow-[0_20px_38px_rgba(135,99,72,0.17)] hover:border-[color:var(--beige-rich-hex,#d6b79a)] transition-all duration-500 min-h-[108px] sm:min-h-[116px] p-4 sm:p-5 flex items-center gap-4 sm:gap-5';

const iconShellClassName =
    'flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-xl border border-[color:var(--beige-medium-hex,#ddcab7)]/60 bg-[color:var(--beige-pearl-hex,#fbf7f1)]/80 backdrop-blur-md shadow-[0_8px_20px_rgba(123,90,65,0.18)] transition-all duration-300 group-hover/tech:bg-[color:var(--beige-lightest-hex,#f6ede3)]';

const TechnologyFeatures = () => {
    const { t } = useTranslation();
    const sectionRef = useRef<HTMLDivElement>(null);
    const isInView = useInView(sectionRef, { once: true, amount: 0.2 });

    // Technology Features
    const techFeatures = useMemo<TechFeature[]>(
        () => [
            {
                key: 'integra',
                icon: (
                    <span className={iconShellClassName}>
                        <Image
                            src="/tv_2502208.svg"
                            alt="Integra TV"
                            width={32}
                            height={32}
                            className="w-8 h-8 object-contain"
                            unoptimized
                        />
                    </span>
                ),
            },
            {
                key: 'biocare',
                icon: (
                    <span className={iconShellClassName}>
                        <Image
                            src="/leaf_5077664.svg"
                            alt="Biocare leaf"
                            width={32}
                            height={32}
                            className="w-8 h-8 object-contain"
                            unoptimized
                        />
                    </span>
                ),
            },
            {
                key: 'hvac',
                icon: (
                    <span className={iconShellClassName}>
                        <Image
                            src="/thermometer_176003.svg"
                            alt="HVAC thermometer"
                            width={32}
                            height={32}
                            className="w-8 h-8 object-contain"
                            unoptimized
                        />
                    </span>
                ),
            },
            {
                key: 'transmission',
                icon: (
                    <span className={iconShellClassName}>
                        <Wifi className="text-[color:var(--beige-ebony-hex,#3e2f25)]" size={32} />
                    </span>
                ),
            },
            {
                key: 'apartment',
                icon: (
                    <span className={iconShellClassName}>
                        <Image
                            src="/bedroom_12325581.svg"
                            alt="Apartment bedroom"
                            width={32}
                            height={32}
                            className="w-8 h-8 object-contain"
                            unoptimized
                        />
                    </span>
                ),
            },
        ],
        []
    );

    return (
        <div ref={sectionRef} data-bp="technology" className="relative group">
            {/* Premium Header Panel */}
            <motion.div
                initial={{ opacity: 0, y: 30 }}
                animate={isInView ? { opacity: 1, y: 0 } : {}}
                transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
                className="relative mb-8"
            >
                {/* Outer glow */}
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
                <div className="relative rounded-[2.5rem] bg-gradient-to-br from-white/35 via-white/20 to-white/30 dark:from-white/08 dark:via-white/04 dark:to-white/06 backdrop-blur-[20px] shadow-xl border border-white/15 dark:border-white/05 transition-all duration-500 overflow-hidden">
                    {/* Inner shimmer */}
                    <div className="absolute inset-0 bg-gradient-to-br from-white/20 via-transparent to-transparent opacity-20 pointer-events-none" />

                    <div className="relative z-10 px-6 py-8 space-y-3">
                        {/* Premium label */}
                        <motion.div
                            initial={{ opacity: 0, y: 10 }}
                            animate={isInView ? { opacity: 1, y: 0 } : {}}
                            transition={{ duration: 0.6, delay: 0.15 }}
                            className="flex items-center justify-center gap-3"
                        >
                            <div className="h-px w-8 bg-gradient-to-r from-transparent to-primary/20" />
                            <span className="text-xs uppercase tracking-[0.2em] text-foreground/40 font-medium">
                                {t('ourCenter.innovation.tag')}
                            </span>
                            <div className="h-px w-8 bg-gradient-to-l from-transparent to-primary/20" />
                        </motion.div>

                        {/* Title */}
                        <motion.h3
                            initial={{ opacity: 0, y: 15 }}
                            animate={isInView ? { opacity: 1, y: 0 } : {}}
                            transition={{ duration: 0.6, delay: 0.25, ease: [0.22, 1, 0.36, 1] }}
                            className="font-script text-2xl sm:text-3xl md:text-4xl font-semibold tracking-tight text-center leading-tight"
                        >
                            <span className="bg-gradient-to-r from-foreground via-foreground/80 to-foreground bg-clip-text text-transparent">
                                {t('ourCenter.innovation.title')
                                    .split('\n')
                                    .map((line, i) => (
                                        <span key={i}>
                                            {line}
                                            {i === 0 && <br />}
                                        </span>
                                    ))}
                            </span>
                        </motion.h3>
                    </div>
                </div>
            </motion.div>

            {/* Feature Cards */}
            <div className="space-y-4">
                {techFeatures.map((tech, idx) => (
                    <motion.div
                        key={idx}
                        initial={{ opacity: 0, y: 20 }}
                        animate={isInView ? { opacity: 1, y: 0 } : {}}
                        transition={{
                            duration: 0.5,
                            delay: 0.35 + idx * 0.08,
                            ease: [0.22, 1, 0.36, 1],
                        }}
                        whileHover={{ scale: 1.02, y: -2 }}
                        className="group/tech relative"
                    >
                        <div className={featureCardClassName}>
                            <div className="absolute inset-0 bg-gradient-to-r from-[color:var(--beige-pearl-hex,#fbf7f1)]/75 via-[color:var(--beige-lightest-hex,#f6ede3)]/45 to-transparent pointer-events-none" />

                            <motion.div
                                animate={{ y: [0, -3, 0] }}
                                whileHover={{ rotate: 10, scale: 1.08 }}
                                transition={{
                                    y: { duration: 3, repeat: Infinity, ease: 'easeInOut' },
                                }}
                                className="relative z-10"
                            >
                                {tech.icon}
                            </motion.div>

                            <div className="relative z-10 min-w-0 flex-1">
                                <h4 className="text-[calc(0.875rem+0.5px)] font-semibold tracking-tight text-[color:var(--beige-ebony-hex,#3e2f25)] sm:text-[calc(1rem+0.5px)]">
                                    {t(`ourCenter.innovation.items.${tech.key}.title`)}
                                </h4>
                                <p className="mt-1 text-[calc(0.75rem+0.5px)] leading-relaxed text-[color:var(--beige-dark-hex,#6f5542)]/90 sm:text-[calc(0.875rem+0.5px)] line-clamp-2">
                                    {t(`ourCenter.innovation.items.${tech.key}.desc`)}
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

                            <div className="absolute top-3 right-3 h-2 w-2 rounded-full bg-[color:var(--beige-richest-hex,#cea277)]/75 shadow-lg shadow-[rgba(206,162,119,0.35)] opacity-0 transition-opacity duration-500 group-hover/tech:opacity-100" />
                        </div>
                    </motion.div>
                ))}
            </div>
        </div>
    );
};

export default TechnologyFeatures;
