import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Calendar, ArrowRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useNews, type NewsArticlePublic } from '../hooks/useNews';
import { NewsModal } from '../components/NewsModal';
import SectionIntroBackground from '../components/SectionIntroBackground';
import PageIntroBackground from '../components/PageIntroBackground';
import { SEO } from '../components/SEO';

const NewsPage = () => {
    const { t } = useTranslation();
    const [selectedItem, setSelectedItem] = useState<NewsArticlePublic | null>(null);
    const [currentPage, setCurrentPage] = useState(1);
    const articlesPerPage = 6;

    const { articles, loading, totalPages } = useNews(currentPage, articlesPerPage);

    const paginate = (pageNumber: number) => {
        setCurrentPage(pageNumber);
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    return (
        <div className="pt-32 pb-24 min-h-screen bg-transparent text-foreground relative overflow-hidden">
            <SEO
                title="News & Articles – Plastic Surgery Insights"
                description="Stay updated with the latest news, insights, and educational articles from Art Medical Center AMC in Szczecin. Expert perspectives on plastic surgery and aesthetic medicine."
                canonical="/aktualnosci"
                keywords={[
                    'plastic surgery news',
                    'aesthetic medicine articles',
                    'medical blog',
                    'aktualności chirurgia plastyczna',
                ]}
                medical={{
                    contentType: 'MedicalBlog',
                    reviewedBy: 'dr n. med. Artur Śliwiński',
                }}
            />
            <PageIntroBackground />
            <div className="max-w-[1600px] mx-auto px-4 sm:px-12 lg:px-20 xl:px-32">
                {/* Intro & Mission Section */}
                <section className="relative pt-12 pb-16 overflow-visible bg-transparent">
                    <SectionIntroBackground pageKey="news" />
                    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 text-center relative z-10">
                        <motion.div
                            className="relative group w-full"
                            initial={{ opacity: 0, y: 30 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
                            whileHover={{
                                scale: 1.01,
                                y: -2,
                                transition: { duration: 0.3, ease: 'easeOut' },
                            }}
                        >
                            {/* Layer 0: Beige glow (behind purple) */}
                            <div
                                className="absolute -inset-6 rounded-[2.5rem] blur-3xl group-hover:blur-[3.5rem] transition-all duration-700"
                                style={{
                                    background:
                                        'linear-gradient(135deg, var(--beige-iris-hex, #ede8f5) 0%, var(--beige-cashmere-hex, #f0e8ef) 50%, var(--beige-richest-hex, #cea277) 100%)',
                                    opacity: '0.18',
                                }}
                            />

                            {/* Layer 1: Glow effect */}
                            <div
                                className="absolute -inset-1 rounded-[1.25rem] blur-lg group-hover:blur-xl transition-all duration-300"
                                style={{
                                    background:
                                        'linear-gradient(135deg, var(--glow-color-1-hex) 0%, var(--glow-color-2-hex) 100%)',
                                    opacity: 'var(--glow-opacity, 0.35)',
                                }}
                            />

                            {/* Layer 2: Gradient border */}
                            <div className="absolute -inset-[1px] bg-gradient-to-r from-primary to-accent dark:from-accent dark:to-primary rounded-[1.25rem] opacity-30 group-hover:opacity-60 group-hover:shadow-2xl transition-all duration-300" />

                            {/* Layer 3: Main panel */}
                            <div className="relative overflow-hidden rounded-[1.25rem] bg-gradient-medical shadow-xl border border-primary/10 group-hover:shadow-2xl transition-all duration-300">
                                <div className="relative z-10 flex flex-col items-center justify-center p-3 md:p-4">
                                    {/* Layer 4: Outer Glass Panel (Hero Icon Panel Style) */}
                                    <div className="relative rounded-[2rem] bg-white/30 dark:bg-white/5 backdrop-blur-md shadow-xl border border-white/20 p-2 w-full">
                                        {/* Layer 5: Inner Glass Panel */}
                                        <div className="w-full rounded-[1.5rem] bg-white/40 dark:bg-black/20 backdrop-blur-sm p-8 transition-all duration-300 overflow-hidden">
                                            <div className="relative z-10 space-y-3">
                                                {/* Top decorative line */}
                                                <motion.div
                                                    className="h-[2px] w-48 mx-auto"
                                                    style={{
                                                        background:
                                                            'linear-gradient(90deg, transparent 0%, var(--line-color-1-hex) 25%, var(--line-color-2-hex) 75%, transparent 100%)',
                                                        transformOrigin: 'center',
                                                    }}
                                                    initial={{ scaleX: 0, opacity: 0 }}
                                                    animate={{ scaleX: 1, opacity: 1 }}
                                                    transition={{
                                                        duration: 0.9,
                                                        delay: 0.2,
                                                        ease: [0.22, 1, 0.36, 1],
                                                    }}
                                                />

                                                <motion.h1 className="text-2xl sm:text-3xl md:text-4xl font-black text-slate-900 dark:text-white tracking-tight leading-[1.15] text-center group-hover:scale-[1.02] transition-transform duration-300">
                                                    <span
                                                        dangerouslySetInnerHTML={{
                                                            __html: t('news.pageTitle'),
                                                        }}
                                                        className="text-black font-black drop-shadow-sm group-hover:drop-shadow-md transition-all duration-300"
                                                    />
                                                </motion.h1>

                                                <motion.p className="text-sm sm:text-base md:text-lg max-w-2xl mx-auto leading-relaxed text-center">
                                                    <span className="text-black font-bold drop-shadow-sm">
                                                        {t('news.pageSubtitle')}
                                                    </span>
                                                </motion.p>

                                                {/* Bottom decorative line */}
                                                <motion.div
                                                    className="h-[2px] w-48 mx-auto"
                                                    style={{
                                                        background:
                                                            'linear-gradient(90deg, transparent 0%, var(--line-color-1-hex) 25%, var(--line-color-2-hex) 75%, transparent 100%)',
                                                        transformOrigin: 'center',
                                                    }}
                                                    initial={{ scaleX: 0, opacity: 0 }}
                                                    animate={{ scaleX: 1, opacity: 1 }}
                                                    transition={{
                                                        duration: 0.9,
                                                        delay: 0.3,
                                                        ease: [0.22, 1, 0.36, 1],
                                                    }}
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
                                                animate={{ x: '200%' }}
                                                transition={{
                                                    duration: 1.5,
                                                    delay: 0.5,
                                                    ease: 'easeInOut',
                                                }}
                                            />
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </motion.div>
                    </div>
                </section>

                {/* News Grid */}
                {loading ? (
                    <div className="flex justify-center py-12">
                        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
                    </div>
                ) : articles.length === 0 ? (
                    <div className="text-center py-12 text-slate-500">
                        {t('news.noArticles', 'Brak artykułów')}
                    </div>
                ) : (
                    <>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                            <AnimatePresence mode="wait">
                                {articles.map((article, index) => (
                                    <motion.article
                                        key={`${currentPage}-${article.id}`}
                                        onClick={() => setSelectedItem(article)}
                                        initial={{ opacity: 0, y: 30 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        exit={{ opacity: 0, y: -30 }}
                                        transition={{ delay: index * 0.1 }}
                                        className="bg-white dark:bg-slate-900 rounded-[2rem] shadow-xl overflow-hidden group hover:shadow-2xl hover:shadow-primary/20 transition-all duration-300 border border-slate-100 dark:border-slate-800 cursor-pointer flex flex-col h-full"
                                    >
                                        <div className="relative aspect-[4/3] overflow-hidden">
                                            {article.image_url && (
                                                <img
                                                    src={article.image_url}
                                                    alt={article.title}
                                                    className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
                                                />
                                            )}
                                            <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent opacity-60" />
                                            <div className="absolute top-4 left-4 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md px-4 py-1.5 rounded-full text-xs font-normal text-primary flex items-center gap-2 shadow-sm border border-white/20">
                                                <Calendar size={14} />
                                                {article.published_at
                                                    ? new Date(
                                                          article.published_at
                                                      ).toLocaleDateString('pl-PL', {
                                                          day: '2-digit',
                                                          month: 'short',
                                                          year: 'numeric',
                                                      })
                                                    : ''}
                                            </div>
                                        </div>
                                        <div className="p-8 flex flex-col flex-grow">
                                            <h3 className="text-xl font-normal text-slate-900 dark:text-white mb-4 line-clamp-2 group-hover:text-primary transition-colors">
                                                {article.title}
                                            </h3>
                                            <p className="text-slate-600 dark:text-slate-400 mb-6 line-clamp-3 leading-relaxed flex-grow">
                                                {article.excerpt}
                                            </p>
                                            <button className="flex items-center gap-2 text-sm font-normal text-primary hover:gap-3 transition-all uppercase tracking-wider mt-auto">
                                                {t('news.readMore')} <ArrowRight size={16} />
                                            </button>
                                        </div>
                                    </motion.article>
                                ))}
                            </AnimatePresence>
                        </div>

                        <NewsModal article={selectedItem} onClose={() => setSelectedItem(null)} />
                    </>
                )}

                {/* Pagination */}
                {totalPages > 1 && (
                    <div className="mt-20 flex justify-center items-center gap-4">
                        {Array.from({ length: totalPages }, (_, i) => i + 1).map((number) => (
                            <button
                                key={number}
                                onClick={() => paginate(number)}
                                className={`w-12 h-12 rounded-full font-normal transition-all duration-500 flex items-center justify-center text-lg shadow-[0_4px_20px_rgba(0,0,0,0.05)] border ${
                                    currentPage === number
                                        ? 'bg-primary text-white shadow-primary/30 scale-110 border-transparent'
                                        : 'bg-white dark:bg-slate-800 text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700 border-transparent'
                                }}`}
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
