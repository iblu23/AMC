import { motion, AnimatePresence } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { ChevronDown } from 'lucide-react';
import ProcedureCard from './ProcedureCard';
import ProcedureIcon from './ProcedureIcon';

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

const ProcedureFilters = ({
    categories,
    expandedCategory,
    expandedSubcategory,
    onCategoryToggle,
    onSubcategoryToggle,
    onProcedureClick,
}: ProcedureFiltersProps) => {
    const { t } = useTranslation();

    return (
        <div className="space-y-6">
            {categories.map((category) => (
                <div id={category.key} key={category.key} className="scroll-mt-24">
                    <button
                        onClick={() => onCategoryToggle(category.key)}
                        className="w-full group"
                        aria-expanded={expandedCategory.includes(category.key)}
                    >
                        <div className="flex items-center justify-between p-6 bg-white dark:bg-[#201526] rounded-2xl border border-primary/10 hover:border-primary/30 transition-all duration-300 shadow-sm hover:shadow-md">
                            <div className="flex items-center gap-4">
                                <div className="p-3 rounded-xl bg-primary/10 group-hover:bg-primary/20 transition-colors">
                                    <ProcedureIcon
                                        iconName={category.iconName}
                                        iconColor={category.iconColor}
                                    />
                                </div>
                                <h3 className="text-2xl md:text-3xl font-normal text-slate-900 dark:text-white uppercase tracking-normal">
                                    {t(`proceduresDetailed.categories.${category.key}.title`, {
                                        defaultValue: category.name,
                                    })}
                                </h3>
                            </div>
                            <motion.div
                                animate={{
                                    rotate: expandedCategory.includes(category.key) ? 180 : 0,
                                }}
                                transition={{ duration: 0.3, ease: 'easeInOut' }}
                            >
                                <ChevronDown className="w-6 h-6 text-primary" />
                            </motion.div>
                        </div>
                    </button>

                    <AnimatePresence initial={false}>
                        {expandedCategory.includes(category.key) && (
                            <motion.div
                                animate={{ height: 'auto', opacity: 1 }}
                                exit={{ height: 0, opacity: 0 }}
                                transition={{ duration: 0.4, ease: [0.4, 0, 0.2, 1] }}
                                className="overflow-hidden"
                            >
                                <div className="pt-6 pb-2">
                                    <p className="text-lg text-slate-700 dark:text-slate-300 mb-6 px-2">
                                        {t(
                                            `proceduresDetailed.categories.${category.key}.description`,
                                            { defaultValue: '' }
                                        )}
                                    </p>

                                    {category.subcategories ? (
                                        <div className="space-y-6">
                                            {category.subcategories.map((sub) => (
                                                <div key={sub.key}>
                                                    <button
                                                        onClick={() => onSubcategoryToggle(sub.key)}
                                                        className="w-full text-left group/sub"
                                                    >
                                                        <div className="flex items-center justify-between p-4 bg-gradient-to-l from-primary/5 to-transparent rounded-xl hover:from-primary/10 transition-all duration-300">
                                                            <h4 className="text-xl font-normal text-primary uppercase tracking-normal">
                                                                {t(
                                                                    `proceduresDetailed.categories.${category.key}.subcategories.${sub.key}.title`,
                                                                    { defaultValue: sub.name }
                                                                )}
                                                            </h4>
                                                            <motion.div
                                                                animate={{
                                                                    rotate: expandedSubcategory.includes(
                                                                        sub.key
                                                                    )
                                                                        ? 180
                                                                        : 0,
                                                                }}
                                                                transition={{ duration: 0.3 }}
                                                            >
                                                                <ChevronDown className="w-5 h-5 text-primary" />
                                                            </motion.div>
                                                        </div>
                                                    </button>

                                                    <AnimatePresence initial={false}>
                                                        {expandedSubcategory.includes(sub.key) && (
                                                            <motion.div
                                                                initial={{ height: 0, opacity: 0 }}
                                                                animate={{
                                                                    height: 'auto',
                                                                    opacity: 1,
                                                                }}
                                                                exit={{ height: 0, opacity: 0 }}
                                                                transition={{
                                                                    duration: 0.4,
                                                                    ease: [0.4, 0, 0.2, 1],
                                                                }}
                                                                className="overflow-hidden"
                                                            >
                                                                <div className="pt-4">
                                                                    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
                                                                        {sub.items.map((item) => (
                                                                            <ProcedureCard
                                                                                key={item.key}
                                                                                categoryKey={
                                                                                    category.key
                                                                                }
                                                                                subCategoryKey={
                                                                                    sub.key
                                                                                }
                                                                                itemKey={item.key}
                                                                                name={item.name}
                                                                                image={item.image}
                                                                                onClick={(e) =>
                                                                                    onProcedureClick(
                                                                                        e,
                                                                                        category.key,
                                                                                        sub.key,
                                                                                        item.key
                                                                                    )
                                                                                }
                                                                            />
                                                                        ))}
                                                                    </div>
                                                                </div>
                                                            </motion.div>
                                                        )}
                                                    </AnimatePresence>
                                                </div>
                                            ))}
                                        </div>
                                    ) : (
                                        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
                                            {category.items?.map((item) => (
                                                <ProcedureCard
                                                    key={item.key}
                                                    categoryKey={category.key}
                                                    subCategoryKey={null}
                                                    itemKey={item.key}
                                                    name={item.name}
                                                    image={item.image}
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
                </div>
            ))}
        </div>
    );
};

export default ProcedureFilters;
