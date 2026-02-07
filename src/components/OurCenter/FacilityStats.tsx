import { useMemo } from 'react';
import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';

interface FacilityStat {
    value: string;
    unit: string;
    key: string;
}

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
                <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
                    {facilityStats.map((stat, idx) => (
                        <motion.div
                            key={idx}
                            whileHover={{
                                scale: 1.05,
                                zIndex: 10,
                            }}
                            className="group relative text-center p-8 rounded-3xl bg-white dark:bg-[#201526] border border-primary/10 ring-2 ring-primary/5 group-hover:ring-primary/30 transition-all duration-300 cursor-pointer"
                        >
                            <div className="text-4xl md:text-5xl font-black text-transparent bg-clip-text bg-gradient-to-r from-primary to-accent mb-2 subpixel-antialiased">
                                {stat.value}
                                <span className="text-2xl ml-1">{stat.unit}</span>
                            </div>
                            <div className="text-sm font-normal uppercase tracking-wider text-slate-700 dark:text-slate-300 group-hover:text-primary transition-colors duration-300">
                                {t(`ourCenter.stats.${stat.key}.label`)}
                            </div>
                            <div className="absolute inset-0 rounded-3xl bg-gradient-to-br from-primary/5 via-transparent to-primary/10 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none" />
                        </motion.div>
                    ))}
                </div>
            </div>
        </section>
    );
};

export default FacilityStats;
