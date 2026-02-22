import { memo, useRef } from 'react';
import { motion, useInView } from 'framer-motion';
import { useTranslation } from 'react-i18next';

interface CategoryConfig {
    name: string;
    key: string;
    iconImage: string;
    image: string;
    accent: string;
}

const CATEGORY_CONFIG: CategoryConfig[] = [
    {
        name: 'Chirurgia Plastyczna',
        key: 'chirurgia-plastyczna',
        iconImage: '/icons/cosmetic surgery.png',
        image: '/icons/cosmetic surgery.avif',
        accent: 'from-purple-600/80 via-purple-500/60 to-fuchsia-400/40',
    },
    {
        name: 'Chirurgia Ogólna',
        key: 'chirurgia-ogólna',
        iconImage: '/icons/general surgery.png',
        image: '/icons/general surgery.avif',
        accent: 'from-blue-600/80 via-blue-500/60 to-sky-400/40',
    },
    {
        name: 'Medycyna Estetyczna',
        key: 'medycyna-estetyczna',
        iconImage: '/icons/aesthetic medicine.png',
        image: '/icons/aesthetic medicine.avif',
        accent: 'from-rose-600/80 via-rose-500/60 to-pink-400/40',
    },
    {
        name: 'Laryngologia',
        key: 'laryngologia',
        iconImage: '/icons/laryngology.png',
        image: '/icons/laryngology.avif',
        accent: 'from-teal-600/80 via-teal-500/60 to-emerald-400/40',
    },
    {
        name: 'Ortopedia',
        key: 'ortopedia',
        iconImage: '/icons/orthopedics.png',
        image: '/icons/orthopedics.avif',
        accent: 'from-amber-600/80 via-amber-500/60 to-yellow-400/40',
    },
    {
        name: 'Ginekologia Estetyczna',
        key: 'ginekologia-estetyczna',
        iconImage: '/icons/aesthetic gynecology.png',
        image: '/icons/aesthetic gynecology.avif',
        accent: 'from-pink-600/80 via-pink-500/60 to-rose-400/40',
    },
];

interface ProcedureCategoryMenuProps {
    availableCategories: string[];
    procedureCounts: Record<string, number>;
    activeCategory: string | null;
    onCategorySelect: (categoryKey: string) => void;
}

const CategoryCard = memo(
    ({
        config,
        count,
        isActive,
        index,
        onClick,
    }: {
        config: CategoryConfig;
        count: number;
        isActive: boolean;
        index: number;
        onClick: () => void;
    }) => {
        const { t } = useTranslation();
        const cardRef = useRef<HTMLDivElement>(null);
        const isInView = useInView(cardRef, { once: true, amount: 0.2 });

        return (
            <motion.div
                ref={cardRef}
                initial={{ opacity: 0, y: 40, scale: 0.95 }}
                animate={isInView ? { opacity: 1, y: 0, scale: 1 } : {}}
                transition={{
                    duration: 0.7,
                    delay: index * 0.1,
                    ease: [0.22, 1, 0.36, 1],
                }}
                className="group"
            >
                <button
                    onClick={onClick}
                    className="relative w-full text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 focus-visible:ring-offset-2 rounded-2xl"
                    aria-label={t(`proceduresDetailed.categories.${config.key}.title`, {
                        defaultValue: config.name,
                    })}
                >
                    <motion.div
                        whileHover={{ y: -6, scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        transition={{ type: 'spring', stiffness: 400, damping: 25 }}
                        className={`
                        relative overflow-hidden rounded-2xl h-[280px] sm:h-[320px]
                        border transition-all duration-500
                        ${
                            isActive
                                ? 'border-primary/40 shadow-2xl shadow-primary/20 ring-2 ring-primary/30'
                                : 'border-white/20 shadow-lg hover:shadow-xl hover:border-primary/20'
                        }
                    `}
                    >
                        {/* Background Image */}
                        <div className="absolute inset-0">
                            <img
                                src={config.image}
                                alt=""
                                className={`
                                w-full h-full object-cover transition-all duration-700
                                ${isActive ? 'scale-110 brightness-90' : 'scale-100 group-hover:scale-105 brightness-75 group-hover:brightness-[0.85]'}
                            `}
                                width={400}
                                height={320}
                                loading="lazy"
                                decoding="async"
                            />
                        </div>

                        {/* Gradient Overlay */}
                        <div
                            className={`absolute inset-0 bg-gradient-to-t ${config.accent} transition-opacity duration-500 ${isActive ? 'opacity-90' : 'opacity-70 group-hover:opacity-80'}`}
                        />

                        {/* Dark bottom gradient for text readability */}
                        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/20 to-transparent" />

                        {/* Active indicator pulse */}
                        {isActive && (
                            <motion.div
                                className="absolute inset-0 border-2 border-white/30 rounded-2xl"
                                animate={{ opacity: [0.5, 1, 0.5] }}
                                transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
                            />
                        )}

                        {/* Shimmer effect on hover */}
                        <motion.div
                            className="absolute inset-0 pointer-events-none"
                            style={{
                                background:
                                    'linear-gradient(105deg, transparent 40%, rgba(255,255,255,0.12) 50%, transparent 60%)',
                            }}
                            initial={{ x: '-100%' }}
                            whileHover={{ x: '200%' }}
                            transition={{ duration: 1.2, ease: 'easeInOut' }}
                        />

                        {/* Content */}
                        <div className="absolute inset-0 flex flex-col justify-between p-5 sm:p-6">
                            {/* Top: Icon */}
                            <div className="flex items-start justify-between">
                                <div
                                    className={`
                                p-3 rounded-xl backdrop-blur-md transition-all duration-300
                                ${
                                    isActive
                                        ? 'bg-white/25 shadow-lg'
                                        : 'bg-white/15 group-hover:bg-white/25'
                                }
                            `}
                                >
                                    <img
                                        src={config.iconImage}
                                        alt=""
                                        className="w-6 h-6 object-contain brightness-0 invert"
                                        width={24}
                                        height={24}
                                        loading="lazy"
                                        decoding="async"
                                    />
                                </div>
                                {count > 0 && (
                                    <span
                                        className={`
                                    px-3 py-1 rounded-full text-xs font-medium backdrop-blur-md transition-all duration-300
                                    ${
                                        isActive
                                            ? 'bg-white/30 text-white'
                                            : 'bg-white/15 text-white/80 group-hover:bg-white/25 group-hover:text-white'
                                    }
                                `}
                                    >
                                        {count}{' '}
                                        {count === 1
                                            ? t('procedures.procedure', { defaultValue: 'zabieg' })
                                            : t('procedures.procedures', {
                                                  defaultValue: 'zabiegów',
                                              })}
                                    </span>
                                )}
                            </div>

                            {/* Bottom: Title + Description */}
                            <div>
                                <h3 className="text-white font-semibold text-lg sm:text-xl leading-tight mb-1.5 drop-shadow-md">
                                    {t(`proceduresDetailed.categories.${config.key}.title`, {
                                        defaultValue: config.name,
                                    })}
                                </h3>
                                <p className="text-white/70 text-sm leading-relaxed line-clamp-2 group-hover:text-white/90 transition-colors duration-300">
                                    {t(`proceduresDetailed.categories.${config.key}.description`, {
                                        defaultValue: '',
                                    })}
                                </p>

                                {/* Animated underline */}
                                <motion.div
                                    className="h-[2px] mt-3 rounded-full bg-white/40"
                                    initial={{ width: 0 }}
                                    animate={isActive ? { width: '100%' } : { width: 0 }}
                                    whileHover={{ width: '60%' }}
                                    transition={{ duration: 0.4, ease: 'easeOut' }}
                                />
                            </div>
                        </div>
                    </motion.div>
                </button>
            </motion.div>
        );
    }
);

CategoryCard.displayName = 'CategoryCard';

const ProcedureCategoryMenu = memo(
    ({
        availableCategories,
        procedureCounts,
        activeCategory,
        onCategorySelect,
    }: ProcedureCategoryMenuProps) => {
        const { t } = useTranslation();
        const sectionRef = useRef<HTMLDivElement>(null);
        const isInView = useInView(sectionRef, { once: true, amount: 0.1 });

        const visibleCategories = CATEGORY_CONFIG.filter((config) =>
            availableCategories.includes(config.key)
        );

        if (visibleCategories.length === 0) return null;

        return (
            <div ref={sectionRef} className="mb-12">
                {/* Section Header */}
                <motion.div
                    className="text-center mb-8"
                    initial={{ opacity: 0, y: 20 }}
                    animate={isInView ? { opacity: 1, y: 0 } : {}}
                    transition={{ duration: 0.6 }}
                >
                    <motion.div
                        className="h-[2px] w-16 mx-auto mb-4"
                        style={{
                            background:
                                'linear-gradient(90deg, transparent 0%, var(--line-color-1-hex) 30%, var(--line-color-2-hex) 70%, transparent 100%)',
                        }}
                        initial={{ width: 0, opacity: 0 }}
                        animate={isInView ? { width: 64, opacity: 1 } : {}}
                        transition={{ duration: 0.8, delay: 0.2 }}
                    />
                    <h2 className="text-xl sm:text-2xl font-semibold text-slate-800 dark:text-white tracking-tight">
                        {t('procedures.chooseCategory', { defaultValue: 'Wybierz kategorię' })}
                    </h2>
                    <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                        {t('procedures.chooseCategoryDesc', {
                            defaultValue: 'Kliknij kategorię, aby zobaczyć dostępne zabiegi',
                        })}
                    </p>
                </motion.div>

                {/* Category Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
                    {visibleCategories.map((config, index) => (
                        <CategoryCard
                            key={config.key}
                            config={config}
                            count={procedureCounts[config.key] || 0}
                            isActive={activeCategory === config.key}
                            index={index}
                            onClick={() => onCategorySelect(config.key)}
                        />
                    ))}
                </div>
            </div>
        );
    }
);

ProcedureCategoryMenu.displayName = 'ProcedureCategoryMenu';

export default ProcedureCategoryMenu;
export { CATEGORY_CONFIG };
export type { CategoryConfig };
