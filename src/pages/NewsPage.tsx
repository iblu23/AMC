import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Calendar, ArrowRight, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';

const NewsPage = () => {
    const { t } = useTranslation();
    const [selectedItem, setSelectedItem] = useState<any>(null);
    const [currentPage, setCurrentPage] = useState(1);
    const articlesPerPage = 6;

    const newsItems = [
        {
            key: 'item1',
            date: "25 Nov 2019",
            image: "/news/basic_1502_pl-5845.jpg"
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
    });

    // Pagination Logic
    const totalPages = Math.ceil(newsItems.length / articlesPerPage);
    const indexOfLastArticle = currentPage * articlesPerPage;
    const indexOfFirstArticle = indexOfLastArticle - articlesPerPage;
    const currentArticles = newsItems.slice(indexOfFirstArticle, indexOfLastArticle);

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
                                    <div className="absolute top-4 left-4 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md px-4 py-1.5 rounded-full text-xs font-bold text-primary flex items-center gap-2 shadow-sm border border-white/20">
                                        <Calendar size={14} />
                                        {item.date}
                                    </div>
                                </div>
                                <div className="p-8 flex flex-col flex-grow">
                                    <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-4 line-clamp-2 group-hover:text-primary transition-colors">
                                        {t(`news.items.${item.key}.title`)}
                                    </h3>
                                    <p className="text-slate-600 dark:text-slate-400 mb-6 line-clamp-3 leading-relaxed flex-grow">
                                        {t(`news.items.${item.key}.excerpt`)}
                                    </p>
                                    <button className="flex items-center gap-2 text-sm font-bold text-primary hover:gap-3 transition-all uppercase tracking-wider mt-auto">
                                        {t('news.readMore')} <ArrowRight size={16} />
                                    </button>
                                </div>
                            </motion.article>
                        ))}
                    </AnimatePresence>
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

                {/* Pagination */}
                {totalPages > 1 && (
                    <div className="mt-20 flex justify-center items-center gap-4">
                        {Array.from({ length: totalPages }, (_, i) => i + 1).map((number) => (
                            <button
                                key={number}
                                onClick={() => paginate(number)}
                                className={`w-12 h-12 rounded-full font-bold transition-all duration-500 flex items-center justify-center text-lg shadow-[0_4px_20px_rgba(0,0,0,0.05)] border ${currentPage === number
                                        ? 'bg-[#7a598a] text-white shadow-[#7a598a]/30 scale-110 border-transparent'
                                        : 'bg-white dark:bg-slate-800 text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700 border-transparent'
                                    }`}
                            >
                                {number}
                            </button>
                        ))}
                        {totalPages > 5 && (
                            <>
                                <span className="text-slate-400 font-bold px-2">...</span>
                                <button
                                    onClick={() => paginate(totalPages)}
                                    className="w-12 h-12 rounded-full font-bold transition-all duration-500 flex items-center justify-center text-lg bg-white dark:bg-slate-800 text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700 shadow-[0_4px_20px_rgba(0,0,0,0.05)]"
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
