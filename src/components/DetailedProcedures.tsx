import { useEffect, memo, useState, useCallback, useMemo } from 'react';
import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import Image from 'next/image';
import { ProcedureModal } from './ProcedureModal';
import { useProcedureFiltering } from '../hooks/useProcedureFiltering';
import ProcedureFilters from './ProcedureFilters';
import ProcedureCategoryMenu from './ProcedureCategoryMenu';
import {
    adminApi,
    type Procedure,
    type ProcedureCategory as DbProcedureCategory,
} from '../services/adminApi';
import SectionIntroBackground from './SectionIntroBackground';

type ProcedureCategoryView = {
    key: string;
    name: string;
    iconUrl?: string;
    backgroundImageUrl?: string;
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

const normalizeCategoryName = (name: string | null | undefined): string => {
    if (!name) return 'Inne';
    const trimmed = name.trim();
    if (!trimmed) return 'Inne';

    const lower = trimmed.toLowerCase();

    // Normalize legacy English category into canonical Polish category name
    if (lower === 'plastic surgery') {
        return 'Chirurgia plastyczna';
    }

    return trimmed;
};

const DetailedProcedures = memo(() => {
    const { t, i18n } = useTranslation();
    const currentLang = (i18n.resolvedLanguage || i18n.language || 'pl').split('-')[0];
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

    const hash = typeof window !== 'undefined' ? window.location.hash : '';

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
            const [proceduresRes, dbCategoriesRes] = await Promise.all([
                adminApi.getProcedures({ activeOnly: true, lang: currentLang }),
                adminApi.getProcedureCategories(true),
            ]);

            const procedures = proceduresRes.data || [];
            const dbCats = dbCategoriesRes.data || [];

            if (procedures.length > 0) {
                const formattedCategories = formatProceduresToCategories(procedures, dbCats);
                setCategories(formattedCategories);
            } else {
                setCategories([]);
            }
        } catch (err) {
            console.error('Failed to load procedures:', err);
            setError('Nie udało się załadować zabiegów. Spróbuj ponownie później.');
        } finally {
            setLoading(false);
        }
    };

    const formatProceduresToCategories = (
        procedures: Procedure[],
        dbCats: DbProcedureCategory[]
    ): ProcedureCategoryView[] => {
        const categoryMap = new Map<string, ProcedureCategoryView>();
        const dbByName = new Map<string, DbProcedureCategory>();
        dbCats.forEach((c) => dbByName.set(c.name, c));

        procedures.forEach((procedure) => {
            const categoryName = normalizeCategoryName(procedure.category);
            const subcategoryKey = procedure.subcategory;

            // Skip konsultacje category
            if (categoryName.toLowerCase() === 'konsultacje') {
                return;
            }

            if (!categoryMap.has(categoryName)) {
                const dbCategory = dbByName.get(categoryName);
                const slug = dbCategory?.slug || categoryName.toLowerCase().replace(/\s+/g, '-');

                categoryMap.set(categoryName, {
                    key: slug,
                    name: categoryName,
                    iconUrl: dbCategory?.icon_url,
                    backgroundImageUrl: dbCategory?.background_image_url,
                    subcategories: [],
                    items: [],
                });
            }

            const category = categoryMap.get(categoryName)!;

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

    const visibleCategories = useMemo(
        () => categories.filter((cat) => cat.key !== 'konsultacje'),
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
                // Fetch full procedure details including staff and steps, respecting current language
                const response = await adminApi.getProcedure(procedureSummary.key, currentLang);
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
                        {/* Outer ambient glow */}
                        <div className="relative max-w-4xl mx-auto">
                            {/* Layer 0: Deep ambient glow */}
                            <div
                                className="absolute -inset-8 rounded-[3rem] blur-3xl"
                                style={{
                                    background:
                                        'radial-gradient(ellipse at center, rgba(139, 92, 246, 0.15) 0%, rgba(139, 92, 246, 0.05) 40%, transparent 70%)',
                                }}
                            />

                            {/* Layer 1: Secondary warmth glow */}
                            <div
                                className="absolute -inset-4 rounded-[2.5rem] blur-2xl"
                                style={{
                                    background:
                                        'radial-gradient(ellipse at 30% 20%, rgba(206, 162, 119, 0.12) 0%, transparent 50%)',
                                }}
                            />

                            {/* Main Glass Panel Container */}
                            <motion.div
                                className="relative group"
                                initial={{ opacity: 0, y: 40 }}
                                whileInView={{ opacity: 1, y: 0 }}
                                viewport={{ once: true }}
                                transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
                            >
                                {/* Glass panel frame with gradient border */}
                                <div className="relative rounded-[2rem] overflow-hidden">
                                    {/* Gradient border effect */}
                                    <div className="absolute inset-0 rounded-[2rem] p-px">
                                        <div
                                            className="w-full h-full rounded-[2rem]"
                                            style={{
                                                background:
                                                    'linear-gradient(135deg, rgba(255,255,255,0.4) 0%, rgba(255,255,255,0.1) 50%, rgba(206, 162, 119, 0.3) 100%)',
                                            }}
                                        />
                                    </div>

                                    {/* Glass background layers */}
                                    <div
                                        className="relative rounded-[2rem] bg-gradient-to-br from-white/40 via-white/25 to-white/35 dark:from-white/10 dark:via-white/5 dark:to-white/15 backdrop-blur-xl"
                                        style={{
                                            boxShadow:
                                                '0 8px 32px rgba(0,0,0,0.08), inset 0 1px 0 rgba(255,255,255,0.3)',
                                        }}
                                    >
                                        {/* Subtle inner glow */}
                                        <div
                                            className="absolute inset-0 rounded-[2rem] pointer-events-none"
                                            style={{
                                                background:
                                                    'radial-gradient(ellipse at 50% 0%, rgba(255,255,255,0.2) 0%, transparent 60%)',
                                            }}
                                        />

                                        {/* Content */}
                                        <div className="relative z-10 px-6 py-10 md:px-12 md:py-14">
                                            {/* Top decorative element - logo */}
                                            <motion.div
                                                className="flex justify-center mb-8"
                                                initial={{ opacity: 0, scale: 0.8 }}
                                                whileInView={{ opacity: 1, scale: 1 }}
                                                viewport={{ once: true }}
                                                transition={{ duration: 0.6, delay: 0.2 }}
                                            >
                                                <div className="relative w-32 h-32 md:w-40 md:h-40">
                                                    <Image
                                                        src="/icons/listlogo.png"
                                                        alt="Art Medical Center"
                                                        fill
                                                        className="object-contain"
                                                        sizes="(max-width: 768px) 128px, 160px"
                                                    />
                                                    {/* Subtle glow behind logo */}
                                                    <div
                                                        className="absolute inset-0 -z-10 w-full h-full rounded-full blur-2xl"
                                                        style={{
                                                            background:
                                                                'radial-gradient(circle, rgba(139, 92, 246, 0.15) 0%, transparent 70%)',
                                                        }}
                                                    />
                                                </div>
                                            </motion.div>

                                            {/* Main title - elegant typography */}
                                            <motion.h1
                                                className="font-script text-3xl sm:text-4xl md:text-5xl font-semibold tracking-tight leading-[1.25] text-center mb-8"
                                                initial={{ opacity: 0, y: 25 }}
                                                whileInView={{ opacity: 1, y: 0 }}
                                                viewport={{ once: true }}
                                                transition={{ duration: 0.7, delay: 0.4 }}
                                            >
                                                <span className="text-foreground">
                                                    <span
                                                        dangerouslySetInnerHTML={{
                                                            __html: t('proceduresDetailed.title'),
                                                        }}
                                                    />
                                                </span>
                                            </motion.h1>

                                            {/* Decorative line with gradient */}
                                            <motion.div
                                                className="flex justify-center mb-8"
                                                initial={{ opacity: 0, scaleX: 0 }}
                                                whileInView={{ opacity: 1, scaleX: 1 }}
                                                viewport={{ once: true }}
                                                transition={{ duration: 0.8, delay: 0.5 }}
                                            >
                                                <div className="h-px w-24 relative overflow-hidden">
                                                    <div
                                                        className="absolute inset-0"
                                                        style={{
                                                            background:
                                                                'linear-gradient(90deg, transparent 0%, rgba(139, 92, 246, 0.5) 30%, rgba(206, 162, 119, 0.5) 70%, transparent 100%)',
                                                        }}
                                                    />
                                                </div>
                                            </motion.div>

                                            {/* Subtitle - elegant typography */}
                                            <motion.p
                                                className="text-sm sm:text-base md:text-lg max-w-2xl mx-auto leading-relaxed text-center"
                                                initial={{ opacity: 0, y: 20 }}
                                                whileInView={{ opacity: 1, y: 0 }}
                                                viewport={{ once: true }}
                                                transition={{ duration: 0.7, delay: 0.6 }}
                                            >
                                                <span className="text-foreground/85">
                                                    {t('proceduresDetailed.subtitle')}
                                                </span>
                                            </motion.p>

                                            {/* Bottom decorative element */}
                                            <motion.div
                                                className="flex justify-center mt-10"
                                                initial={{ opacity: 0 }}
                                                whileInView={{ opacity: 1 }}
                                                viewport={{ once: true }}
                                                transition={{ duration: 0.6, delay: 0.7 }}
                                            >
                                                <div className="flex items-center gap-3">
                                                    <div className="h-px w-8 bg-gradient-to-r from-transparent to-primary/30" />
                                                    <div className="w-1.5 h-1.5 rounded-full bg-primary/40" />
                                                    <div className="h-px w-8 bg-gradient-to-l from-transparent to-primary/30" />
                                                </div>
                                            </motion.div>
                                        </div>
                                    </div>
                                </div>
                            </motion.div>
                        </div>
                    </div>
                </section>

                {/* Category Menu */}
                <div data-bp="procedure-category-menu">
                    <ProcedureCategoryMenu
                        categories={visibleCategories.map((cat) => ({
                            key: cat.key,
                            name: cat.name,
                            iconUrl: cat.iconUrl,
                            backgroundImageUrl: cat.backgroundImageUrl,
                        }))}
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
