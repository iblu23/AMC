import { memo, useRef } from 'react';
import type { LucideIcon } from 'lucide-react';
import { motion, AnimatePresence, useInView } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import {
    Bone,
    ChevronDown,
    ClipboardList,
    Ear,
    HeartPulse,
    Sparkles,
    Stethoscope,
    Syringe,
    Wand2,
} from './icons';
import ProcedureCard from './ProcedureCard';
import SmartImage from '@/components/images/SmartImage';
import { getProcedureCategoryMatchKey } from '@/lib/procedureCategoryVisuals';
import {
    resolveProcedureCategoryDescription,
    resolveProcedureCategoryTitle,
    resolveProcedureSubcategoryTitle,
} from '@/lib/procedureTaxonomyI18n';
import { resolveMediaUrl } from '@/utils/mediaUrl';

const procedureAndCategoryNameFontFamily =
    "var(--font-josefin-sans), 'Josefin Sans', 'Proxima Nova', var(--font-body), sans-serif";

interface ProcedureCategory {
    key: string;
    name: string;
    canonicalName?: string;
    iconUrl?: string;
    backgroundImageUrl?: string;
    subcategories?: ProcedureSubcategoryView[];
    items?: ProcedureItemView[];
}

interface ProcedureSubcategoryView {
    key: string;
    name: string;
    canonicalName?: string;
    items: ProcedureItemView[];
}

interface ProcedureItemView {
    key: string;
    image?: string;
    name?: string;
    description?: string;
    duration?: number;
    price?: number;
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
    onPrefetchData?: (slug: string) => void;
}

const LEGACY_ICON_URLS = new Set(['/inne-icon.png']);

const CATEGORY_ICON_BY_MATCH_KEY: Readonly<Record<string, LucideIcon>> = {
    'chirurgia plastyczna': Sparkles,
    'plastic surgery': Sparkles,
    'chirurgia estetyczna': Wand2,
    'cosmetic surgery': Wand2,
    'medycyna estetyczna': Syringe,
    'aesthetic medicine': Syringe,
    'ginekologia estetyczna': HeartPulse,
    'aesthetic gynecology': HeartPulse,
    'chirurgia ogolna': Stethoscope,
    'general surgery': Stethoscope,
    ortopedia: Bone,
    orthopedics: Bone,
    laryngologia: Ear,
    laryngology: Ear,
    konsultacje: ClipboardList,
    consultations: ClipboardList,
    inne: ClipboardList,
    other: ClipboardList,
};

const isLegacyIconUrl = (iconUrl: string | undefined): boolean => {
    if (!iconUrl) return false;
    // Only treat as legacy if it's a root-relative /icons/ path (not if /icons/ appears in R2 URL)
    const isRootRelativeIcons = iconUrl.startsWith('/icons/') && !iconUrl.startsWith('//');
    return isRootRelativeIcons || LEGACY_ICON_URLS.has(iconUrl);
};

const getCategoryIcon = (category: Pick<ProcedureCategory, 'key' | 'name'>): LucideIcon => {
    const matchKey = getProcedureCategoryMatchKey(category.name);
    return (
        CATEGORY_ICON_BY_MATCH_KEY[matchKey] ||
        CATEGORY_ICON_BY_MATCH_KEY[category.key] ||
        ClipboardList
    );
};

const CategoryIcon = ({ category }: { category: ProcedureCategory }) => {
    // iconUrl is already resolved by DetailedProcedures.tsx formatProceduresToCategories
    // Just check if it's valid and not a legacy icon
    const hasCustomIcon = Boolean(category.iconUrl && !isLegacyIconUrl(category.iconUrl));
    const customIconUrl = hasCustomIcon ? category.iconUrl : null;
    const Icon = getCategoryIcon(category);

    return (
        <div
            className="p-2.5 sm:p-3 rounded-xl bg-[color:var(--beige-pearl-hex,#fbf7f1)]/80 backdrop-blur-md group-hover:bg-[color:var(--beige-lightest-hex,#f6ede3)] transition-all duration-300 shadow-[0_8px_20px_rgba(123,90,65,0.18)] border border-[color:var(--beige-medium-hex,#ddcab7)]/60"
            data-has-icon={hasCustomIcon}
            data-icon-url={customIconUrl || 'none'}
        >
            {customIconUrl ? (
                <SmartImage
                    src={customIconUrl}
                    alt=""
                    decorative
                    className="w-7 h-7 object-contain"
                    width={28}
                    height={28}
                    sizes="28px"
                    criticalVisual
                />
            ) : (
                <Icon
                    aria-hidden="true"
                    className="w-7 h-7 text-[color:var(--beige-ebony-hex,#3e2f25)]"
                    strokeWidth={1.8}
                />
            )}
        </div>
    );
};

const SubcategorySection = memo(
    ({
        sub,
        categoryKey,
        isExpanded,
        onToggle,
        onProcedureClick,
        onPrefetchData,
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
        onPrefetchData?: (slug: string) => void;
    }) => {
        const { t } = useTranslation();

        return (
            <div className="group/sub-section">
                {(() => {
                    return null;
                })()}
                <button
                    onClick={onToggle}
                    className="w-full text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--beige-richest-hex,#cea277)]/55 focus-visible:ring-offset-2 focus-visible:ring-offset-[rgba(255,253,250,0.75)] dark:focus-visible:ring-offset-[rgba(30,18,25,0.75)] rounded-2xl"
                    aria-expanded={isExpanded}
                >
                    <div className="grid grid-cols-[1fr_auto] items-center gap-3 rounded-2xl border border-[color:var(--beige-medium-hex,#ddcab7)]/70 bg-[color:var(--beige-lightest-hex,#f6ede3)]/76 backdrop-blur-[10px] px-3.5 py-3 sm:px-5 sm:py-4 transition-all duration-300 hover:border-[color:var(--beige-rich-hex,#d6b79a)] hover:bg-[color:var(--beige-pearl-hex,#fbf7f1)]/88 shadow-[0_10px_24px_rgba(133,96,68,0.08),inset_0_1px_0_rgba(255,255,255,0.42)] hover:shadow-[0_14px_32px_rgba(133,96,68,0.12)]">
                            <div className="min-w-0 flex items-center gap-2.5 sm:gap-3">
                                            <div className="w-1.5 h-7 sm:h-8 rounded-full bg-gradient-to-b from-[color:var(--beige-richest-hex,#cea277)] to-[color:var(--beige-rich-hex,#d6b79a)]" />
                                            <h4
                                                className="truncate text-lg sm:text-xl lg:text-[1.375rem] font-medium text-[color:var(--beige-ebony-hex,#3e2f25)] tracking-tight"
                                                style={{ fontFamily: procedureAndCategoryNameFontFamily }}
                                            >
                                                {resolveProcedureSubcategoryTitle(
                                                    t,
                                                    [sub.canonicalName, sub.name, sub.key, categoryKey],
                                                    sub.name
                                                )}
                                            </h4>
                                        </div>
                        <div className="flex items-center justify-center">
                            <motion.div
                                animate={{ rotate: isExpanded ? 180 : 0 }}
                                transition={{ duration: 0.3, ease: [0.4, 0, 0.2, 1] }}
                                className="p-1.5 sm:p-2 rounded-full bg-[color:var(--beige-medium-hex,#ddcab7)]/42 group-hover/sub-section:bg-[color:var(--beige-rich-hex,#d6b79a)]/50 transition-colors"
                            >
                                <ChevronDown className="w-4 h-4 sm:w-4.5 sm:h-4.5 text-[color:var(--beige-ebony-hex,#3e2f25)]" />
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
                            <div className="pt-3 sm:pt-4 pb-2">
                                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-3 sm:gap-3.5">
                                    {sub.items.map((item, idx) => (
                                        <ProcedureCard
                                            key={item.key}
                                            categoryKey={categoryKey}
                                            subCategoryKey={sub.key}
                                            itemKey={item.key}
                                            name={item.name}
                                            image={item.image}
                                            description={item.description}
                                            duration={item.duration}
                                            price={item.price}
                                            index={idx}
                                            onClick={onProcedureClick}
                                            onPrefetchData={onPrefetchData}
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
        onPrefetchData,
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
        onPrefetchData?: (slug: string) => void;
        index: number;
    }) => {
        const { t } = useTranslation();
        const sectionRef = useRef<HTMLDivElement>(null);
        const isInView = useInView(sectionRef, { once: true, amount: 0.1 });
        const categoryImage = category.backgroundImageUrl
            ? resolveMediaUrl(category.backgroundImageUrl)
            : undefined;
        const categoryAccent =
            'from-[color:var(--beige-pearl-hex,#fbf7f1)]/90 via-[color:var(--beige-light-hex,#e8d9ca)]/70 to-[color:var(--beige-rich-hex,#d6b79a)]/60';
        const categoryTitle = resolveProcedureCategoryTitle(
            t,
            [category.canonicalName, category.name, category.key],
            category.name
        );
        const categoryDescription = resolveProcedureCategoryDescription(t, [
            category.canonicalName,
            category.name,
            category.key,
        ]);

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
                    className="w-full group focus:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--beige-richest-hex,#cea277)]/55 focus-visible:ring-offset-2 focus-visible:ring-offset-[rgba(255,253,250,0.75)] dark:focus-visible:ring-offset-[rgba(30,18,25,0.75)] rounded-2xl"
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
                                <SmartImage
                                    src={categoryImage}
                                    alt=""
                                    decorative
                                    fill
                                    wrapperClassName="absolute inset-0"
                                    sizes="(max-width: 640px) 100vw, 1200px"
                                    blurSeed={category.key}
                                    className={`
                                    w-full h-full object-cover transition-all duration-700
                                    ${isExpanded ? 'scale-105 brightness-[1.02]' : 'scale-100 group-hover:scale-105 brightness-[0.96] group-hover:brightness-[1.04]'}
                                `}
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
                        <div className="relative z-10 flex items-center justify-between gap-3 p-4 sm:p-6">
                            <div className="min-w-0 flex items-center gap-3 sm:gap-4">
                                <CategoryIcon category={category} />
                                <div className="min-w-0 text-left">
                                    <h3
                                        className="truncate text-xl sm:text-[1.625rem] md:text-[2rem] font-semibold text-[color:var(--beige-ebony-hex,#3e2f25)] tracking-tight"
                                        style={{ fontFamily: procedureAndCategoryNameFontFamily }}
                                    >
                                        {categoryTitle}
                                    </h3>
                                    <p className="text-[color:var(--beige-dark-hex,#6f5542)] text-sm sm:text-base mt-0.5">
                                        {categoryDescription}
                                    </p>
                                </div>
                            </div>

                            <div className="shrink-0 flex items-center gap-2 sm:gap-3">
                                <motion.div
                                    animate={{ rotate: isExpanded ? 180 : 0 }}
                                    transition={{ duration: 0.3, ease: 'easeInOut' }}
                                    className="p-1.5 sm:p-2 rounded-full bg-[color:var(--beige-pearl-hex,#fbf7f1)]/80 backdrop-blur-sm group-hover:bg-[color:var(--beige-lightest-hex,#f6ede3)] transition-all duration-300 border border-[color:var(--beige-medium-hex,#ddcab7)]/65"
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
                            <div className="pt-4 sm:pt-5 pb-4 space-y-4 sm:space-y-5">
                                {/* Category description */}
                                {categoryDescription && (
                                    <p className="text-base text-[color:var(--beige-dark-hex,#6f5542)] leading-relaxed px-1 max-w-3xl">
                                        {categoryDescription}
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
                                                onPrefetchData={onPrefetchData}
                                            />
                                        ))}
                                    </div>
                                ) : (
                                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-3 sm:gap-3.5">
                                        {category.items?.map((item, idx) => (
                                            <ProcedureCard
                                                key={item.key}
                                                categoryKey={category.key}
                                                subCategoryKey={null}
                                                itemKey={item.key}
                                                name={item.name}
                                                image={item.image}
                                                description={item.description}
                                                duration={item.duration}
                                                price={item.price}
                                                index={idx}
                                                onClick={onProcedureClick}
                                                onPrefetchData={onPrefetchData}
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
    onPrefetchData,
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
                    onPrefetchData={onPrefetchData}
                    index={index}
                />
            ))}
        </div>
    );
};

export default ProcedureFilters;
