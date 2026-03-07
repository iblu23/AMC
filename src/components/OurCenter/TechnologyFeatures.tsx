import { useMemo, useRef } from 'react';
import { motion, useInView } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { Wifi } from 'lucide-react';
import Image from 'next/image';

interface TechFeature {
    key: string;
    icon: React.JSX.Element;
}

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
                    <span className="p-2 rounded-xl bg-[color:var(--beige-pearl-hex,#fbf7f1)]/80 backdrop-blur-md group-hover/tech:bg-[color:var(--beige-lightest-hex,#f6ede3)] transition-all duration-300 shadow-[0_8px_20px_rgba(123,90,65,0.18)] border border-[color:var(--beige-medium-hex,#ddcab7)]/60 flex items-center justify-center">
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
                    <span className="p-2 rounded-xl bg-[color:var(--beige-pearl-hex,#fbf7f1)]/80 backdrop-blur-md group-hover/tech:bg-[color:var(--beige-lightest-hex,#f6ede3)] transition-all duration-300 shadow-[0_8px_20px_rgba(123,90,65,0.18)] border border-[color:var(--beige-medium-hex,#ddcab7)]/60 flex items-center justify-center">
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
                    <span className="p-2 rounded-xl bg-[color:var(--beige-pearl-hex,#fbf7f1)]/80 backdrop-blur-md group-hover/tech:bg-[color:var(--beige-lightest-hex,#f6ede3)] transition-all duration-300 shadow-[0_8px_20px_rgba(123,90,65,0.18)] border border-[color:var(--beige-medium-hex,#ddcab7)]/60 flex items-center justify-center">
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
                icon: <Wifi className="text-primary" size={32} />,
            },
            {
                key: 'apartment',
                icon: (
                    <span className="p-2 rounded-xl bg-[color:var(--beige-pearl-hex,#fbf7f1)]/80 backdrop-blur-md group-hover/tech:bg-[color:var(--beige-lightest-hex,#f6ede3)] transition-all duration-300 shadow-[0_8px_20px_rgba(123,90,65,0.18)] border border-[color:var(--beige-medium-hex,#ddcab7)]/60 flex items-center justify-center">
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
                        {/* Card glow */}
                        <div
                            className="absolute -inset-2 rounded-[1.5rem] blur-xl group-hover/tech:blur-2xl transition-all duration-500 -z-10"
                            style={{
                                background:
                                    'linear-gradient(135deg, rgba(139, 92, 246, 0.06) 0%, rgba(206, 162, 119, 0.04) 50%, rgba(255, 255, 255, 0.03) 100%)',
                                opacity: '0.15',
                            }}
                        />

                        {/* Card border */}
                        <div className="absolute inset-0 rounded-[1.5rem] -z-10">
                            <div className="w-full h-full rounded-[1.5rem] p-px">
                                <div className="w-full h-full rounded-[1.5rem] bg-gradient-to-br from-white/25 via-white/08 to-white/15 dark:from-white/1 dark:via-white/05 dark:to-white/08" />
                            </div>
                        </div>

                        {/* Main card */}
                        <div className="relative overflow-hidden rounded-[1.5rem] bg-gradient-to-br from-white/35 via-white/20 to-white/30 dark:from-white/06 dark:via-white/03 dark:to-white/05 backdrop-blur-[16px] shadow-lg border border-white/12 dark:border-white/04 group-hover/tech:shadow-xl transition-all duration-500 p-5 flex items-center gap-5">
                            {/* Inner shimmer */}
                            <div className="absolute inset-0 bg-gradient-to-br from-white/15 via-transparent to-transparent opacity-15 pointer-events-none" />

                            {/* Icon container */}
                            <div className="relative flex-shrink-0 w-12 h-12 bg-gradient-to-br from-white/40 to-white/10 dark:from-white/10 dark:to-white/05 rounded-xl flex items-center justify-center ring-1 ring-white/20 group-hover/tech:ring-primary/30 transition-all duration-500">
                                <div className="absolute inset-0 bg-primary/10 blur-lg opacity-0 group-hover/tech:opacity-100 transition-opacity duration-500 rounded-xl" />
                                <motion.div
                                    animate={{ y: [0, -3, 0] }}
                                    whileHover={{ rotate: 10, scale: 1.1 }}
                                    transition={{
                                        y: { duration: 3, repeat: Infinity, ease: 'easeInOut' },
                                    }}
                                    className="relative z-10"
                                >
                                    {tech.icon}
                                </motion.div>
                            </div>

                            {/* Content */}
                            <div className="flex-grow">
                                <h4 className="font-medium text-foreground group-hover/tech:text-primary transition-colors duration-300">
                                    {t(`ourCenter.innovation.items.${tech.key}.title`)}
                                </h4>
                                <p className="text-sm text-foreground/60 mt-1">
                                    {t(`ourCenter.innovation.items.${tech.key}.desc`)}
                                </p>
                            </div>

                            {/* Corner accent */}
                            <div className="absolute top-0 right-0 w-12 h-12 overflow-hidden pointer-events-none">
                                <div className="absolute top-1 right-1 w-6 h-6 rotate-45 translate-x-4 -translate-y-4 bg-gradient-to-br from-primary/10 to-transparent" />
                            </div>
                        </div>
                    </motion.div>
                ))}
            </div>
        </div>
    );
};

export default TechnologyFeatures;
