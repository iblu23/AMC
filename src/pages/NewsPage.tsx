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
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 md:px-12 xl:px-16">
                {/* Intro & Mission Section */}
                <section className="relative pt-12 pb-16 overflow-visible">
                    {/* Background Decorations - Copied from Hero */}
                    <div className="absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none">
                        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-primary/10 blur-[120px] rounded-full animate-pulse" />
                        <div
                            className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-[#d7c1e4]/20 blur-[120px] rounded-full animate-pulse"
                            style={{ animationDelay: '2s' }}
                        />
                    </div>

                    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 md:px-12 xl:px-16 text-center relative z-10">
                        <motion.div
                            initial={{ opacity: 0, y: 30 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.8, ease: 'easeOut' }}
                            className="relative group w-full"
                            whileHover={{
                                scale: 1.01,
                                y: -2,
                                transition: { duration: 0.3, ease: 'easeOut' },
                            }}
                        >
                            {/* Layer 1: Glow effect */}
                            <div className="absolute -inset-1 bg-gradient-to-r from-primary/20 via-[#9b7fb2]/20 to-accent/20 rounded-[2.5rem] blur-lg opacity-75 group-hover:opacity-100 group-hover:blur-xl transition-all duration-300" />

                            {/* Layer 2: Gradient border */}
                            <div className="absolute -inset-[2px] bg-gradient-to-r from-primary via-[#9b7fb2] to-accent dark:from-[#e2d5ec] dark:via-[#b395ca] dark:to-accent rounded-[2.5rem] opacity-30 group-hover:opacity-60 group-hover:shadow-2xl transition-all duration-300" />

                            {/* Layer 3: Main panel */}
                            <div className="relative overflow-hidden rounded-[2.5rem] bg-gradient-medical shadow-xl border border-primary/10 group-hover:shadow-2xl transition-all duration-300">
                                <div className="relative z-10 flex flex-col items-center justify-center p-6 md:p-12">
                                    {/* Layer 4: Interior Glass Panel */}
                                    <div className="w-full rounded-[2rem] border border-white/40 dark:border-white/10 bg-white/40 dark:bg-slate-900/40 p-8 sm:p-12 backdrop-blur-xl shadow-xl group-hover:bg-white/50 dark:group-hover:bg-slate-900/50 transition-all duration-300 overflow-hidden">
                                        {/* Subtle gradient overlay */}
                                        <div className="absolute inset-0 bg-gradient-to-tl from-primary/5 via-transparent to-accent/5 pointer-events-none" />

                                        {/* Animated shimmer effect */}
                                        <div className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/10 dark:via-white/5 to-transparent group-hover:translate-x-full transition-transform duration-1000 ease-out pointer-events-none" />

                                        <div className="relative z-10 space-y-6">
                                            <motion.h1
                                                initial={{ opacity: 0, y: 30 }}
                                                animate={{ opacity: 1, y: 0 }}
                                                transition={{
                                                    duration: 0.8,
                                                    delay: 0.1,
                                                    ease: 'easeOut',
                                                }}
                                                className="text-4xl sm:text-6xl md:text-7xl font-black text-slate-900 dark:text-white tracking-tight sm:tracking-tighter leading-[1.15] sm:leading-[1.1] text-center px-2 group-hover:scale-[1.03] transition-transform duration-300"
                                            >
                                                <span
                                                    dangerouslySetInnerHTML={{
                                                        __html: t('news.pageTitle'),
                                                    }}
                                                    className="[&_.text-gradient]:text-transparent [&_.text-gradient]:bg-clip-text [&_.text-gradient]:bg-gradient-to-r [&_.text-gradient]:from-primary [&_.text-gradient]:via-[#9b7fb2] [&_.text-gradient]:to-accent dark:[&_.text-gradient]:from-[#e2d5ec] dark:[&_.text-gradient]:via-[#b395ca] dark:[&_.text-gradient]:to-accent group-hover:drop-shadow-md transition-all duration-300"
                                                />
                                            </motion.h1>

                                            <motion.p
                                                initial={{ opacity: 0, y: 20 }}
                                                animate={{ opacity: 1, y: 0 }}
                                                transition={{
                                                    duration: 0.8,
                                                    delay: 0.2,
                                                    ease: 'easeOut',
                                                }}
                                                className="text-lg sm:text-xl md:text-2xl mb-2 max-w-3xl mx-auto leading-relaxed subpixel-antialiased text-center px-4"
                                            >
                                                <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary via-[#6b4691] to-[#5a3d7a] dark:from-[#c9a8d8] dark:via-[#8b6aa8] dark:to-[#5a3d7a] drop-shadow-sm font-medium">
                                                    {t('news.pageSubtitle')}
                                                </span>
                                            </motion.p>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </motion.div>
                    </div>
                </section>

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
