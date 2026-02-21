import { memo, useRef } from 'react';
import { motion, AnimatePresence, useInView } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { ChevronDown } from 'lucide-react';
import ProcedureCard from './ProcedureCard';
import ProcedureIcon from './ProcedureIcon';
import { CATEGORY_CONFIG } from './ProcedureCategoryMenu';

interface ProcedureCategory {
    key: string;
    name: string;
    iconName: string;
    iconColor: string;
    subcategories?: ProcedureSubcategoryView[];
    items?: ProcedureItemView[];
}

interface ProcedureSubcategoryView {
    key: string;
    name: string;
    items: ProcedureItemView[];
}

interface ProcedureItemView {
    key: string;
    image?: string;
    name?: string;
    description?: string;
}

interface ProcedureFiltersProps {
    categories: ProcedureCategory[];
    expandedCategory: string[];
    expandedSubcategory: string[];
    onCategoryToggle: (categoryKey: string) => void;
    onSubcategoryToggle: (subcategoryKey: string) => void;
    onProcedureClick: (
        e: React.MouseEvent,
        categoryKey: string,
        subCategoryKey: string | null,
        itemKey: string
    ) => void;
}

const getCategoryImage = (categoryKey: string): string | undefined => {
    return CATEGORY_CONFIG.find((c) => c.key === categoryKey)?.image;
};

const getCategoryAccent = (categoryKey: string): string => {
    return (
        CATEGORY_CONFIG.find((c) => c.key === categoryKey)?.accent ||
        'from-primary/80 via-primary/60 to-accent/40'
    );
};

const SubcategorySection = memo(
    ({
        sub,
        categoryKey,
        isExpanded,
        onToggle,
        onProcedureClick,
    }: {
        sub: ProcedureSubcategoryView;
        categoryKey: string;
        isExpanded: boolean;
        onToggle: () => void;
        onProcedureClick: (
            e: React.MouseEvent,
            catKey: string,
            subKey: string | null,
            itemKey: string
        ) => void;
    }) => {
        const { t } = useTranslation();

        return (
            <div className="group/sub-section">
                <button
                    onClick={onToggle}
                    className="w-full text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 rounded-xl"
                    aria-expanded={isExpanded}
                >
                    <div className="flex items-center justify-between p-4 sm:p-5 rounded-xl bg-white/60 dark:bg-white/5 backdrop-blur-sm border border-primary/8 hover:border-primary/20 hover:bg-white/80 dark:hover:bg-white/8 transition-all duration-300 shadow-sm hover:shadow-md">
                        <div className="flex items-center gap-3">
                            <div className="w-1.5 h-8 rounded-full bg-gradient-to-b from-primary/60 to-accent/40" />
                            <h4 className="text-lg sm:text-xl font-medium text-slate-800 dark:text-white tracking-tight">
                                {t(
                                    `proceduresDetailed.categories.${categoryKey}.subcategories.${sub.key}.title`,
                                    { defaultValue: sub.name }
                                )}
                            </h4>
                            <span className="text-xs text-slate-400 dark:text-slate-500 font-medium">
                                ({sub.items.length})
                            </span>
                        </div>
                        <div className="flex items-center gap-2">
                            <motion.div
                                animate={{ rotate: isExpanded ? 180 : 0 }}
                                transition={{ duration: 0.3, ease: [0.4, 0, 0.2, 1] }}
                                className="p-1.5 rounded-full bg-primary/8 group-hover/sub-section:bg-primary/15 transition-colors"
                            >
                                <ChevronDown className="w-4 h-4 text-primary" />
                            </motion.div>
                        </div>
                    </div>
                </button>

                <AnimatePresence initial={false}>
                    {isExpanded && (
                        <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: 'auto', opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            transition={{ duration: 0.4, ease: [0.4, 0, 0.2, 1] }}
                            className="overflow-hidden"
                        >
                            <div className="pt-4 pb-2">
                                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
                                    {sub.items.map((item, idx) => (
                                        <ProcedureCard
                                            key={item.key}
                                            categoryKey={categoryKey}
                                            subCategoryKey={sub.key}
                                            itemKey={item.key}
                                            name={item.name}
                                            image={item.image}
                                            index={idx}
                                            onClick={(e) =>
                                                onProcedureClick(e, categoryKey, sub.key, item.key)
                                            }
                                        />
                                    ))}
                                </div>
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>
        );
    }
);

SubcategorySection.displayName = 'SubcategorySection';

const CategorySection = memo(
    ({
        category,
        isExpanded,
        expandedSubcategory,
        onCategoryToggle,
        onSubcategoryToggle,
        onProcedureClick,
        index,
    }: {
        category: ProcedureCategory;
        isExpanded: boolean;
        expandedSubcategory: string[];
        onCategoryToggle: (key: string) => void;
        onSubcategoryToggle: (key: string) => void;
        onProcedureClick: (
            e: React.MouseEvent,
            catKey: string,
            subKey: string | null,
            itemKey: string
        ) => void;
        index: number;
    }) => {
        const { t } = useTranslation();
        const sectionRef = useRef<HTMLDivElement>(null);
        const isInView = useInView(sectionRef, { once: true, amount: 0.1 });
        const categoryImage = getCategoryImage(category.key);
        const categoryAccent = getCategoryAccent(category.key);
        const totalItems =
            (category.items?.length || 0) +
            (category.subcategories?.reduce((sum, sub) => sum + sub.items.length, 0) || 0);

        return (
            <motion.div
                ref={sectionRef}
                id={category.key}
                className="scroll-mt-24"
                initial={{ opacity: 0, y: 30 }}
                animate={isInView ? { opacity: 1, y: 0 } : {}}
                transition={{ duration: 0.6, delay: index * 0.08, ease: [0.22, 1, 0.36, 1] }}
            >
                {/* Category Header with Image Banner */}
                <button
                    onClick={() => onCategoryToggle(category.key)}
                    className="w-full group focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:ring-offset-2 rounded-2xl"
                    aria-expanded={isExpanded}
                >
                    <div
                        className={`
                    relative overflow-hidden rounded-2xl transition-all duration-500
                    ${isExpanded ? 'shadow-xl ring-1 ring-primary/20' : 'shadow-md hover:shadow-lg'}
                `}
                    >
                        {/* Background Image */}
                        {categoryImage && (
                            <div className="absolute inset-0">
                                <img
                                    src={categoryImage}
                                    alt=""
                                    className={`
                                    w-full h-full object-cover transition-all duration-700
                                    ${isExpanded ? 'scale-105 brightness-[0.4]' : 'scale-100 group-hover:scale-105 brightness-[0.35] group-hover:brightness-[0.45]'}
                                `}
                                    width={1200}
                                    height={200}
                                    loading="lazy"
                                    decoding="async"
                                />
                                <div
                                    className={`absolute inset-0 bg-gradient-to-r ${categoryAccent} mix-blend-multiply`}
                                />
                                <div className="absolute inset-0 bg-gradient-to-r from-black/50 via-black/30 to-transparent" />
                            </div>
                        )}

                        {/* Fallback bg when no image */}
                        {!categoryImage && (
                            <div className="absolute inset-0 bg-gradient-to-r from-slate-900 via-slate-800 to-slate-700" />
                        )}

                        {/* Content */}
                        <div className="relative z-10 flex items-center justify-between p-5 sm:p-7">
                            <div className="flex items-center gap-4">
                                <div className="p-3 rounded-xl bg-white/15 backdrop-blur-md group-hover:bg-white/25 transition-all duration-300 shadow-lg">
                                    <ProcedureIcon
                                        iconName={category.iconName}
                                        iconColor="text-white"
                                    />
                                </div>
                                <div className="text-left">
                                    <h3 className="text-xl sm:text-2xl md:text-3xl font-semibold text-white tracking-tight drop-shadow-md">
                                        {t(`proceduresDetailed.categories.${category.key}.title`, {
                                            defaultValue: category.name,
                                        })}
                                    </h3>
                                    <p className="text-white/60 text-sm mt-0.5 hidden sm:block">
                                        {totalItems} {totalItems === 1 ? 'zabieg' : 'zabiegów'}
                                    </p>
                                </div>
                            </div>

                            <div className="flex items-center gap-3">
                                <motion.div
                                    animate={{ rotate: isExpanded ? 180 : 0 }}
                                    transition={{ duration: 0.3, ease: 'easeInOut' }}
                                    className="p-2 rounded-full bg-white/15 backdrop-blur-sm group-hover:bg-white/25 transition-all duration-300"
                                >
                                    <ChevronDown className="w-5 h-5 text-white" />
                                </motion.div>
                            </div>
                        </div>

                        {/* Shimmer */}
                        <motion.div
                            className="absolute inset-0 pointer-events-none"
                            style={{
                                background:
                                    'linear-gradient(105deg, transparent 40%, rgba(255,255,255,0.08) 50%, transparent 60%)',
                            }}
                            initial={{ x: '-100%' }}
                            whileHover={{ x: '200%' }}
                            transition={{ duration: 1.5, ease: 'easeInOut' }}
                        />
                    </div>
                </button>

                {/* Expanded Content */}
                <AnimatePresence initial={false}>
                    {isExpanded && (
                        <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: 'auto', opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            transition={{ duration: 0.5, ease: [0.4, 0, 0.2, 1] }}
                            className="overflow-hidden"
                        >
                            <div className="pt-6 pb-4 space-y-5">
                                {/* Category description */}
                                {t(`proceduresDetailed.categories.${category.key}.description`, {
                                    defaultValue: '',
                                }) && (
                                    <p className="text-base text-slate-600 dark:text-slate-300 leading-relaxed px-1 max-w-3xl">
                                        {t(
                                            `proceduresDetailed.categories.${category.key}.description`,
                                            { defaultValue: '' }
                                        )}
                                    </p>
                                )}

                                {/* Subcategories */}
                                {category.subcategories && category.subcategories.length > 0 ? (
                                    <div className="space-y-4">
                                        {category.subcategories.map((sub) => (
                                            <SubcategorySection
                                                key={sub.key}
                                                sub={sub}
                                                categoryKey={category.key}
                                                isExpanded={expandedSubcategory.includes(sub.key)}
                                                onToggle={() => onSubcategoryToggle(sub.key)}
                                                onProcedureClick={onProcedureClick}
                                            />
                                        ))}
                                    </div>
                                ) : (
                                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
                                        {category.items?.map((item, idx) => (
                                            <ProcedureCard
                                                key={item.key}
                                                categoryKey={category.key}
                                                subCategoryKey={null}
                                                itemKey={item.key}
                                                name={item.name}
                                                image={item.image}
                                                index={idx}
                                                onClick={(e) =>
                                                    onProcedureClick(
                                                        e,
                                                        category.key,
                                                        null,
                                                        item.key
                                                    )
                                                }
                                            />
                                        ))}
                                    </div>
                                )}
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>
            </motion.div>
        );
    }
);

CategorySection.displayName = 'CategorySection';

const ProcedureFilters = ({
    categories,
    expandedCategory,
    expandedSubcategory,
    onCategoryToggle,
    onSubcategoryToggle,
    onProcedureClick,
}: ProcedureFiltersProps) => {
    return (
        <div className="space-y-5">
            {categories.map((category, index) => (
                <CategorySection
                    key={category.key}
                    category={category}
                    isExpanded={expandedCategory.includes(category.key)}
                    expandedSubcategory={expandedSubcategory}
                    onCategoryToggle={onCategoryToggle}
                    onSubcategoryToggle={onSubcategoryToggle}
                    onProcedureClick={onProcedureClick}
                    index={index}
                />
            ))}
        </div>
    );
};

export default ProcedureFilters;
