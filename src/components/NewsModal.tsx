import { useState, useEffect, useMemo } from 'react';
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

    const publishedDate = useMemo(() => {
        if (!article?.published_at) return '';
        return new Date(article.published_at).toLocaleDateString('pl-PL', {
            day: '2-digit',
            month: 'short',
            year: 'numeric',
        });
    }, [article?.published_at]);

    useEffect(() => {
        if (article?.content) {
            sanitizeHtml(article.content).then(setSanitizedContent);
            return;
        }
        setSanitizedContent('');
    }, [article?.content]);

    useEffect(() => {
        if (!article) return;

        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';

        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                onClose();
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => {
            document.body.style.overflow = previousOverflow;
            window.removeEventListener('keydown', handleKeyDown);
        };
    }, [article, onClose]);

    if (!article) return null;

    return (
        <AnimatePresence>
            <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.22 }}
                className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6"
                onClick={onClose}
                role="dialog"
                aria-modal="true"
                aria-labelledby="news-modal-title"
            >
                <div
                    className="absolute inset-0"
                    style={{
                        background:
                            'radial-gradient(ellipse at 50% 20%, rgba(45, 32, 44, 0.74) 0%, rgba(17, 12, 16, 0.9) 100%)',
                        backdropFilter: 'blur(8px)',
                    }}
                />

                <motion.div
                    initial={{ opacity: 0, scale: 0.96, y: 18 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.98, y: 14 }}
                    transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
                    className="relative w-full max-w-4xl max-h-[92vh] overflow-hidden rounded-[2rem] sm:rounded-[2.5rem] bg-white"
                    onClick={(e) => e.stopPropagation()}
                    style={{
                        boxShadow:
                            '0 38px 85px -24px rgba(0,0,0,0.45), 0 18px 45px -18px rgba(0,0,0,0.28), inset 0 1px 0 rgba(255,255,255,0.75)',
                    }}
                >
                    <div
                        className="absolute inset-0 rounded-[2rem] sm:rounded-[2.5rem] p-px pointer-events-none"
                        style={{
                            background:
                                'linear-gradient(135deg, rgba(255,255,255,0.86) 0%, rgba(255,255,255,0.45) 40%, rgba(206, 162, 119, 0.38) 100%)',
                        }}
                    />

                    <div className="relative rounded-[2rem] sm:rounded-[2.5rem] overflow-hidden flex flex-col h-full bg-white">
                        <div
                            className="absolute inset-0 pointer-events-none"
                            style={{
                                background:
                                    'radial-gradient(ellipse at 20% 0%, rgba(206, 162, 119, 0.1) 0%, transparent 50%), radial-gradient(ellipse at 85% 100%, rgba(237, 232, 245, 0.5) 0%, transparent 42%)',
                            }}
                        />

                        <motion.button
                            onClick={onClose}
                            whileHover={{ scale: 1.06 }}
                            whileTap={{ scale: 0.95 }}
                            className="absolute top-5 right-5 sm:top-7 sm:right-7 z-20 flex h-10 w-10 items-center justify-center rounded-full border border-primary/20 bg-white/95 transition-all duration-300"
                            style={{
                                boxShadow: '0 10px 24px rgba(45, 32, 44, 0.14)',
                            }}
                            aria-label={t('buttons.close', 'Zamknij')}
                        >
                            <X size={18} className="text-[var(--dark-plum,#2d202c)]" />
                        </motion.button>

                        <div className="overflow-y-auto flex-1 overscroll-contain">
                            <div className="relative z-10 flex flex-col">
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
                                        <div className="absolute inset-0 bg-gradient-to-t from-black/26 via-black/5 to-transparent" />
                                        <div className="absolute inset-y-0 right-0 w-1/4 bg-gradient-to-l from-white/26 to-transparent" />
                                    </div>
                                )}

                                <div className="p-6 sm:p-8 md:p-10 text-[var(--dark-plum,#2d202c)]">
                                    <div className="flex items-center gap-3 mb-6">
                                        <div className="h-px w-7 bg-gradient-to-r from-transparent to-primary/35" />
                                        <div className="inline-flex items-center gap-2 rounded-full border border-primary/25 bg-[rgba(240,232,239,0.45)] px-3 py-1.5 text-[11px] font-medium uppercase tracking-[0.18em] text-[var(--dark-plum,#2d202c)]/75">
                                            <Calendar size={12} className="text-primary/70" />
                                            {publishedDate}
                                        </div>
                                    </div>

                                    <h2
                                        id="news-modal-title"
                                        className="font-script text-[2rem] sm:text-4xl md:text-[2.7rem] font-semibold leading-[1.15] tracking-tight text-[var(--dark-plum,#2d202c)] mb-5 sm:mb-6"
                                    >
                                        {article.title}
                                    </h2>

                                    <div className="prose prose-slate max-w-none prose-p:leading-[1.7] sm:prose-p:leading-relaxed prose-p:text-[var(--dark-plum,#2d202c)]/85 prose-headings:text-[var(--dark-plum,#2d202c)] prose-strong:text-[var(--dark-plum,#2d202c)] prose-a:text-primary mt-1 sm:mt-0">
                                        {article.excerpt && (
                                            <p className="text-[1.05rem] sm:text-lg text-[var(--dark-plum,#2d202c)]/85 leading-[1.7] font-medium mb-6 sm:mb-8">
                                                {article.excerpt}
                                            </p>
                                        )}

                                        <div className="pt-6 sm:pt-8 border-t border-primary/20">
                                            <div
                                                className="text-[var(--dark-plum,#2d202c)]/85"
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
                                        className="mt-10 w-full md:w-auto px-8 py-3.5 rounded-full text-sm font-medium uppercase tracking-[0.12em] border border-primary/30 text-[var(--dark-plum,#2d202c)] bg-gradient-to-r from-[rgba(240,232,239,0.7)] via-[rgba(255,255,255,0.9)] to-[rgba(237,232,245,0.6)] hover:border-primary/45 transition-all duration-300"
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
