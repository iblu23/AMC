import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Calendar, ArrowRight, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';

const News = () => {
    const { t } = useTranslation();
    const [selectedItem, setSelectedItem] = useState<any>(null);

    const newsItems = [
        {
            key: 'item1',
            date: "25 Nov 2019",
            image: "/news/basic_1502_pl-5845.jpg"
        },
        {
            key: 'item4',
            date: "16 Nov 2019",
            image: "https://images.unsplash.com/photo-1576091160550-217358c7db11?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80"
        },
        {
            key: 'item2',
            date: "13 Nov 2019",
            image: "https://images.unsplash.com/photo-1551076805-e1869033e561?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80"
        },
        {
            key: 'item5',
            date: "2019",
            image: "https://images.unsplash.com/photo-1579684385127-1ef15d508118?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80"
        },
        {
            key: 'item3',
            date: "04 Nov 2018",
            image: "https://images.unsplash.com/photo-1563884394073-441616c68a41?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80"
        },
        {
            key: 'item6',
            date: "2018",
            image: "https://images.unsplash.com/photo-1666214280557-f1b50201579f?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80"
        },
        {
            key: 'item7',
            date: "04 Oct 2018",
            image: "https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80"
        },
        {
            key: 'item8',
            date: "24 May 2018",
            image: "https://images.unsplash.com/photo-1516549655169-df83a0774514?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80"
        },
        {
            key: 'item9',
            date: "26 Apr 2018",
            image: "https://images.unsplash.com/photo-1559839734-2b71f1536783?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80"
        },
        {
            key: 'item10',
            date: "21 Mar 2018",
            image: "https://images.unsplash.com/photo-1559839734-2b71f1536783?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80"
        },
        {
            key: 'item11',
            date: "16 Mar 2018",
            image: "https://images.unsplash.com/photo-1551076805-e1869033e561?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80"
        },
        {
            key: 'item12',
            date: "07 Mar 2018",
            image: "https://images.unsplash.com/photo-1576091160550-217358c7db11?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80"
        },
        {
            key: 'item13',
            date: "11 Oct 2017",
            image: "https://images.unsplash.com/photo-1579684385127-1ef15d508118?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80"
        },
        {
            key: 'item14',
            date: "06 Oct 2017",
            image: "https://images.unsplash.com/photo-1581056771107-2475963df23b?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80"
        }
    ].sort((a, b) => {
        const dateA = new Date(a.date.length === 4 ? `01 Jan ${a.date}` : a.date).getTime();
        const dateB = new Date(b.date.length === 4 ? `01 Jan ${b.date}` : b.date).getTime();
        return dateB - dateA;
    }).slice(0, 3); // Display only top 3 on homepage

    return (
        <section id="aktualnosci" className="py-6 bg-background text-primary">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="flex flex-col md:flex-row justify-between items-end mb-12 gap-6">
                    <div>
                        <motion.h2
                            initial={{ opacity: 0, y: 20 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            viewport={{ once: true }}
                            className="text-4xl md:text-5xl font-bold mb-4"
                        >
                            {t('news.title')}
                        </motion.h2>
                        <div className="h-1 w-20 bg-gradient-purple rounded-full" />
                    </div>
                    <motion.a
                        href="/aktualnosci"
                        initial={{ opacity: 0, x: 20 }}
                        whileInView={{ opacity: 1, x: 0 }}
                        viewport={{ once: true }}
                        className="text-primary hover:text-primary/80 flex items-center gap-2 transition-colors font-bold uppercase tracking-wider text-sm"
                    >
                        {t('news.seeAll')} <ArrowRight size={20} />
                    </motion.a>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                    {newsItems.map((item, index) => (
                        <motion.div
                            key={index}
                            onClick={() => setSelectedItem(item)}
                            initial={{ opacity: 0, y: 30 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            viewport={{ once: true }}
                            transition={{ delay: index * 0.1 }}
                            className="group cursor-pointer block bg-card rounded-3xl shadow-lg border border-primary/10 hover:border-primary/30 transition-colors"
                        >
                            <div className="relative overflow-hidden rounded-3xl aspect-[4/3] mb-6">
                                <img
                                    src={item.image}
                                    alt={t(`news.items.${item.key}.title`)}
                                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                                />
                                <div className="absolute inset-0 bg-gradient-to-t from-background to-transparent opacity-60" />
                                <div className="absolute bottom-4 left-4 flex items-center gap-2 text-xs font-semibold bg-primary/40 backdrop-blur-md px-3 py-1 rounded-full border border-white/20">
                                    <Calendar size={12} className="text-primary" />
                                    {item.date}
                                </div>
                            </div>
                            <h3 className="px-6 text-xl font-bold mb-3 group-hover:text-primary transition-colors">
                                {t(`news.items.${item.key}.title`)}
                            </h3>
                            <p className="px-6 text-[#5a4565] text-sm leading-relaxed mb-4">
                                {t(`news.items.${item.key}.excerpt`)}
                            </p>
                            <span className="px-6 pb-6 text-sm font-medium text-primary flex items-center gap-2 opacity-0 -translate-x-2 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-300">
                                {t('news.readMore')} <ArrowRight size={16} />
                            </span>
                        </motion.div>
                    ))}
                </div>

                <AnimatePresence>
                    {selectedItem && (
                        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6 bg-black/60 backdrop-blur-sm">
                            <motion.div
                                initial={{ opacity: 0, scale: 0.9, y: 20 }}
                                animate={{ opacity: 1, scale: 1, y: 0 }}
                                exit={{ opacity: 0, scale: 0.9, y: 20 }}
                                className="relative w-full max-w-4xl max-h-[90vh] overflow-y-auto bg-background rounded-[2.5rem] shadow-2xl"
                            >
                                <button
                                    onClick={() => setSelectedItem(null)}
                                    className="absolute top-6 right-6 z-10 p-2 rounded-full bg-white/10 hover:bg-white/20 backdrop-blur-md border border-white/20 text-primary transition-colors"
                                >
                                    <X size={24} />
                                </button>

                                <div className="flex flex-col">
                                    <div className="relative h-64 sm:h-80 md:h-96 rounded-t-[2.5rem] overflow-hidden">
                                        <img
                                            src={selectedItem.image}
                                            alt={t(`news.items.${selectedItem.key}.title`)}
                                            className="w-full h-full object-cover"
                                        />
                                        <div className="absolute inset-0 bg-gradient-to-t from-background/20 to-transparent" />
                                    </div>
                                    <div className="p-6 sm:p-8 md:p-10">
                                        <div className="flex items-center gap-2 text-xs font-bold text-primary uppercase tracking-widest mb-6">
                                            <Calendar size={14} />
                                            {selectedItem.date}
                                        </div>
                                        <h2 className="text-3xl font-black mb-6 leading-tight">
                                            {t(`news.items.${selectedItem.key}.title`)}
                                        </h2>
                                        <div className="prose prose-slate dark:prose-invert max-w-none">
                                            <p className="text-lg text-[#5a4565] leading-relaxed">
                                                {t(`news.items.${selectedItem.key}.excerpt`)}
                                            </p>
                                            <div className="mt-8 pt-8 border-t border-primary/10">
                                                <p className="text-slate-600 dark:text-slate-400">
                                                    {/* Placeholder for more content if needed, but using current strings for now */}
                                                    {t(`news.items.${selectedItem.key}.excerpt`)}
                                                </p>
                                            </div>
                                        </div>
                                        <button
                                            onClick={() => setSelectedItem(null)}
                                            className="mt-10 w-full md:w-auto px-8 py-4 bg-primary text-white rounded-full font-bold text-sm hover:scale-105 transition-transform shadow-lg shadow-primary/20"
                                        >
                                            {t('buttons.close') || 'Close'}
                                        </button>
                                    </div>
                                </div>
                            </motion.div>
                        </div>
                    )}
                </AnimatePresence>
            </div>
        </section>
    );
};

export default News;
