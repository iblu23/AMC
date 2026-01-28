import { motion } from 'framer-motion';
import { Calendar, ArrowRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';

const NewsPage = () => {
    const { t } = useTranslation();

    const newsItems = [
        {
            key: 'item1',
            date: "25 Nov 2019",
            image: "https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80"
        },
        {
            key: 'item2',
            date: "13 Nov 2019",
            image: "https://images.unsplash.com/photo-1551076805-e1869033e561?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80"
        },
        {
            key: 'item3',
            date: "04 Nov 2018",
            image: "https://images.unsplash.com/photo-1563884394073-441616c68a41?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80"
        },
        {
            key: 'item4',
            date: "16 Nov 2019",
            image: "https://images.unsplash.com/photo-1576091160550-217358c7db11?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80"
        },
        {
            key: 'item5',
            date: "2019",
            image: "https://images.unsplash.com/photo-1579684385127-1ef15d508118?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80"
        },
        {
            key: 'item6',
            date: "2018",
            image: "https://images.unsplash.com/photo-1666214280557-f1b50201579f?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80"
        }
    ];

    return (
        <div className="pt-32 pb-24 min-h-screen bg-slate-50 dark:bg-slate-950">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                {/* Header */}
                <div className="text-center mb-16">
                    <motion.h1
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="text-5xl md:text-6xl font-extrabold text-slate-900 dark:text-white mb-6"
                    >
                        {t('news.pageTitle')}
                    </motion.h1>
                    <motion.div
                        initial={{ opacity: 0, width: 0 }}
                        animate={{ opacity: 1, width: "100px" }}
                        className="h-1 bg-gradient-to-r from-primary to-purple-400 mx-auto rounded-full mb-6"
                    />
                    <motion.p
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ delay: 0.2 }}
                        className="text-xl text-slate-600 dark:text-slate-400 max-w-2xl mx-auto"
                    >
                        {t('news.pageSubtitle')}
                    </motion.p>
                </div>

                {/* News Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                    {newsItems.map((item, index) => (
                        <motion.article
                            key={index}
                            initial={{ opacity: 0, y: 30 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            viewport={{ once: true }}
                            transition={{ delay: index * 0.1 }}
                            className="bg-white dark:bg-slate-900 rounded-[2rem] shadow-xl overflow-hidden group hover:shadow-2xl hover:shadow-primary/10 transition-all duration-300 border border-slate-100 dark:border-slate-800"
                        >
                            <div className="relative aspect-[4/3] overflow-hidden">
                                <img
                                    src={item.image}
                                    alt={t(`news.items.${item.key}.title`)}
                                    className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
                                />
                                <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent opacity-60" />
                                <div className="absolute top-4 left-4 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md px-4 py-1.5 rounded-full text-xs font-bold text-primary flex items-center gap-2 shadow-sm">
                                    <Calendar size={14} />
                                    {item.date}
                                </div>
                            </div>
                            <div className="p-8">
                                <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-4 line-clamp-2 group-hover:text-primary transition-colors">
                                    {t(`news.items.${item.key}.title`)}
                                </h3>
                                <p className="text-slate-600 dark:text-slate-400 mb-6 line-clamp-3 leading-relaxed">
                                    {t(`news.items.${item.key}.excerpt`)}
                                </p>
                                <button className="flex items-center gap-2 text-sm font-bold text-primary hover:gap-3 transition-all uppercase tracking-wider">
                                    {t('news.readMore')} <ArrowRight size={16} />
                                </button>
                            </div>
                        </motion.article>
                    ))}
                </div>

                {/* Pagination (Visual) */}
                <div className="mt-16 flex justify-center gap-2">
                    <button className="w-10 h-10 rounded-full bg-primary text-white font-bold flex items-center justify-center shadow-lg shadow-primary/30">1</button>
                    <button className="w-10 h-10 rounded-full bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-400 font-bold flex items-center justify-center hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors">2</button>
                    <button className="w-10 h-10 rounded-full bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-400 font-bold flex items-center justify-center hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors">3</button>
                    <span className="w-10 h-10 flex items-center justify-center text-slate-400">...</span>
                    <button className="w-10 h-10 rounded-full bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-400 font-bold flex items-center justify-center hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors">8</button>
                </div>
            </div>
        </div>
    );
};

export default NewsPage;
