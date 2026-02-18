import { useEffect, memo, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { ProcedureModal } from './ProcedureModal';
import { useProcedureFiltering } from '../hooks/useProcedureFiltering';
import ProcedureFilters from './ProcedureFilters';
import { adminApi, type Procedure } from '../services/adminApi';
import SectionIntroBackground from './SectionIntroBackground';

type ProcedureCategoryView = {
    key: string;
    name: string;
    iconName: string;
    iconColor: string;
    subcategories?: ProcedureSubcategoryView[];
    items?: ProcedureItemView[];
};

type ProcedureSubcategoryView = {
    key: string;
    name: string;
    items: ProcedureItemView[];
};

type ProcedureItemView = {
    key: string;
    image?: string;
    name?: string;
    description?: string;
    price?: number;
    duration?: number;
    requirements?: string;
};

const DetailedProcedures = memo(() => {
    const { t, i18n } = useTranslation();
    const currentLang = (i18n.resolvedLanguage || i18n.language || 'pl').split('-')[0];
    const [categories, setCategories] = useState<ProcedureCategoryView[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const {
        selectedProcedure,
        setSelectedProcedure,
        expandedCategory,
        expandedSubcategory,
        handleCategoryToggle,
        handleSubcategoryToggle,
        setExpandedCategory,
    } = useProcedureFiltering();

    const { hash } = useLocation();

    useEffect(() => {
        if (hash) {
            setTimeout(() => {
                const element = document.getElementById(hash.replace('#', ''));
                if (element) {
                    element.scrollIntoView({ behavior: 'smooth' });
                }
            }, 100);
        }
    }, [hash]);

    useEffect(() => {
        loadProcedures();
    }, [currentLang]);

    const loadProcedures = async () => {
        try {
            setLoading(true);
            const response = await adminApi.getProcedures({ activeOnly: true, lang: currentLang });

            if (response.data) {
                const formattedCategories = formatProceduresToCategories(response.data);
                setCategories(formattedCategories);

                // Expand all categories by default so procedures are visible
                const categoryKeys = formattedCategories.map((cat) => cat.key);
                setExpandedCategory(categoryKeys);
            }
        } catch (err) {
            console.error('Failed to load procedures:', err);
            setError('Nie udało się załadować zabiegów. Spróbuj ponownie później.');
        } finally {
            setLoading(false);
        }
    };

    const formatProceduresToCategories = (procedures: Procedure[]): ProcedureCategoryView[] => {
        const categoryMap = new Map<string, ProcedureCategoryView>();
        const iconMap: Record<string, { iconName: string; iconColor: string }> = {
            'Chirurgia Plastyczna': { iconName: 'Sparkles', iconColor: 'text-primary' },
            'Chirurgia Ogólna': { iconName: 'Shield', iconColor: 'text-blue-500' },
            'Medycyna Estetyczna': { iconName: 'HeartPulse', iconColor: 'text-rose-500' },
            Laryngologia: { iconName: 'Stethoscope', iconColor: 'text-teal-500' },
            Ortopedia: { iconName: 'Bone', iconColor: 'text-amber-500' },
            'Ginekologia Estetyczna': { iconName: 'Users', iconColor: 'text-pink-500' },
        };

        procedures.forEach((procedure) => {
            const categoryKey = procedure.category || 'Inne';
            const subcategoryKey = procedure.subcategory;

            if (!categoryMap.has(categoryKey)) {
                const iconConfig = iconMap[categoryKey] || {
                    iconName: 'Sparkles',
                    iconColor: 'text-gray-500',
                };
                categoryMap.set(categoryKey, {
                    key: categoryKey.toLowerCase().replace(/\s+/g, '-'),
                    name: categoryKey,
                    iconName: iconConfig.iconName,
                    iconColor: iconConfig.iconColor,
                    subcategories: [],
                    items: [],
                });
            }

            const category = categoryMap.get(categoryKey)!;

            const item: ProcedureItemView = {
                key: procedure.slug,
                image: procedure.image_url || '/images/procedures/default.png',
                name: procedure.name,
                description: procedure.description,
                price: procedure.price,
                duration: procedure.duration_minutes,
                requirements: procedure.requirements,
            };

            if (subcategoryKey) {
                let subcategory = category.subcategories?.find((s) => s.name === subcategoryKey);
                if (!subcategory) {
                    subcategory = {
                        key: subcategoryKey.toLowerCase().replace(/\s+/g, '-'),
                        name: subcategoryKey,
                        items: [],
                    };
                    category.subcategories!.push(subcategory);
                }
                subcategory.items.push(item);
            } else {
                category.items!.push(item);
            }
        });

        return Array.from(categoryMap.values());
    };

    const handleProcedureClickWithData = async (
        e: React.MouseEvent,
        categoryKey: string,
        subCategoryKey: string | null,
        itemKey: string
    ) => {
        e.stopPropagation();

        let procedureSummary: ProcedureItemView | undefined;
        const category = categories.find((c) => c.key === categoryKey);

        if (category) {
            if (subCategoryKey) {
                const subcategory = category.subcategories?.find((s) => s.key === subCategoryKey);
                procedureSummary = subcategory?.items.find((i) => i.key === itemKey);
            } else {
                procedureSummary = category.items?.find((i) => i.key === itemKey);
            }
        }

        if (procedureSummary?.key) {
            try {
                // Fetch full procedure details including staff and steps
                const response = await adminApi.getProcedure(procedureSummary.key);
                if (response.data) {
                    const fullProcedure = response.data;
                    setSelectedProcedure({
                        title: fullProcedure.name,
                        description: fullProcedure.description || '',
                        longDescription: undefined,
                        image: fullProcedure.image_url || procedureSummary.image,
                        price: fullProcedure.price,
                        duration: fullProcedure.duration_minutes,
                        requirements: fullProcedure.requirements,
                        subcategory: fullProcedure.subcategory,
                        assignedStaff: fullProcedure.assigned_staff,
                        steps: fullProcedure.steps,
                    });
                }
            } catch (err) {
                console.error('Failed to fetch full procedure details:', err);
                // Fallback to summary data if fetch fails
                setSelectedProcedure({
                    title: procedureSummary.name || '',
                    description: procedureSummary.description || '',
                    image: procedureSummary.image,
                    price: procedureSummary.price,
                    duration: procedureSummary.duration,
                    requirements: procedureSummary.requirements,
                });
            }
        }
    };

    if (loading) {
        return (
            <section className="py-6 overflow-hidden bg-transparent">
                <div className="max-w-[1600px] mx-auto px-4 sm:px-12 lg:px-20 xl:px-32">
                    <div className="flex justify-center py-12">
                        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                    </div>
                </div>
            </section>
        );
    }

    if (error) {
        return (
            <section className="py-6 overflow-hidden bg-transparent">
                <div className="max-w-[1600px] mx-auto px-4 sm:px-12 lg:px-20 xl:px-32">
                    <div className="text-center py-12 text-red-500">
                        <p>{error}</p>
                        <button
                            onClick={loadProcedures}
                            className="mt-4 px-4 py-2 bg-primary text-white rounded-lg"
                        >
                            Spróbuj ponownie
                        </button>
                    </div>
                </div>
            </section>
        );
    }

    if (categories.length === 0) {
        return (
            <section className="py-6 overflow-hidden bg-transparent">
                <div className="max-w-[1600px] mx-auto px-4 sm:px-12 lg:px-20 xl:px-32">
                    <div className="text-center py-12 text-gray-500">
                        <p>Brak dostępnych zabiegów.</p>
                    </div>
                </div>
            </section>
        );
    }

    return (
        <section className="py-6 overflow-hidden bg-transparent">
            <div className="max-w-[1600px] mx-auto px-4 sm:px-12 lg:px-20 xl:px-32">
                <section
                    data-bp="procedures-intro"
                    className="relative pt-12 pb-16 overflow-visible bg-transparent"
                >
                    <SectionIntroBackground pageKey="procedures" />
                    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 text-center relative z-10">
                        <motion.div
                            className="relative group w-full"
                            initial={{ opacity: 0, y: 30 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            viewport={{ once: true }}
                            transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
                            whileHover={{
                                scale: 1.01,
                                y: -2,
                                transition: { duration: 0.3, ease: 'easeOut' },
                            }}
                        >
                            {/* Layer 0: Beige glow (behind purple) */}
                            <div
                                className="absolute -inset-6 rounded-[2.5rem] blur-3xl group-hover:blur-[3.5rem] transition-all duration-700"
                                style={{
                                    background:
                                        'linear-gradient(135deg, var(--beige-iris-hex, #ede8f5) 0%, var(--beige-cashmere-hex, #f0e8ef) 50%, var(--beige-richest-hex, #cea277) 100%)',
                                    opacity: '0.18',
                                }}
                            />

                            {/* Layer 1: Glow effect */}
                            <div
                                className="absolute -inset-1 rounded-[1.25rem] blur-lg group-hover:blur-xl transition-all duration-300"
                                style={{
                                    background:
                                        'linear-gradient(135deg, var(--glow-color-1-hex) 0%, var(--glow-color-2-hex) 100%)',
                                    opacity: 'var(--glow-opacity, 0.35)',
                                }}
                            />

                            {/* Layer 2: Gradient border */}
                            <div className="absolute -inset-[1px] bg-gradient-to-r from-primary to-accent dark:from-accent dark:to-primary rounded-[1.25rem] opacity-30 group-hover:opacity-60 group-hover:shadow-2xl transition-all duration-300" />

                            {/* Layer 3: Main panel */}
                            <div className="relative overflow-hidden rounded-[1.25rem] bg-gradient-medical shadow-xl border border-primary/10 group-hover:shadow-2xl transition-all duration-300">
                                <div className="relative z-10 flex flex-col items-center justify-center p-3 md:p-4">
                                    {/* Layer 4: Outer Glass Panel (Hero Icon Panel Style) */}
                                    <div className="relative rounded-[2rem] bg-white/30 dark:bg-white/5 backdrop-blur-md shadow-xl border border-white/20 p-2 w-full">
                                        {/* Layer 5: Inner Glass Panel */}
                                        <div className="w-full rounded-[1.5rem] bg-white/40 dark:bg-black/20 backdrop-blur-sm p-8 transition-all duration-300 overflow-hidden">
                                            <div className="relative z-10 space-y-3">
                                                {/* Top decorative line */}
                                                <motion.div
                                                    className="h-[2px] w-20 mx-auto"
                                                    style={{
                                                        background:
                                                            'linear-gradient(90deg, transparent 0%, var(--line-color-1-hex) 30%, var(--line-color-2-hex) 70%, transparent 100%)',
                                                    }}
                                                    initial={{ width: 0, opacity: 0 }}
                                                    whileInView={{ width: 80, opacity: 1 }}
                                                    viewport={{ once: true }}
                                                    transition={{ duration: 0.8, delay: 0.2 }}
                                                />

                                                <motion.h1 className="font-script text-2xl sm:text-3xl md:text-4xl font-semibold tracking-tight leading-tight text-center group-hover:scale-[1.02] transition-transform duration-300">
                                                    <span
                                                        dangerouslySetInnerHTML={{
                                                            __html: t('proceduresDetailed.title'),
                                                        }}
                                                        className="text-black font-black drop-shadow-sm group-hover:drop-shadow-md transition-all duration-300"
                                                    />
                                                </motion.h1>

                                                <motion.p className="text-sm sm:text-base md:text-lg max-w-2xl mx-auto leading-relaxed text-center">
                                                    <span className="text-black font-bold drop-shadow-sm">
                                                        {t('proceduresDetailed.subtitle')}
                                                    </span>
                                                </motion.p>

                                                {/* Bottom decorative line */}
                                                <motion.div
                                                    className="h-[2px] w-20 mx-auto"
                                                    style={{
                                                        background:
                                                            'linear-gradient(90deg, transparent 0%, var(--line-color-2-hex) 30%, var(--line-color-1-hex) 70%, transparent 100%)',
                                                    }}
                                                    initial={{ width: 0, opacity: 0 }}
                                                    whileInView={{ width: 80, opacity: 1 }}
                                                    viewport={{ once: true }}
                                                    transition={{ duration: 0.8, delay: 0.3 }}
                                                />
                                            </div>

                                            {/* Shimmer effect inside panel */}
                                            <motion.div
                                                className="absolute inset-0 pointer-events-none"
                                                style={{
                                                    background:
                                                        'linear-gradient(105deg, transparent 40%, rgba(255,255,255,0.15) 50%, transparent 60%)',
                                                }}
                                                initial={{ x: '-100%' }}
                                                whileInView={{ x: '200%' }}
                                                viewport={{ once: true }}
                                                transition={{
                                                    duration: 1.5,
                                                    delay: 0.5,
                                                    ease: 'easeInOut',
                                                }}
                                            />
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </motion.div>
                    </div>
                </section>

                <div data-bp="procedure-filters">
                    <ProcedureFilters
                        categories={categories}
                        expandedCategory={expandedCategory}
                        expandedSubcategory={expandedSubcategory}
                        onCategoryToggle={handleCategoryToggle}
                        onSubcategoryToggle={handleSubcategoryToggle}
                        onProcedureClick={handleProcedureClickWithData}
                    />
                </div>
            </div>

            <ProcedureModal
                selectedItem={selectedProcedure}
                onClose={() => setSelectedProcedure(null)}
            />
        </section>
    );
});

DetailedProcedures.displayName = 'DetailedProcedures';

export default DetailedProcedures;
