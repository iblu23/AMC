'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { Calendar, ArrowRight } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useNews, type NewsArticlePublic } from '@/hooks/useNews';
import { NewsModal } from './NewsModal';
import { GlassPanel } from './shared/GlassPanel';

const News = () => {
    const t = useTranslations();
    const { articles, loading } = useNews(1, 3);
    const [selectedItem, setSelectedItem] = useState<NewsArticlePublic | null>(null);

    return (
        <section id="aktualnosci" className="py-6 bg-transparent text-primary">
            <div className="max-w-[1600px] mx-auto px-4 sm:px-6 md:px-8 lg:px-12 xl:px-16 2xl:px-20">
                <GlassPanel className="mb-6" showDecorations={true} hoverScale={1.01} hoverY={-2}>
                    <div className="relative z-10 flex flex-col items-center justify-center w-full">
                        <div className="space-y-8 relative w-full">
                                            {/* Top decorative line */}
                                            <motion.div
                                                className="h-[1px] w-24 mx-auto bg-primary/40 leading-none mb-6"
                                                initial={{ width: 0, opacity: 0 }}
                                                whileInView={{ width: 96, opacity: 1 }}
                                                viewport={{ once: true }}
                                                transition={{ duration: 0.8, delay: 0.2 }}
                                            />

                                            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                                                <div className="text-center md:text-left">
                                                    <h2 className="font-script text-2xl sm:text-3xl md:text-4xl font-semibold tracking-tight group-hover:scale-[1.02] transition-transform duration-300 leading-tight">
                                                        <span className="text-foreground drop-shadow-sm group-hover:drop-shadow-md transition-all duration-300">
                                                            {t('news.title')}
                                                        </span>
                                                    </h2>
                                                </div>
                                                <a
                                                    href="/aktualnosci"
                                                    className="btn-premium inline-flex items-center justify-center gap-2 px-6 py-2 bg-primary/80 text-white rounded-full font-medium uppercase tracking-widest text-xs border border-primary/20 transition-all hover:bg-primary hover:text-white hover:border-primary hover:shadow-lg hover:shadow-primary/30 hover:scale-105"
                                                >
                                                    {t('news.seeAll')} <ArrowRight size={16} />
                                                </a>
                                            </div>

                                            {/* Bottom decorative line */}
                                            <motion.div
                                                className="h-[1px] w-24 mx-auto bg-primary/40 leading-none mt-6"
                                                initial={{ width: 0, opacity: 0 }}
                                                whileInView={{ width: 96, opacity: 1 }}
                                                viewport={{ once: true }}
                                                transition={{ duration: 0.8, delay: 0.3 }}
                                            />
                        </div>
                    </div>
                </GlassPanel>

                {loading ? (
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                        {Array.from({ length: 3 }).map((_, i) => (
                            <div
                                key={i}
                                className="animate-pulse bg-card rounded-3xl shadow-lg border border-primary/10 overflow-hidden"
                            >
                                <div className="aspect-[4/3] bg-primary/5" />
                                <div className="p-6 space-y-3">
                                    <div className="h-5 bg-primary/10 rounded w-3/4" />
                                    <div className="space-y-2">
                                        <div className="h-3 bg-primary/5 rounded w-full" />
                                        <div className="h-3 bg-primary/5 rounded w-2/3" />
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                ) : articles.length === 0 ? null : (
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                        {articles.map((article) => (
                            <div
                                key={article.id}
                                onClick={() => setSelectedItem(article)}
                                className="group cursor-pointer block bg-card rounded-3xl shadow-lg border border-primary/10 hover:border-primary/30 transition-colors"
                            >
                                <div className="relative overflow-hidden rounded-3xl aspect-[4/3] mb-6">
                                    {article.image_url && (
                                        <img
                                            src={article.image_url}
                                            alt={article.title}
                                            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                                            width={800}
                                            height={600}
                                            loading="lazy"
                                            decoding="async"
                                        />
                                    )}
                                    <div className="absolute inset-0 bg-gradient-to-t from-background to-transparent opacity-60" />
                                    <div className="absolute bottom-4 left-4 flex items-center gap-2 text-xs font-normal bg-primary/40 backdrop-blur-md px-3 py-1 rounded-full border border-white/20">
                                        <Calendar size={12} className="text-primary" />
                                        {article.published_at
                                            ? new Date(article.published_at).toLocaleDateString(
                                                  'pl-PL',
                                                  {
                                                      day: '2-digit',
                                                      month: 'short',
                                                      year: 'numeric',
                                                  }
                                              )
                                            : ''}
                                    </div>
                                </div>
                                <h3 className="px-6 text-xl font-normal mb-3 text-foreground group-hover:text-primary transition-colors">
                                    {article.title}
                                </h3>
                                <p className="px-6 text-muted-foreground text-sm leading-relaxed mb-4">
                                    {article.excerpt}
                                </p>
                                <span className="px-6 pb-6 text-sm font-medium text-primary flex items-center gap-2 opacity-0 -translate-x-2 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-300">
                                    {t('news.readMore')} <ArrowRight size={16} />
                                </span>
                            </div>
                        ))}
                    </div>
                )}

                <NewsModal article={selectedItem} onClose={() => setSelectedItem(null)} />
            </div>
        </section>
    );
};

export default News;
