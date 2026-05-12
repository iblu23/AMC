'use client';

import { useState, useRef } from 'react';
import { AnimatePresence, LayoutGroup, motion } from 'framer-motion';
import { Calendar, ArrowRight } from 'lucide-react';
import Image from 'next/image';
import { useTranslation } from 'react-i18next';
import { useNews, type NewsArticlePublic } from '@/hooks/useNews';
import { NewsModal } from '@/components/NewsModal';
import SectionIntroBackground from '@/components/SectionIntroBackground';
import PageIntroBackground from '@/components/PageIntroBackground';
import { LoadingBar } from '@/components/loading';
import SectionIntroPanel from '@/components/SectionIntroPanel';
import { SharedElement } from '@/components/motion/SharedElement';

export default function NewsPageClient() {
    const { t } = useTranslation();
    const [selectedItem, setSelectedItem] = useState<NewsArticlePublic | null>(null);
    const lastArticleRef = useRef<NewsArticlePublic | null>(null);
    const [currentPage, setCurrentPage] = useState(1);
    const articlesPerPage = 6;

    const pageTitle = t('news.pageTitle');

    const { articles, loading, totalPages } = useNews(currentPage, articlesPerPage);
    const getNewsLayoutKey = (article: NewsArticlePublic) =>
        `news-${article.slug || String(article.id)}`;

    const paginate = (pageNumber: number) => {
        setCurrentPage(pageNumber);
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    return (
        <div className="pt-32 pb-24 min-h-screen bg-transparent text-foreground relative overflow-hidden">
            <PageIntroBackground />
            <div className="max-w-[1600px] mx-auto px-4 sm:px-12 lg:px-20 xl:px-32">
                <section className="relative pt-12 pb-16 overflow-visible bg-transparent">
                    <SectionIntroBackground pageKey="news" />
                    <SectionIntroPanel
                        title={
                            <span
                                style={{
                                    color: 'rgb(119, 82, 98)',
                                }}
                            >
                                {pageTitle}
                            </span>
                        }
                    />
                </section>

                {loading ? (
                    <LoadingBar variant="simple" size="lg" className="py-12" />
                ) : articles.length === 0 ? (
                    <div className="text-center py-12 text-slate-500">
                        {t('news.noArticles', 'Brak artykułów')}
                    </div>
                ) : (
                    <LayoutGroup id="news-page-shared-elements">
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 2xl:grid-cols-5 gap-5 lg:gap-6">
                            <AnimatePresence>
                                {articles.map((article, index) => (
                                    <motion.article
                                        key={`${currentPage}-${article.id}`}
                                        onClick={() => {
                                            lastArticleRef.current = article;
                                            setSelectedItem(article);
                                        }}
                                        initial={{ opacity: 0, y: 30 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        exit={{ opacity: 0, y: -30 }}
                                        transition={{ delay: index * 0.1 }}
                                        className="bg-white dark:bg-slate-900 rounded-[1.6rem] shadow-xl overflow-hidden group hover:shadow-2xl hover:shadow-primary/20 transition-all duration-300 border border-slate-100 dark:border-slate-800 cursor-pointer flex flex-col h-full"
                                    >
                                        <div className="relative aspect-[16/10] overflow-hidden">
                                            {article.image_url && (
                                                <SharedElement
                                                    layoutId={`news-image-${getNewsLayoutKey(article)}`}
                                                    className="w-full h-full"
                                                >
                                                    <Image
                                                        src={article.image_url}
                                                        alt={article.title}
                                                        fill
                                                        sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                                                        className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
                                                    />
                                                </SharedElement>
                                            )}
                                            <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent opacity-60" />
                                            <div className="absolute top-3 left-3 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md px-3 py-1 rounded-full text-[11px] font-normal text-primary flex items-center gap-1.5 shadow-sm border border-white/20">
                                                <Calendar size={12} />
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
                                        <div className="p-5 lg:p-6 flex flex-col flex-grow">
                                            <SharedElement
                                                layoutId={`news-title-${getNewsLayoutKey(article)}`}
                                            >
                                                <h3 className="text-lg lg:text-xl font-normal text-slate-900 dark:text-white mb-3 line-clamp-2 group-hover:text-primary transition-colors">
                                                    {article.title}
                                                </h3>
                                            </SharedElement>
                                            <p className="text-sm text-slate-600 dark:text-slate-400 mb-4 line-clamp-3 leading-relaxed flex-grow">
                                                {article.excerpt}
                                            </p>
                                            <button className="flex items-center gap-1.5 text-xs font-normal text-primary hover:gap-2 transition-all uppercase tracking-wider mt-auto">
                                                {t('news.readMore')} <ArrowRight size={14} />
                                            </button>
                                        </div>
                                    </motion.article>
                                ))}
                            </AnimatePresence>
                        </div>

                        <NewsModal
                            article={selectedItem ?? lastArticleRef.current}
                            open={!!selectedItem}
                            sharedLayoutKey={
                                (selectedItem ?? lastArticleRef.current)
                                    ? getNewsLayoutKey((selectedItem ?? lastArticleRef.current)!)
                                    : undefined
                            }
                            onClose={() => setSelectedItem(null)}
                        />
                    </LayoutGroup>
                )}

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
}
