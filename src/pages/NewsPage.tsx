import { useState, useMemo } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Calendar, ArrowRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { newsItems, sortNewsByDate } from '../data/newsData';
import { NewsModal } from '../components/NewsModal';

const NewsPage = () => {
    const { t } = useTranslation();
    const [selectedItem, setSelectedItem] = useState<(typeof newsItems)[0] | null>(null);
    const [currentPage, setCurrentPage] = useState(1);
    const articlesPerPage = 6;

    const sortedNews = useMemo(() => sortNewsByDate(newsItems), []);

    // Pagination Logic
    const totalPages = Math.ceil(sortedNews.length / articlesPerPage);
    const currentArticles = useMemo(() => {
        const indexOfLastArticle = currentPage * articlesPerPage;
        const indexOfFirstArticle = indexOfLastArticle - articlesPerPage;
        return sortedNews.slice(indexOfFirstArticle, indexOfLastArticle);
    }, [currentPage, sortedNews]);

    const paginate = (pageNumber: number) => {
        setCurrentPage(pageNumber);
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    return (
        <div className="pt-32 pb-24 min-h-screen bg-background text-foreground">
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
                        animate={{ opacity: 1, width: '100px' }}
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
                    <AnimatePresence mode="wait">
                        {currentArticles.map((item, index) => (
                            <motion.article
                                key={`${currentPage}-${index}`}
                                onClick={() => setSelectedItem(item)}
                                initial={{ opacity: 0, y: 30 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: -30 }}
                                transition={{ delay: index * 0.1 }}
                                className="bg-white dark:bg-slate-900 rounded-[2rem] shadow-xl overflow-hidden group hover:shadow-2xl hover:shadow-primary/20 transition-all duration-300 border border-slate-100 dark:border-slate-800 cursor-pointer flex flex-col h-full"
                            >
                                <div className="relative aspect-[4/3] overflow-hidden">
                                    <img
                                        src={item.image}
                                        alt={t(`news.items.${item.key}.title`)}
                                        className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
                                    />
                                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent opacity-60" />
                                    <div className="absolute top-4 left-4 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md px-4 py-1.5 rounded-full text-xs font-normal text-primary flex items-center gap-2 shadow-sm border border-white/20">
                                        <Calendar size={14} />
                                        {item.date}
                                    </div>
                                </div>
                                <div className="p-8 flex flex-col flex-grow">
                                    <h3 className="text-xl font-normal text-slate-900 dark:text-white mb-4 line-clamp-2 group-hover:text-primary transition-colors">
                                        {t(`news.items.${item.key}.title`)}
                                    </h3>
                                    <p className="text-slate-600 dark:text-slate-400 mb-6 line-clamp-3 leading-relaxed flex-grow">
                                        {t(`news.items.${item.key}.excerpt`)}
                                    </p>
                                    <button className="flex items-center gap-2 text-sm font-normal text-primary hover:gap-3 transition-all uppercase tracking-wider mt-auto">
                                        {t('news.readMore')} <ArrowRight size={16} />
                                    </button>
                                </div>
                            </motion.article>
                        ))}
                    </AnimatePresence>
                </div>

                <NewsModal selectedItem={selectedItem} onClose={() => setSelectedItem(null)} />

                {/* Pagination */}
                {totalPages > 1 && (
                    <div className="mt-20 flex justify-center items-center gap-4">
                        {Array.from({ length: totalPages }, (_, i) => i + 1).map((number) => (
                            <button
                                key={number}
                                onClick={() => paginate(number)}
                                className={`w-12 h-12 rounded-full font-normal transition-all duration-500 flex items-center justify-center text-lg shadow-[0_4px_20px_rgba(0,0,0,0.05)] border ${
                                    currentPage === number
                                        ? 'bg-[#7a598a] text-white shadow-[#7a598a]/30 scale-110 border-transparent'
                                        : 'bg-white dark:bg-slate-800 text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700 border-transparent'
                                }`}
                            >
                                {number}
                            </button>
                        ))}
                        {totalPages > 5 && (
                            <>
                                <span className="text-slate-400 font-normal px-2">...</span>
                                <button
                                    onClick={() => paginate(totalPages)}
                                    className="w-12 h-12 rounded-full font-normal transition-all duration-500 flex items-center justify-center text-lg bg-white dark:bg-slate-800 text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700 shadow-[0_4px_20px_rgba(0,0,0,0.05)]"
                                >
                                    {totalPages}
                                </button>
                            </>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
};

export default NewsPage;
