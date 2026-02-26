import { memo, useMemo, useRef } from 'react';
import { motion, AnimatePresence, useInView } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { ChevronDown } from 'lucide-react';
import Image from 'next/image';
import ProcedureCard from './ProcedureCard';

interface ProcedureCategory {
    key: string;
    name: string;
    iconUrl?: string;
    backgroundImageUrl?: string;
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
                    className="w-full text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--beige-richest-hex,#cea277)]/50 rounded-xl"
                    aria-expanded={isExpanded}
                >
                    <div className="flex items-center justify-between p-4 sm:p-5 rounded-xl bg-[color:var(--beige-lightest-hex,#f6ede3)]/80 backdrop-blur-sm border border-[color:var(--beige-medium-hex,#ddcab7)]/70 hover:border-[color:var(--beige-rich-hex,#d6b79a)] hover:bg-[color:var(--beige-pearl-hex,#fbf7f1)] transition-all duration-300 shadow-[0_12px_28px_rgba(133,96,68,0.08)] hover:shadow-[0_16px_36px_rgba(133,96,68,0.12)]">
                        <div className="flex items-center gap-3">
                            <div className="w-1.5 h-8 rounded-full bg-gradient-to-b from-[color:var(--beige-richest-hex,#cea277)] to-[color:var(--beige-rich-hex,#d6b79a)]" />
                            <h4 className="text-lg sm:text-xl font-medium text-[color:var(--beige-ebony-hex,#3e2f25)] tracking-tight">
                                {t(
                                    `proceduresDetailed.categories.${categoryKey}.subcategories.${sub.key}.title`,
                                    { defaultValue: sub.name }
                                )}
                            </h4>
                            <span className="text-xs text-[color:var(--beige-dark-hex,#6f5542)]/80 font-medium">
                                ({sub.items.length})
                            </span>
                        </div>
                        <div className="flex items-center gap-2">
                            <motion.div
                                animate={{ rotate: isExpanded ? 180 : 0 }}
                                transition={{ duration: 0.3, ease: [0.4, 0, 0.2, 1] }}
                                className="p-1.5 rounded-full bg-[color:var(--beige-medium-hex,#ddcab7)]/40 group-hover/sub-section:bg-[color:var(--beige-rich-hex,#d6b79a)]/45 transition-colors"
                            >
                                <ChevronDown className="w-4 h-4 text-[color:var(--beige-ebony-hex,#3e2f25)]" />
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
        const categoryImage = category.backgroundImageUrl;
        const categoryAccent =
            'from-[color:var(--beige-pearl-hex,#fbf7f1)]/90 via-[color:var(--beige-light-hex,#e8d9ca)]/70 to-[color:var(--beige-rich-hex,#d6b79a)]/60';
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
                    className="w-full group focus:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--beige-richest-hex,#cea277)]/50 focus-visible:ring-offset-2 rounded-2xl"
                    aria-expanded={isExpanded}
                >
                    <div
                        className={`
                    relative overflow-hidden rounded-2xl transition-all duration-500
                    ${
                        isExpanded
                            ? 'shadow-[0_20px_42px_rgba(135,99,72,0.18)] ring-1 ring-[color:var(--beige-rich-hex,#d6b79a)]/70'
                            : 'shadow-[0_14px_30px_rgba(135,99,72,0.12)] hover:shadow-[0_20px_38px_rgba(135,99,72,0.17)]'
                    }
                `}
                    >
                        {/* Background Image */}
                        {categoryImage && (
                            <div className="absolute inset-0">
                                <Image
                                    src={categoryImage}
                                    alt=""
                                    className={`
                                    w-full h-full object-cover transition-all duration-700
                                    ${isExpanded ? 'scale-105 brightness-[1.02]' : 'scale-100 group-hover:scale-105 brightness-[0.96] group-hover:brightness-[1.04]'}
                                `}
                                    width={1200}
                                    height={200}
                                />
                                <div
                                    className={`absolute inset-0 bg-gradient-to-r ${categoryAccent} mix-blend-multiply`}
                                />
                                <div className="absolute inset-0 bg-gradient-to-r from-[color:var(--beige-pearl-hex,#fbf7f1)]/75 via-[color:var(--beige-lightest-hex,#f6ede3)]/45 to-transparent" />
                            </div>
                        )}

                        {/* Fallback bg when no image */}
                        {!categoryImage && (
                            <div className="absolute inset-0 bg-gradient-to-r from-[color:var(--beige-pearl-hex,#fbf7f1)] via-[color:var(--beige-lightest-hex,#f6ede3)] to-[color:var(--beige-light-hex,#e8d9ca)]" />
                        )}

                        {/* Content */}
                        <div className="relative z-10 flex items-center justify-between p-5 sm:p-7">
                            <div className="flex items-center gap-4">
                                {category.iconUrl && (
                                    <div className="p-3 rounded-xl bg-[color:var(--beige-pearl-hex,#fbf7f1)]/80 backdrop-blur-md group-hover:bg-[color:var(--beige-lightest-hex,#f6ede3)] transition-all duration-300 shadow-[0_8px_20px_rgba(123,90,65,0.18)] border border-[color:var(--beige-medium-hex,#ddcab7)]/60">
                                        <Image
                                            src={category.iconUrl}
                                            alt=""
                                            className="w-7 h-7 object-contain"
                                            width={28}
                                            height={28}
                                        />
                                    </div>
                                )}
                                <div className="text-left">
                                    <h3 className="text-xl sm:text-2xl md:text-3xl font-semibold text-[color:var(--beige-ebony-hex,#3e2f25)] tracking-tight">
                                        {t(`proceduresDetailed.categories.${category.key}.title`, {
                                            defaultValue: category.name,
                                        })}
                                    </h3>
                                    <p className="text-[color:var(--beige-dark-hex,#6f5542)] text-sm mt-0.5 hidden sm:block">
                                        {totalItems} {totalItems === 1 ? 'zabieg' : 'zabiegów'}
                                    </p>
                                </div>
                            </div>

                            <div className="flex items-center gap-3">
                                <motion.div
                                    animate={{ rotate: isExpanded ? 180 : 0 }}
                                    transition={{ duration: 0.3, ease: 'easeInOut' }}
                                    className="p-2 rounded-full bg-[color:var(--beige-pearl-hex,#fbf7f1)]/80 backdrop-blur-sm group-hover:bg-[color:var(--beige-lightest-hex,#f6ede3)] transition-all duration-300 border border-[color:var(--beige-medium-hex,#ddcab7)]/65"
                                >
                                    <ChevronDown className="w-5 h-5 text-[color:var(--beige-ebony-hex,#3e2f25)]" />
                                </motion.div>
                            </div>
                        </div>

                        {/* Shimmer */}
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
                                    <p className="text-base text-[color:var(--beige-dark-hex,#6f5542)] leading-relaxed px-1 max-w-3xl">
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
    const selectedCategory = useMemo(
        () => expandedCategory.find((key) => categories.some((category) => category.key === key)) || '',
        [expandedCategory, categories]
    );

    const handleCategorySelect = (categoryKey: string) => {
        if (!categoryKey) return;
        if (!expandedCategory.includes(categoryKey)) {
            onCategoryToggle(categoryKey);
        }

        if (typeof document !== 'undefined') {
            const section = document.getElementById(categoryKey);
            section?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
    };

    return (
        <div className="space-y-5">
            <div className="rounded-2xl border border-[color:var(--beige-medium-hex,#ddcab7)]/70 bg-gradient-to-br from-[color:var(--beige-pearl-hex,#fbf7f1)] via-[color:var(--beige-lightest-hex,#f6ede3)] to-[color:var(--beige-light-hex,#e8d9ca)] p-4 sm:p-5 shadow-[0_18px_40px_rgba(131,97,70,0.14)]">
                <label
                    htmlFor="procedure-category-select"
                    className="block text-xs sm:text-sm font-medium tracking-[0.14em] uppercase text-[color:var(--beige-dark-hex,#6f5542)]/90 mb-2"
                >
                    Wybierz kategorię zabiegów
                </label>
                <div className="relative">
                    <select
                        id="procedure-category-select"
                        value={selectedCategory}
                        onChange={(e) => handleCategorySelect(e.target.value)}
                        className="w-full appearance-none rounded-xl border border-[color:var(--beige-medium-hex,#ddcab7)] bg-[color:var(--beige-pearl-hex,#fbf7f1)] px-4 py-3 pr-10 text-sm sm:text-base font-medium text-[color:var(--beige-ebony-hex,#3e2f25)] transition-all duration-300 focus:outline-none focus:ring-2 focus:ring-[color:var(--beige-richest-hex,#cea277)]/40 focus:border-[color:var(--beige-richest-hex,#cea277)] hover:border-[color:var(--beige-rich-hex,#d6b79a)] hover:shadow-[0_10px_25px_rgba(131,97,70,0.14)]"
                    >
                        <option value="">Wybierz kategorię...</option>
                        {categories.map((category) => (
                            <option key={category.key} value={category.key}>
                                {category.name}
                            </option>
                        ))}
                    </select>
                    <ChevronDown className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[color:var(--beige-dark-hex,#6f5542)]" />
                </div>
            </div>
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
