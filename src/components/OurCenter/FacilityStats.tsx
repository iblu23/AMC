import { useMemo } from 'react';
import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';

interface FacilityStat {
    value: string;
    unit: string;
    key: string;
}

const statCardOuterGlow =
    'absolute -inset-4 rounded-[2.5rem] blur-2xl transition-all duration-700 group-hover/stat:blur-3xl';

const statCardGradientBorder =
    'absolute inset-0 rounded-[2.5rem] p-px bg-gradient-to-br from-white/40 via-white/15 to-[rgba(206,162,119,0.35)]';

const FacilityStats = () => {
    const { t } = useTranslation();

    // Facility Stats
    const facilityStats = useMemo<FacilityStat[]>(
        () => [
            { value: '1400', unit: 'm²', key: 'area' },
            { value: '2', unit: '', key: 'theaters' },
            { value: '16', unit: '', key: 'beds' },
            { value: 'ISO', unit: '', key: 'standards' },
        ],
        []
    );

    return (
        <section data-bp="facility-stats">
            <div className="max-w-[1600px] mx-auto px-4 sm:px-12 lg:px-20 xl:px-32">
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4 xl:gap-6">
                    {facilityStats.map((stat) => (
                        <motion.div
                            key={stat.key}
                            whileHover={{
                                y: -6,
                                scale: 1.015,
                            }}
                            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                            className="group/stat relative min-h-[220px] cursor-default"
                        >
                            <div
                                className={statCardOuterGlow}
                                style={{
                                    background:
                                        'linear-gradient(135deg, rgba(139, 92, 246, 0.08) 0%, rgba(206, 162, 119, 0.08) 52%, rgba(255, 255, 255, 0.04) 100%)',
                                    opacity: '0.24',
                                }}
                            />

                            <div className={statCardGradientBorder} />

                            <div className="relative flex h-full overflow-hidden rounded-[2.5rem] border border-white/15 bg-gradient-to-br from-white/35 via-white/20 to-white/30 backdrop-blur-[20px] shadow-xl transition-all duration-500 group-hover/stat:shadow-2xl dark:border-white/5 dark:from-white/8 dark:via-white/4 dark:to-white/6">
                                <div className="absolute inset-0 bg-gradient-to-br from-white/24 via-transparent to-transparent opacity-30 pointer-events-none" />
                                <div
                                    className="absolute inset-0 pointer-events-none"
                                    style={{
                                        background:
                                            'radial-gradient(ellipse at 30% 0%, rgba(255,255,255,0.22) 0%, transparent 55%), radial-gradient(ellipse at 70% 100%, rgba(206, 162, 119, 0.08) 0%, transparent 45%)',
                                    }}
                                />

                                <div className="relative z-10 flex w-full flex-col items-center justify-center px-6 py-8 text-center">
                                    <div className="mb-5 flex items-center gap-3 opacity-80">
                                        <div className="h-px w-8 bg-gradient-to-r from-transparent to-primary/25" />
                                        <div className="h-1.5 w-1.5 rounded-full bg-[color:var(--beige-richest-hex,#cea277)]/70 shadow-[0_0_12px_rgba(206,162,119,0.35)]" />
                                        <div className="h-px w-8 bg-gradient-to-l from-transparent to-primary/25" />
                                    </div>

                                    <div className="mb-3 text-4xl font-black tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-foreground via-foreground/80 to-foreground sm:text-5xl md:text-[3.35rem]">
                                        {stat.value}
                                        {stat.unit ? (
                                            <span className="ml-1 align-top text-xl font-semibold sm:text-2xl md:text-[1.65rem]">
                                                {stat.unit}
                                            </span>
                                        ) : null}
                                    </div>

                                    <div className="max-w-[12rem] text-[0.7rem] font-medium uppercase tracking-[0.24em] text-foreground/55 sm:text-xs">
                                        {t(`ourCenter.stats.${stat.key}.label`)}
                                    </div>

                                    <div className="mt-5 h-px w-16 bg-gradient-to-r from-transparent via-[rgba(206,162,119,0.55)] to-transparent opacity-80" />
                                </div>
                            </div>
                        </motion.div>
                    ))}
                </div>
            </div>
        </section>
    );
};

export default FacilityStats;
