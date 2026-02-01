import { useState, useEffect, useRef, useMemo, useCallback, memo } from 'react';
import { useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { ChevronDown, Sparkles, Shield, HeartPulse, Stethoscope, Bone, Users } from 'lucide-react';
import { ProcedureModal } from './ProcedureModal';

interface SelectedProcedure {
    title: string;
    description: string;
    longDescription?: string;
    image?: string;
}

const DetailedProcedures = memo(() => {
    const { t } = useTranslation();
    const [selectedProcedure, setSelectedProcedure] = useState<SelectedProcedure | null>(null);

    const [expandedCategory, setExpandedCategory] = useState<string[]>([]);
    const [expandedSubcategory, setExpandedSubcategory] = useState<string[]>([]);
    const scrollPositionRef = useRef(0);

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

    const handleProcedureClick = useCallback(
        (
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
        },
        [t]
    );

    const handleCategoryToggle = useCallback((categoryKey: string) => {
        scrollPositionRef.current = window.scrollY;

        setExpandedCategory((prev) => {
            if (prev.includes(categoryKey)) {
                return prev.filter((key) => key !== categoryKey);
            }
            return [...prev, categoryKey];
        });

        requestAnimationFrame(() => {
            window.scrollTo({ top: scrollPositionRef.current, behavior: 'auto' });
        });
    }, []);

    const handleSubcategoryToggle = useCallback((subcategoryKey: string) => {
        scrollPositionRef.current = window.scrollY;

        setExpandedSubcategory((prev) => {
            if (prev.includes(subcategoryKey)) {
                return prev.filter((key) => key !== subcategoryKey);
            }
            return [...prev, subcategoryKey];
        });

        requestAnimationFrame(() => {
            window.scrollTo({ top: scrollPositionRef.current, behavior: 'auto' });
        });
    }, []);

    const categories = useMemo(
        () => [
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
            {
                key: 'aestheticGynecology',
                icon: <Users className="text-pink-500" size={28} />,
                items: [
                    { key: 'rejuvenation', image: '/images/procedures/aesthetic.png' },
                    { key: 'labiaplasty', image: '/images/procedures/aesthetic.png' },
                ],
            },
        ],
        []
    );

    return (
        <section className="py-6 overflow-hidden">
            <div className="max-w-[1600px] mx-auto px-4 sm:px-12 lg:px-20 xl:px-32">
                {/* Intro & Mission Section */}
                <section className="relative pt-12 pb-16 overflow-visible">
                    {/* Background Decorations - Copied from Hero */}
                    <div className="absolute top-0 left-0 w-full h-full pointer-events-none">
                        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-primary/10 blur-[120px] rounded-full animate-pulse" />
                        <div
                            className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-[#d7c1e4]/20 blur-[120px] rounded-full animate-pulse"
                            style={{ animationDelay: '2s' }}
                        />
                    </div>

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
                            {/* Layer 1: Glow effect */}
                            <div className="absolute -inset-1 bg-gradient-to-r from-primary/20 via-[#9b7fb2]/20 to-accent/20 rounded-[1.25rem] blur-lg opacity-75 group-hover:opacity-100 group-hover:blur-xl transition-all duration-300" />

                            {/* Layer 2: Gradient border */}
                            <div className="absolute -inset-[1px] bg-gradient-to-r from-primary via-[#9b7fb2] to-accent dark:from-[#e2d5ec] dark:via-[#b395ca] dark:to-accent rounded-[1.25rem] opacity-30 group-hover:opacity-60 group-hover:shadow-2xl transition-all duration-300" />

                            {/* Layer 3: Main panel */}
                            <div className="relative overflow-hidden rounded-[1.25rem] bg-gradient-medical shadow-xl border border-primary/10 group-hover:shadow-2xl transition-all duration-300">
                                <div className="relative z-10 flex flex-col items-center justify-center p-3 md:p-4">
                                    {/* Layer 4: Interior Glass Panel */}
                                    <div className="w-full rounded-[1rem] border border-white/40 dark:border-white/10 bg-white/40 dark:bg-slate-900/40 p-4 sm:p-5 backdrop-blur-xl shadow-xl group-hover:bg-white/50 dark:group-hover:bg-slate-900/50 transition-all duration-300 overflow-hidden">
                                        <div className="relative z-10 space-y-3">
                                            {/* Top decorative line */}
                                            <motion.div
                                                className="h-[2px] w-20 mx-auto"
                                                style={{
                                                    background:
                                                        'linear-gradient(90deg, transparent, #6e6185, #b395ca, #6e6185, transparent)',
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
                                                    className="text-gradient drop-shadow-sm group-hover:drop-shadow-md transition-all duration-300"
                                                />
                                            </motion.h1>

                                            <motion.p className="text-sm sm:text-base md:text-lg max-w-2xl mx-auto leading-relaxed subpixel-antialiased text-center">
                                                <span className="text-slate-800 dark:text-slate-200 drop-shadow-sm font-medium">
                                                    {t('proceduresDetailed.subtitle')}
                                                </span>
                                            </motion.p>

                                            {/* Bottom decorative line */}
                                            <motion.div
                                                className="h-[2px] w-20 mx-auto"
                                                style={{
                                                    background:
                                                        'linear-gradient(90deg, transparent, #b395ca, #6e6185, #b395ca, transparent)',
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
                        </motion.div>
                    </div>
                </section>

                <div className="space-y-6">
                    {categories.map((category) => (
                        <div id={category.key} key={category.key} className="scroll-mt-24">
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
                                                                <div className="flex items-center justify-between p-4 bg-gradient-to-l from-primary/5 to-transparent rounded-xl hover:from-primary/10 transition-all duration-300">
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
                                                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
                                                    {category.items.map((item) => (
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
                        </div>
                    ))}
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
