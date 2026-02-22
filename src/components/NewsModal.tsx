import { useState, useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Calendar, X } from 'lucide-react';
import { sanitizeHtml } from '../utils/sanitize';
import type { NewsArticlePublic } from '../hooks/useNews';

interface NewsModalProps {
    article: NewsArticlePublic | null;
    onClose: () => void;
}

export const NewsModal = ({ article, onClose }: NewsModalProps) => {
    const [sanitizedContent, setSanitizedContent] = useState('');

    useEffect(() => {
        if (article?.content) {
            sanitizeHtml(article.content).then(setSanitizedContent);
        }
    }, [article?.content]);

    if (!article) return null;

    return (
        <AnimatePresence>
            <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6 bg-black/60 backdrop-blur-sm">
                <motion.div
                    initial={{ opacity: 0, scale: 0.9, y: 20 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.9, y: 20 }}
                    className="relative w-full max-w-4xl max-h-[90vh] overflow-y-auto bg-background rounded-[2.5rem] shadow-2xl"
                >
                    <button
                        onClick={onClose}
                        className="absolute top-6 right-6 z-10 p-2 rounded-full bg-white/10 hover:bg-white/20 backdrop-blur-md border border-white/20 text-primary transition-colors"
                    >
                        <X size={24} />
                    </button>

                    <div className="flex flex-col">
                        {article.image_url && (
                            <div className="relative h-64 sm:h-80 md:h-96 rounded-t-[2.5rem] overflow-hidden">
                                <img
                                    src={article.image_url}
                                    alt={article.title}
                                    className="w-full h-full object-cover"
                                    width={1200}
                                    height={630}
                                    loading="lazy"
                                    decoding="async"
                                />
                                <div className="absolute inset-0 bg-gradient-to-t from-background/20 to-transparent" />
                            </div>
                        )}
                        <div className="p-6 sm:p-8 md:p-10">
                            <div className="flex items-center gap-2 text-xs font-normal text-primary uppercase tracking-widest mb-6">
                                <Calendar size={14} />
                                {article.published_at
                                    ? new Date(article.published_at).toLocaleDateString('pl-PL', {
                                          day: '2-digit',
                                          month: 'short',
                                          year: 'numeric',
                                      })
                                    : ''}
                            </div>
                            <h2 className="font-script text-3xl font-semibold mb-6 leading-tight">
                                {article.title}
                            </h2>
                            <div className="prose prose-slate dark:prose-invert max-w-none">
                                {article.excerpt && (
                                    <p className="text-lg text-slate-600 dark:text-slate-400 leading-relaxed">
                                        {article.excerpt}
                                    </p>
                                )}
                                <div className="mt-8 pt-8 border-t border-primary/10">
                                    <div
                                        className="text-slate-600 dark:text-slate-400"
                                        dangerouslySetInnerHTML={{
                                            __html: sanitizedContent,
                                        }}
                                    />
                                </div>
                            </div>
                            <button
                                onClick={onClose}
                                className="mt-10 w-full md:w-auto px-8 py-4 bg-primary text-white rounded-full font-normal text-sm hover:scale-105 transition-transform shadow-lg shadow-primary/20"
                            >
                                Zamknij
                            </button>
                        </div>
                    </div>
                </motion.div>
            </div>
        </AnimatePresence>
    );
};
