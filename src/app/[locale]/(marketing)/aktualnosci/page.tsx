'use client';

import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Calendar, ArrowRight } from 'lucide-react';
import Image from 'next/image';
import { useTranslation } from 'react-i18next';
import { useNews, type NewsArticlePublic } from '@/hooks/useNews';
import { NewsModal } from '@/components/NewsModal';
import SectionIntroBackground from '@/components/SectionIntroBackground';
import PageIntroBackground from '@/components/PageIntroBackground';
import { SEO } from '@/components/SEO';

export default function NewsPage() {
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
                <section className="relative pt-12 pb-16 overflow-visible bg-transparent">
                    <SectionIntroBackground pageKey="news" />
                    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 text-center relative z-10">
                        {/* Outer ambient glow */}
                        <div className="relative max-w-4xl mx-auto">
                            {/* Layer 0: Deep ambient glow */}
                            <div
                                className="absolute -inset-8 rounded-[3rem] blur-3xl"
                                style={{
                                    background:
                                        'radial-gradient(ellipse at center, rgba(139, 92, 246, 0.15) 0%, rgba(139, 92, 246, 0.05) 40%, transparent 70%)',
                                }}
                            />

                            {/* Layer 1: Secondary warmth glow */}
                            <div
                                className="absolute -inset-4 rounded-[2.5rem] blur-2xl"
                                style={{
                                    background:
                                        'radial-gradient(ellipse at 30% 20%, rgba(206, 162, 119, 0.12) 0%, transparent 50%)',
                                }}
                            />

                            {/* Main Glass Panel Container */}
                            <motion.div
                                className="relative group"
                                initial={{ opacity: 0, y: 40 }}
                                whileInView={{ opacity: 1, y: 0 }}
                                viewport={{ once: true }}
                                transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
                            >
                                {/* Glass panel frame with gradient border */}
                                <div className="relative rounded-[2rem] overflow-hidden">
                                    {/* Gradient border effect */}
                                    <div className="absolute inset-0 rounded-[2rem] p-px">
                                        <div
                                            className="w-full h-full rounded-[2rem]"
                                            style={{
                                                background:
                                                    'linear-gradient(135deg, rgba(255,255,255,0.4) 0%, rgba(255,255,255,0.1) 50%, rgba(206, 162, 119, 0.3) 100%)',
                                            }}
                                        />
                                    </div>

                                    {/* Glass background layers */}
                                    <div
                                        className="relative rounded-[2rem] bg-gradient-to-br from-white/40 via-white/25 to-white/35 dark:from-white/10 dark:via-white/5 dark:to-white/15 backdrop-blur-xl"
                                        style={{
                                            boxShadow:
                                                '0 8px 32px rgba(0,0,0,0.08), inset 0 1px 0 rgba(255,255,255,0.3)',
                                        }}
                                    >
                                        {/* Subtle inner glow */}
                                        <div
                                            className="absolute inset-0 rounded-[2rem] pointer-events-none"
                                            style={{
                                                background:
                                                    'radial-gradient(ellipse at 50% 0%, rgba(255,255,255,0.2) 0%, transparent 60%)',
                                            }}
                                        />

                                        {/* Content */}
                                        <div className="relative z-10 px-6 py-10 md:px-12 md:py-14">
                                            {/* Top decorative element - logo */}
                                            <motion.div
                                                className="flex justify-center mb-8"
                                                initial={{ opacity: 0, scale: 0.8 }}
                                                whileInView={{ opacity: 1, scale: 1 }}
                                                viewport={{ once: true }}
                                                transition={{ duration: 0.6, delay: 0.2 }}
                                            >
                                                <div className="relative w-32 h-32 md:w-40 md:h-40">
                                                    <Image
                                                        src="/icons/listlogo.png"
                                                        alt="Art Medical Center"
                                                        fill
                                                        className="object-contain"
                                                        sizes="(max-width: 768px) 128px, 160px"
                                                    />
                                                    {/* Subtle glow behind logo */}
                                                    <div
                                                        className="absolute inset-0 -z-10 w-full h-full rounded-full blur-2xl"
                                                        style={{
                                                            background:
                                                                'radial-gradient(circle, rgba(139, 92, 246, 0.15) 0%, transparent 70%)',
                                                        }}
                                                    />
                                                </div>
                                            </motion.div>

                                            {/* Main title - elegant typography */}
                                            <motion.h1
                                                className="font-script text-3xl sm:text-4xl md:text-5xl font-semibold tracking-tight leading-[1.25] text-center mb-8"
                                                initial={{ opacity: 0, y: 25 }}
                                                whileInView={{ opacity: 1, y: 0 }}
                                                viewport={{ once: true }}
                                                transition={{ duration: 0.7, delay: 0.4 }}
                                            >
                                                <span className="text-foreground">
                                                    <span
                                                        dangerouslySetInnerHTML={{
                                                            __html: t('news.pageTitle'),
                                                        }}
                                                    />
                                                </span>
                                            </motion.h1>

                                            {/* Decorative line with gradient */}
                                            <motion.div
                                                className="flex justify-center mb-8"
                                                initial={{ opacity: 0, scaleX: 0 }}
                                                whileInView={{ opacity: 1, scaleX: 1 }}
                                                viewport={{ once: true }}
                                                transition={{ duration: 0.8, delay: 0.5 }}
                                            >
                                                <div className="h-px w-24 relative overflow-hidden">
                                                    <div
                                                        className="absolute inset-0"
                                                        style={{
                                                            background:
                                                                'linear-gradient(90deg, transparent 0%, rgba(139, 92, 246, 0.5) 30%, rgba(206, 162, 119, 0.5) 70%, transparent 100%)',
                                                        }}
                                                    />
                                                </div>
                                            </motion.div>

                                            {/* Subtitle - elegant typography */}
                                            <motion.p
                                                className="text-sm sm:text-base md:text-lg max-w-2xl mx-auto leading-relaxed text-center"
                                                initial={{ opacity: 0, y: 20 }}
                                                whileInView={{ opacity: 1, y: 0 }}
                                                viewport={{ once: true }}
                                                transition={{ duration: 0.7, delay: 0.6 }}
                                            >
                                                <span className="text-foreground/85">
                                                    {t('news.pageSubtitle')}
                                                </span>
                                            </motion.p>

                                            {/* Bottom decorative element */}
                                            <motion.div
                                                className="flex justify-center mt-10"
                                                initial={{ opacity: 0 }}
                                                whileInView={{ opacity: 1 }}
                                                viewport={{ once: true }}
                                                transition={{ duration: 0.6, delay: 0.7 }}
                                            >
                                                <div className="flex items-center gap-3">
                                                    <div className="h-px w-8 bg-gradient-to-r from-transparent to-primary/30" />
                                                    <div className="w-1.5 h-1.5 rounded-full bg-primary/40" />
                                                    <div className="h-px w-8 bg-gradient-to-l from-transparent to-primary/30" />
                                                </div>
                                            </motion.div>
                                        </div>
                                    </div>
                                </div>
                            </motion.div>
                        </div>
                    </div>
                </section>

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
                            <AnimatePresence>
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
                                                <Image
                                                    src={article.image_url}
                                                    alt={article.title}
                                                    fill
                                                    sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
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
}
