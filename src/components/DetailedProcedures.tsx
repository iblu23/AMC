import { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { ChevronRight, Sparkles, Shield, HeartPulse } from 'lucide-react';
import { ProcedureModal } from './ProcedureModal';

const DetailedProcedures = () => {
    const { t } = useTranslation();
    const [selectedProcedure, setSelectedProcedure] = useState<{
        title: string;
        description: string;
        longDescription?: string;
        image?: string;
    } | null>(null);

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

    // Map specific procedures to images
    const procedureImages: Record<string, string> = {
        facelift: '/images/procedures/facelifting.webp'
    };

    const handleProcedureClick = (e: React.MouseEvent, categoryKey: string, subCategoryKey: string | null, itemKey: string) => {
        // Scroll the clicked element to center
        e.currentTarget.scrollIntoView({ block: 'center', behavior: 'smooth' });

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
            image: procedureImages[itemKey]
        });
    };

    const categories = [
        {
            key: 'plasticSurgery',
            icon: <Sparkles className="text-purple-500" size={32} />,
            isStack: true, // Flag for stacked layout
            images: [
                '/images/procedures/face_v.png',
                '/images/procedures/breasts_v.png',
                '/images/procedures/body_v.png',
                '/procedures/examination-female-breast-by-mammologist_151013-145.webp'
            ],
            subcategories: [
                {
                    key: 'face',
                    items: ['silhouette', 'upperEyels', 'lowerEyels', 'nose', 'lips', 'ears', 'facelift']
                },
                {
                    key: 'breasts',
                    items: ['lift', 'augmentation']
                },
                {
                    key: 'body',
                    items: ['abdomen', 'thighs', 'arms']
                }
            ]
        },
        {
            key: 'generalSurgery',
            icon: <Shield className="text-blue-500" size={32} />,
            image: '/images/procedures/general.png',
            items: ['inguinal', 'umbilical']
        },
        {
            key: 'aestheticMedicine',
            icon: <HeartPulse className="text-rose-500" size={32} />,
            image: '/images/procedures/aesthetic.png',
            items: ['hyaluronic', 'cellular']
        }
    ];

    return (
        <section className="py-24 bg-background overflow-hidden">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="text-center mb-20">
                    <motion.h2
                        initial={{ opacity: 0, y: 20 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true }}
                        className="text-4xl md:text-6xl font-black text-slate-900 dark:text-white mb-6"
                    >
                        {t('proceduresDetailed.title')}
                    </motion.h2>
                    <div className="h-1.5 w-32 bg-primary mx-auto rounded-full" />
                </div>

                <div className="space-y-32">
                    {categories.map((category, catIdx) => (
                        <div id={category.key} key={category.key} className="relative scroll-mt-40">
                            <motion.div
                                initial={{ opacity: 0, x: catIdx % 2 === 0 ? -30 : 30 }}
                                whileInView={{ opacity: 1, x: 0 }}
                                viewport={{ once: true, margin: "-100px" }}
                                className={`flex flex-col lg:flex-row gap-12 ${category.isStack ? 'items-start' : 'items-center'}`}
                            >
                                <div className={`w-full ${category.isStack ? 'lg:w-5/12' : 'lg:w-1/2'} ${catIdx % 2 === 1 ? 'lg:order-2' : ''}`}>
                                    {/* Conditional rendering for stacked images (Plastic Surgery) vs Single Image */}
                                    {category.isStack ? (
                                        <div className="flex flex-col gap-4">
                                            {category.images?.map((img, idx) => (
                                                <div key={idx} className="relative group">
                                                    <div className={`absolute -inset-4 bg-primary/5 rounded-[2.5rem] opacity-0 group-hover:opacity-100 transition-all duration-500 ${idx === 1 ? 'delay-100' : ''}`} />
                                                    <img
                                                        src={img}
                                                        alt={`${category.key} ${idx + 1}`}
                                                        className="relative rounded-[2rem] w-full object-cover h-[240px] lg:h-[280px] border border-primary/10"
                                                    />
                                                </div>
                                            ))}
                                        </div>
                                    ) : (
                                        // Standard Single Image Layout
                                        <div className="relative group">
                                            <div className="absolute -inset-4 bg-primary/5 rounded-[3rem] opacity-50" />
                                            <img
                                                src={category.image}
                                                alt={t(`proceduresDetailed.categories.${category.key}.title`)}
                                                className="relative rounded-[2.5rem] w-full aspect-[4/3] object-cover border border-primary/10"
                                            />
                                        </div>
                                    )}
                                </div>

                                <div className={`w-full ${category.isStack ? 'lg:w-7/12 sticky top-32' : 'lg:w-1/2'} space-y-3`}>
                                    <div className="flex items-center gap-4 text-primary">
                                        <div className="p-3 rounded-2xl bg-primary/10">
                                            {category.icon}
                                        </div>
                                        <h3 className="text-3xl md:text-4xl font-bold text-slate-900 dark:text-white subpixel-antialiased uppercase tracking-wide">
                                            {t(`proceduresDetailed.categories.${category.key}.title`)}
                                        </h3>
                                    </div>
                                    <p className="text-xl text-slate-700 dark:text-slate-300 subpixel-antialiased">
                                        {t(`proceduresDetailed.categories.${category.key}.description`)}
                                    </p>

                                    {category.subcategories ? (
                                        <div className="space-y-4">
                                            {category.subcategories.map((sub) => (
                                                <div key={sub.key} className="space-y-2">
                                                    <h4 className="text-xl font-bold text-primary uppercase tracking-widest pl-4 border-l-4 border-primary">
                                                        {t(`proceduresDetailed.categories.${category.key}.subcategories.${sub.key}.title`)}
                                                    </h4>
                                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                                        {sub.items.map((item) => (
                                                            <motion.div
                                                                key={item}
                                                                onClick={(e) => handleProcedureClick(e, category.key, sub.key, item)}
                                                                whileHover={{ scale: 1.05, zIndex: 10 }}
                                                                transition={{ type: "spring", stiffness: 600, damping: 20 }}
                                                                className="group relative bg-white dark:bg-[#201526] p-6 rounded-2xl border border-primary/10 ring-2 ring-primary/5 group-hover:ring-primary/30 transition-all duration-300 cursor-pointer"
                                                            >
                                                                <div className="flex justify-between items-start mb-2">
                                                                    <h5 className="font-bold text-slate-900 dark:text-white group-hover:text-primary transition-colors subpixel-antialiased">
                                                                        {t(`proceduresDetailed.categories.${category.key}.subcategories.${sub.key}.items.${item}.name`)}
                                                                    </h5>
                                                                    <ChevronRight className="w-5 h-5 text-primary opacity-0 group-hover:opacity-100 transition-all -translate-x-2 group-hover:translate-x-0" />
                                                                </div>
                                                                <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                                                                    {t(`proceduresDetailed.categories.${category.key}.subcategories.${sub.key}.items.${item}.desc`)}
                                                                </p>
                                                                <div className="absolute inset-0 rounded-2xl bg-gradient-to-br from-primary/5 via-transparent to-primary/10 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none" />
                                                            </motion.div>
                                                        ))}
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    ) : (
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                            {category.items?.map((item) => (
                                                <motion.div
                                                    key={item}
                                                    onClick={(e) => handleProcedureClick(e, category.key, null, item)}
                                                    whileHover={{ scale: 1.05, zIndex: 10 }}
                                                    transition={{ type: "spring", stiffness: 600, damping: 20 }}
                                                    className="group relative bg-white dark:bg-[#201526] p-6 rounded-2xl border border-primary/10 ring-2 ring-primary/5 group-hover:ring-primary/30 transition-all duration-300 cursor-pointer"
                                                >
                                                    <div className="flex justify-between items-start mb-2">
                                                        <h5 className="font-bold text-slate-900 dark:text-white group-hover:text-primary transition-colors subpixel-antialiased">
                                                            {t(`proceduresDetailed.categories.${category.key}.items.${item}.name`)}
                                                        </h5>
                                                        <ChevronRight className="w-5 h-5 text-primary opacity-0 group-hover:opacity-100 transition-all -translate-x-2 group-hover:translate-x-0" />
                                                    </div>
                                                    <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                                                        {t(`proceduresDetailed.categories.${category.key}.items.${item}.desc`)}
                                                    </p>
                                                    <div className="absolute inset-0 rounded-2xl bg-gradient-to-br from-primary/5 via-transparent to-primary/10 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none" />
                                                </motion.div>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            </motion.div>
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
};

export default DetailedProcedures;
