'use client';

import { useEffect, memo, useState, useCallback, useMemo } from 'react';
import { usePathname } from 'next/navigation';
import { motion } from 'framer-motion';
import { useTranslations } from 'next-intl';
import { ProcedureModal } from './ProcedureModal';
import { useProcedureFiltering } from '@/hooks/useProcedureFiltering';
import ProcedureFilters from './ProcedureFilters';
import ProcedureCategoryMenu from './ProcedureCategoryMenu';
import { adminApi, type Procedure } from '@/services/adminApi';
import SectionIntroBackground from './SectionIntroBackground';
import { GlassPanel } from './shared/GlassPanel';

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
    const t = useTranslations();
    const locale = 'pl'; /* TODO: useLocale() */
    const currentLang = (locale || locale || 'pl').split('-')[0];
    const [categories, setCategories] = useState<ProcedureCategoryView[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [activeCategory, setActiveCategory] = useState<string | null>(null);

    const {
        selectedProcedure,
        setSelectedProcedure,
        expandedCategory,
        expandedSubcategory,
        handleCategoryToggle,
        handleSubcategoryToggle,
        setExpandedCategory,
    } = useProcedureFiltering();

    const pathname = usePathname();
    const hash = typeof window !== "undefined" ? window.location.hash : "";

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
            'Chirurgia Plastyczna': { iconName: 'cosmetic-surgery', iconColor: 'text-primary' },
            'Chirurgia Ogólna': { iconName: 'general-surgery', iconColor: 'text-blue-500' },
            'Medycyna Estetyczna': { iconName: 'aesthetic-medicine', iconColor: 'text-rose-500' },
            Laryngologia: { iconName: 'laryngology', iconColor: 'text-teal-500' },
            Ortopedia: { iconName: 'orthopedics', iconColor: 'text-amber-500' },
            'Ginekologia Estetyczna': {
                iconName: 'aesthetic-gynecology',
                iconColor: 'text-pink-500',
            },
        };

        procedures.forEach((procedure) => {
            const categoryKey = procedure.category || 'Inne';
            const subcategoryKey = procedure.subcategory;

            // Skip konsultacje category
            if (categoryKey.toLowerCase() === 'konsultacje') {
                return;
            }

            if (!categoryMap.has(categoryKey)) {
                const iconConfig = iconMap[categoryKey] || {
                    iconName: 'cosmetic-surgery',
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

    const availableCategories = useMemo(
        () => categories.map((cat) => cat.key).filter((key) => key !== 'konsultacje'),
        [categories]
    );

    const procedureCounts = useMemo(() => {
        const counts: Record<string, number> = {};
        categories.forEach((cat) => {
            const directItems = cat.items?.length || 0;
            const subItems =
                cat.subcategories?.reduce((sum, sub) => sum + sub.items.length, 0) || 0;
            counts[cat.key] = directItems + subItems;
        });
        return counts;
    }, [categories]);

    const handleCategorySelect = useCallback(
        (categoryKey: string) => {
            setActiveCategory((prev) => (prev === categoryKey ? null : categoryKey));

            setExpandedCategory((prev: string[]) => {
                if (prev.includes(categoryKey)) {
                    return prev.filter((k: string) => k !== categoryKey);
                }
                return [categoryKey];
            });

            setTimeout(() => {
                const element = document.getElementById(categoryKey);
                if (element) {
                    const offset = 100;
                    const top = element.getBoundingClientRect().top + window.scrollY - offset;
                    window.scrollTo({ top, behavior: 'smooth' });
                }
            }, 100);
        },
        [setExpandedCategory]
    );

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
                        <GlassPanel
                            className="max-w-4xl mx-auto"
                            showDecorations={false}
                            hoverScale={1.01}
                            hoverY={-2}
                        >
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
                        </GlassPanel>
                    </div>
                </section>

                {/* Category Menu */}
                <div data-bp="procedure-category-menu">
                    <ProcedureCategoryMenu
                        availableCategories={availableCategories}
                        procedureCounts={procedureCounts}
                        activeCategory={activeCategory}
                        onCategorySelect={handleCategorySelect}
                    />
                </div>

                {/* Procedure Listings */}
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
