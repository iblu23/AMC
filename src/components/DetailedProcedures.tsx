import { useState, useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { ChevronDown, Sparkles, Shield, HeartPulse, Stethoscope, Bone } from 'lucide-react';
import { ProcedureModal } from './ProcedureModal';

interface ProcedureItem {
    key: string;
    image?: string;
}

interface Subcategory {
    key: string;
    items: ProcedureItem[];
}

interface Category {
    key: string;
    icon: JSX.Element;
    subcategories?: Subcategory[];
    items?: ProcedureItem[];
}

const DetailedProcedures = () => {
    const { t } = useTranslation();
    const [selectedProcedure, setSelectedProcedure] = useState<{
        title: string;
        description: string;
        longDescription?: string;
        image?: string;
    } | null>(null);

    const [expandedCategory, setExpandedCategory] = useState<string[]>([]); // Support multiple expanded categories
    const [expandedSubcategory, setExpandedSubcategory] = useState<string[]>([]); // Start with all subcategories collapsed
    const scrollPositionRef = useRef<number>(0);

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

    const handleProcedureClick = (
        e: React.MouseEvent,
        categoryKey: string,
        subCategoryKey: string | null,
        itemKey: string
    ) => {
        e.stopPropagation();

        const baseKey = subCategoryKey
            ? `proceduresDetailed.categories.${categoryKey}.subcategories.${subCategoryKey}.items.${itemKey}`
            : `proceduresDetailed.categories.${categoryKey}.items.${itemKey}`;

        const title = t(`${baseKey}.name`);
        const description = t(`${baseKey}.desc`);
        const longDescription = t(`${baseKey}.longDescription`, { defaultValue: '' });

        setSelectedProcedure({
            title,
            description,
            longDescription: longDescription || undefined,
            image: t(`${baseKey}.image`, { defaultValue: '' }) || undefined,
        });
    };

    const handleCategoryToggle = (categoryKey: string) => {
        scrollPositionRef.current = window.scrollY;

        // Toggle the clicked category without affecting others
        if (expandedCategory.includes(categoryKey)) {
            setExpandedCategory(expandedCategory.filter((key) => key !== categoryKey));
        } else {
            setExpandedCategory([...expandedCategory, categoryKey]);
        }

        requestAnimationFrame(() => {
            window.scrollTo({ top: scrollPositionRef.current, behavior: 'auto' });
        });
    };

    const handleSubcategoryToggle = (subcategoryKey: string) => {
        scrollPositionRef.current = window.scrollY;

        if (expandedSubcategory.includes(subcategoryKey)) {
            setExpandedSubcategory(expandedSubcategory.filter((key) => key !== subcategoryKey));
        } else {
            setExpandedSubcategory([...expandedSubcategory, subcategoryKey]);
        }

        requestAnimationFrame(() => {
            window.scrollTo({ top: scrollPositionRef.current, behavior: 'auto' });
        });
    };

    const categories: Category[] = [
        {
            key: 'plasticSurgery',
            icon: <Sparkles className="text-purple-500" size={28} />,
            subcategories: [
                {
                    key: 'face',
                    items: [
                        { key: 'silhouette', image: '/images/procedures/face_v.png' },
                        { key: 'upperEyels', image: '/images/procedures/face_v.png' },
                        { key: 'lowerEyels', image: '/images/procedures/face_v.png' },
                        { key: 'nose', image: '/images/procedures/face_v.png' },
                        { key: 'lips', image: '/images/procedures/face_v.png' },
                        { key: 'ears', image: '/images/procedures/face_v.png' },
                        { key: 'facelift', image: '/images/procedures/facelifting.webp' },
                    ],
                },
                {
                    key: 'breasts',
                    items: [
                        { key: 'lift', image: '/images/procedures/breasts_v.png' },
                        {
                            key: 'augmentation',
                            image: '/procedures/examination-female-breast-by-mammologist_151013-145.webp',
                        },
                    ],
                },
                {
                    key: 'body',
                    items: [
                        { key: 'abdomen', image: '/images/procedures/body_v.png' },
                        { key: 'thighs', image: '/images/procedures/body_v.png' },
                        { key: 'arms', image: '/images/procedures/body_v.png' },
                    ],
                },
            ],
        },
        {
            key: 'generalSurgery',
            icon: <Shield className="text-blue-500" size={28} />,
            items: [
                { key: 'inguinal', image: '/images/procedures/general.png' },
                { key: 'umbilical', image: '/images/procedures/general.png' },
            ],
        },
        {
            key: 'aestheticMedicine',
            icon: <HeartPulse className="text-rose-500" size={28} />,
            items: [
                { key: 'hyaluronic', image: '/images/procedures/aesthetic.png' },
                { key: 'cellular', image: '/images/procedures/aesthetic.png' },
            ],
        },
        {
            key: 'laryngology',
            icon: <Stethoscope className="text-teal-500" size={28} />,
            items: [
                { key: 'throatExam', image: '/images/procedures/laryngology.png' },
                { key: 'voiceTherapy', image: '/images/procedures/laryngology.png' },
            ],
        },
        {
            key: 'orthopedics',
            icon: <Bone className="text-amber-500" size={28} />,
            items: [
                { key: 'jointPain', image: '/images/procedures/orthopedics.png' },
                { key: 'sportsInjury', image: '/images/procedures/orthopedics.png' },
            ],
        },
    ];

    return (
        <section className="py-6 bg-background overflow-hidden">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <motion.div
                    initial={{ opacity: 0, x: -20 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.6 }}
                    className="security-pillar-card px-8 sm:px-10 py-8 rounded-3xl text-center mx-auto bg-white dark:bg-[#201526] border border-primary/10 ring-1 ring-primary/10 shadow-lg shadow-primary/10 mb-16"
                >
                    <h2 className="text-3xl lg:text-4xl font-black text-transparent bg-clip-text bg-gradient-to-r from-primary to-accent leading-tight py-2">
                        {t('proceduresDetailed.title')}
                    </h2>
                </motion.div>

                <div className="space-y-6">
                    {categories.map((category) => (
                        <motion.div
                            id={category.key}
                            key={category.key}
                            initial={{ opacity: 0, y: 20 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            viewport={{ once: true, margin: '-50px' }}
                            className="scroll-mt-24"
                        >
                            {/* Category Header - Accordion Trigger */}
                            <button
                                onClick={() => handleCategoryToggle(category.key)}
                                className="w-full group"
                                aria-expanded={expandedCategory.includes(category.key)}
                            >
                                <div className="flex items-center justify-between p-6 bg-white dark:bg-[#201526] rounded-2xl border border-primary/10 hover:border-primary/30 transition-all duration-300 shadow-sm hover:shadow-md">
                                    <div className="flex items-center gap-4">
                                        <div className="p-3 rounded-xl bg-primary/10 group-hover:bg-primary/20 transition-colors">
                                            {category.icon}
                                        </div>
                                        <h3 className="text-2xl md:text-3xl font-normal text-slate-900 dark:text-white uppercase tracking-wide">
                                            {t(
                                                `proceduresDetailed.categories.${category.key}.title`
                                            )}
                                        </h3>
                                    </div>
                                    <motion.div
                                        animate={{
                                            rotate: expandedCategory.includes(category.key)
                                                ? 180
                                                : 0,
                                        }}
                                        transition={{ duration: 0.3, ease: 'easeInOut' }}
                                    >
                                        <ChevronDown className="w-6 h-6 text-primary" />
                                    </motion.div>
                                </div>
                            </button>

                            {/* Category Content - Accordion Panel */}
                            <AnimatePresence initial={false}>
                                {expandedCategory.includes(category.key) && (
                                    <motion.div
                                        initial={{ height: 0, opacity: 0 }}
                                        animate={{ height: 'auto', opacity: 1 }}
                                        exit={{ height: 0, opacity: 0 }}
                                        transition={{ duration: 0.4, ease: [0.4, 0, 0.2, 1] }}
                                        className="overflow-hidden"
                                    >
                                        <div className="pt-6 pb-2">
                                            <p className="text-lg text-slate-700 dark:text-slate-300 mb-6 px-2">
                                                {t(
                                                    `proceduresDetailed.categories.${category.key}.description`
                                                )}
                                            </p>

                                            {/* Subcategories - Always Start Expanded but Can Toggle */}
                                            {category.subcategories ? (
                                                <div className="space-y-6">
                                                    {category.subcategories.map((sub) => (
                                                        <div key={sub.key}>
                                                            {/* Subcategory Header - Clickable */}
                                                            <button
                                                                onClick={() =>
                                                                    handleSubcategoryToggle(sub.key)
                                                                }
                                                                className="w-full text-left group/sub"
                                                            >
                                                                <div className="flex items-center justify-between p-4 bg-gradient-to-r from-primary/5 to-transparent rounded-xl hover:from-primary/10 transition-all duration-300">
                                                                    <h4 className="text-xl font-normal text-primary uppercase tracking-widest">
                                                                        {t(
                                                                            `proceduresDetailed.categories.${category.key}.subcategories.${sub.key}.title`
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
                                                                        transition={{
                                                                            duration: 0.3,
                                                                        }}
                                                                    >
                                                                        <ChevronDown className="w-5 h-5 text-primary" />
                                                                    </motion.div>
                                                                </div>
                                                            </button>

                                                            {/* Subcategory Content - Grid Layout */}
                                                            <AnimatePresence initial={false}>
                                                                {expandedSubcategory.includes(
                                                                    sub.key
                                                                ) && (
                                                                    <motion.div
                                                                        initial={{
                                                                            height: 0,
                                                                            opacity: 0,
                                                                        }}
                                                                        animate={{
                                                                            height: 'auto',
                                                                            opacity: 1,
                                                                        }}
                                                                        exit={{
                                                                            height: 0,
                                                                            opacity: 0,
                                                                        }}
                                                                        transition={{
                                                                            duration: 0.4,
                                                                            ease: [0.4, 0, 0.2, 1],
                                                                        }}
                                                                        className="overflow-hidden"
                                                                    >
                                                                        <div className="pt-4">
                                                                            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
                                                                                {sub.items.map(
                                                                                    (item) => (
                                                                                        <motion.div
                                                                                            key={
                                                                                                item.key
                                                                                            }
                                                                                            whileHover={{
                                                                                                scale: 1.05,
                                                                                                zIndex: 10,
                                                                                            }}
                                                                                            transition={{
                                                                                                type: 'spring',
                                                                                                stiffness: 400,
                                                                                                damping: 25,
                                                                                            }}
                                                                                            onClick={(
                                                                                                e
                                                                                            ) =>
                                                                                                handleProcedureClick(
                                                                                                    e,
                                                                                                    category.key,
                                                                                                    sub.key,
                                                                                                    item.key
                                                                                                )
                                                                                            }
                                                                                            className="group/grid relative aspect-square rounded-xl overflow-hidden cursor-pointer border border-primary/10 hover:border-primary/30 transition-all duration-300"
                                                                                        >
                                                                                            <img
                                                                                                src={
                                                                                                    item.image ||
                                                                                                    '/images/procedures/default.png'
                                                                                                }
                                                                                                alt={t(
                                                                                                    `proceduresDetailed.categories.${category.key}.subcategories.${sub.key}.items.${item.key}.name`
                                                                                                )}
                                                                                                className="w-full h-full object-cover transition-transform duration-500 group-hover/grid:scale-110"
                                                                                            />
                                                                                            <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/30 to-transparent opacity-60 group-hover/grid:opacity-90 transition-opacity duration-300" />
                                                                                            <div className="absolute bottom-0 left-0 right-0 p-3 text-white">
                                                                                                <p className="text-sm font-normal line-clamp-2">
                                                                                                    {t(
                                                                                                        `proceduresDetailed.categories.${category.key}.subcategories.${sub.key}.items.${item.key}.name`
                                                                                                    )}
                                                                                                </p>
                                                                                            </div>
                                                                                        </motion.div>
                                                                                    )
                                                                                )}
                                                                            </div>
                                                                        </div>
                                                                    </motion.div>
                                                                )}
                                                            </AnimatePresence>
                                                        </div>
                                                    ))}
                                                </div>
                                            ) : (
                                                /* Categories without subcategories - Direct items */
                                                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
                                                    {category.items?.map((item) => (
                                                        <motion.div
                                                            key={item.key}
                                                            whileHover={{ scale: 1.05, zIndex: 10 }}
                                                            transition={{
                                                                type: 'spring',
                                                                stiffness: 400,
                                                                damping: 25,
                                                            }}
                                                            onClick={(e) =>
                                                                handleProcedureClick(
                                                                    e,
                                                                    category.key,
                                                                    null,
                                                                    item.key
                                                                )
                                                            }
                                                            className="group/grid relative aspect-square rounded-xl overflow-hidden cursor-pointer border border-primary/10 hover:border-primary/30 transition-all duration-300"
                                                        >
                                                            <img
                                                                src={
                                                                    item.image ||
                                                                    '/images/procedures/default.png'
                                                                }
                                                                alt={t(
                                                                    `proceduresDetailed.categories.${category.key}.items.${item.key}.name`
                                                                )}
                                                                className="w-full h-full object-cover transition-transform duration-500 group-hover/grid:scale-110"
                                                            />
                                                            <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/30 to-transparent opacity-60 group-hover/grid:opacity-90 transition-opacity duration-300" />
                                                            <div className="absolute bottom-0 left-0 right-0 p-3 text-white">
                                                                <p className="text-sm font-normal line-clamp-2">
                                                                    {t(
                                                                        `proceduresDetailed.categories.${category.key}.items.${item.key}.name`
                                                                    )}
                                                                </p>
                                                            </div>
                                                        </motion.div>
                                                    ))}
                                                </div>
                                            )}
                                        </div>
                                    </motion.div>
                                )}
                            </AnimatePresence>
                        </motion.div>
                    ))}
                </div>
            </div>

            <ProcedureModal
                selectedItem={selectedProcedure}
                onClose={() => setSelectedProcedure(null)}
            />
        </section>
    );
};

export default DetailedProcedures;
