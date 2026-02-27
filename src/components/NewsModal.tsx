import { useState, useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Calendar, X } from 'lucide-react';
import Image from 'next/image';
import { useTranslation } from 'react-i18next';
import { sanitizeHtml } from '../utils/sanitize';
import type { NewsArticlePublic } from '../hooks/useNews';

interface NewsModalProps {
    article: NewsArticlePublic | null;
    onClose: () => void;
}

export const NewsModal = ({ article, onClose }: NewsModalProps) => {
    const [sanitizedContent, setSanitizedContent] = useState('');
    const { t } = useTranslation();

    useEffect(() => {
        if (article?.content) {
            sanitizeHtml(article.content).then(setSanitizedContent);
        }
    }, [article?.content]);

    if (!article) return null;

    return (
        <AnimatePresence>
            <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.25 }}
                className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6"
                onClick={onClose}
            >
                <div
                    className="absolute inset-0"
                    style={{
                        background:
                            'radial-gradient(ellipse at 50% 30%, rgba(45, 32, 44, 0.82) 0%, rgba(0, 0, 0, 0.78) 100%)',
                        backdropFilter: 'blur(10px)',
                    }}
                />
                <motion.div
                    initial={{ opacity: 0, scale: 0.9, y: 20 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.9, y: 20 }}
                    transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
                    className="relative w-full max-w-4xl max-h-[92vh] overflow-hidden rounded-[2rem] sm:rounded-[2.5rem]"
                    onClick={(e) => e.stopPropagation()}
                    style={{
                        boxShadow:
                            '0 50px 100px -20px rgba(0,0,0,0.5), 0 30px 60px -15px rgba(0,0,0,0.3), inset 0 1px 0 rgba(255,255,255,0.15)',
                    }}
                >
                    <div
                        className="absolute inset-0 rounded-[2rem] sm:rounded-[2.5rem] p-px pointer-events-none"
                        style={{
                            background:
                                'linear-gradient(135deg, rgba(255,255,255,0.45) 0%, rgba(255,255,255,0.14) 45%, rgba(206, 162, 119, 0.35) 100%)',
                        }}
                    />

                    <div
                        className="relative rounded-[2rem] sm:rounded-[2.5rem] overflow-hidden flex flex-col h-full bg-gradient-to-br from-white/92 via-white/85 to-white/88 dark:from-[#1a1120]/95 dark:via-[#1f1526]/92 dark:to-[#1a1120]/95"
                        style={{ backdropFilter: 'blur(36px)' }}
                    >
                        <div
                            className="absolute inset-0 pointer-events-none"
                            style={{
                                background:
                                    'radial-gradient(ellipse at 20% 0%, rgba(206, 162, 119, 0.09) 0%, transparent 52%), radial-gradient(ellipse at 80% 100%, rgba(139, 92, 246, 0.06) 0%, transparent 45%)',
                            }}
                        />

                        <motion.button
                            onClick={onClose}
                            whileHover={{ scale: 1.07 }}
                            whileTap={{ scale: 0.95 }}
                            className="absolute top-5 right-5 sm:top-7 sm:right-7 z-20 flex h-10 w-10 items-center justify-center rounded-full border transition-all duration-300"
                            style={{
                                background:
                                    'linear-gradient(135deg, rgba(255,255,255,0.16) 0%, rgba(255,255,255,0.06) 100%)',
                                backdropFilter: 'blur(12px)',
                                borderColor: 'rgba(255,255,255,0.2)',
                            }}
                            aria-label={t('buttons.close', 'Zamknij')}
                        >
                            <X size={18} className="text-foreground/75" />
                        </motion.button>

                        <div className="overflow-y-auto flex-1 overscroll-contain">
                            <div className="flex flex-col">
                                {article.image_url && (
                                    <div className="relative h-64 sm:h-80 md:h-96 overflow-hidden">
                                        <Image
                                            src={article.image_url}
                                            alt={article.title}
                                            className="w-full h-full object-cover"
                                            fill
                                            sizes="(max-width: 768px) 100vw, 1024px"
                                            quality={88}
                                        />
                                        <div className="absolute inset-0 bg-gradient-to-t from-[#1a1120]/70 via-[#1a1120]/18 to-transparent" />
                                        <div className="absolute inset-y-0 right-0 w-1/4 bg-gradient-to-l from-white/20 to-transparent dark:from-white/5" />
                                    </div>
                                )}
                                <div className="relative z-10 p-6 sm:p-8 md:p-10">
                                    <div className="flex items-center gap-3 mb-6">
                                        <div className="h-px w-7 bg-gradient-to-r from-transparent to-primary/30" />
                                        <div className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-gradient-to-r from-primary/8 via-primary/5 to-transparent px-3 py-1.5 text-[11px] font-medium uppercase tracking-[0.18em] text-foreground/60">
                                            <Calendar size={12} className="text-primary/70" />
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

                                    <h2 className="font-script text-3xl sm:text-4xl md:text-[2.75rem] font-semibold leading-tight tracking-tight text-foreground mb-6">
                                        {article.title}
                                    </h2>

                                    <div className="prose prose-slate dark:prose-invert max-w-none prose-p:leading-relaxed prose-p:text-foreground/70 prose-headings:text-foreground prose-strong:text-foreground prose-a:text-primary">
                                        {article.excerpt && (
                                            <p className="text-base sm:text-lg text-foreground/70 leading-relaxed">
                                                {article.excerpt}
                                            </p>
                                        )}

                                        <div className="mt-8 pt-8 border-t border-primary/12">
                                            <div
                                                className="text-foreground/70"
                                                dangerouslySetInnerHTML={{
                                                    __html: sanitizedContent,
                                                }}
                                            />
                                        </div>
                                    </div>

                                    <motion.button
                                        onClick={onClose}
                                        whileHover={{ y: -2 }}
                                        whileTap={{ scale: 0.98 }}
                                        className="mt-10 w-full md:w-auto px-8 py-3.5 rounded-full text-sm font-medium uppercase tracking-[0.12em] border border-primary/30 text-foreground/80 bg-gradient-to-r from-primary/10 via-primary/6 to-transparent hover:border-primary/45 transition-all duration-300"
                                    >
                                        {t('buttons.close', 'Zamknij')}
                                    </motion.button>
                                </div>
                            </div>
                        </div>
                    </div>
                </motion.div>
            </motion.div>
        </AnimatePresence>
    );
};
