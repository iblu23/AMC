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
                    className="relative w-full max-w-5xl max-h-[94vh] overflow-hidden rounded-[2.5rem] bg-white"
                    onClick={(e) => e.stopPropagation()}
                    style={{
                        boxShadow:
                            '0 38px 85px -24px rgba(0,0,0,0.45), 0 18px 45px -18px rgba(0,0,0,0.28), inset 0 1px 0 rgba(255,255,255,0.75)',
                    }}
                >
                    <div
                        className="absolute inset-0 rounded-[2.5rem] p-px pointer-events-none"
                        style={{
                            background:
                                'linear-gradient(135deg, rgba(255,255,255,0.86) 0%, rgba(255,255,255,0.45) 40%, rgba(206, 162, 119, 0.38) 100%)',
                        }}
                    />

                    <div className="relative rounded-[2.5rem] overflow-hidden flex flex-col h-full bg-white">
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

                        <div className="overflow-y-auto flex-1 overscroll-contain scrollbar-thin scrollbar-thumb-primary/20 scrollbar-track-transparent">
                            <div className="relative z-10 flex flex-col">
                                {article.image_url && (
                                    <div className="relative h-64 sm:h-80 md:h-96 lg:h-[420px] overflow-hidden">
                                        <Image
                                            src={article.image_url}
                                            alt={article.title}
                                            className="w-full h-full object-cover transform hover:scale-105 transition-transform duration-1000 ease-out"
                                            fill
                                            priority
                                            sizes="(max-width: 768px) 100vw, 1024px"
                                            quality={92}
                                        />
                                        <div className="absolute inset-0 bg-gradient-to-t from-black/25 via-black/5 to-transparent" />
                                        <div className="absolute inset-y-0 right-0 w-1/4 bg-gradient-to-l from-white/10 to-transparent" />
                                    </div>
                                )}

                                <div className="p-7 sm:p-10 md:p-14 text-[var(--dark-plum,#2d202c)]">
                                    <motion.div
                                        initial={{ opacity: 0, y: 10 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        transition={{ delay: 0.15, duration: 0.5 }}
                                        className="flex items-center gap-4 mb-8"
                                    >
                                        <div className="h-px w-10 bg-gradient-to-r from-transparent to-primary/45" />
                                        <div className="inline-flex items-center gap-2.5 rounded-full border border-primary/25 bg-[rgba(240,232,239,0.55)] px-4 py-2 text-[12px] font-semibold uppercase tracking-[0.22em] text-[var(--dark-plum,#2d202c)]/80 backdrop-blur-sm">
                                            <Calendar size={13} className="text-primary/80" />
                                            {publishedDate}
                                        </div>
                                    </motion.div>

                                    <motion.h2
                                        id="news-modal-title"
                                        initial={{ opacity: 0, y: 15 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        transition={{ delay: 0.25, duration: 0.6 }}
                                        className="font-script text-[2.25rem] sm:text-5xl md:text-[3.25rem] font-bold leading-[1.1] tracking-tight text-[var(--dark-plum,#2d202c)] mb-8 sm:mb-10 drop-shadow-sm"
                                    >
                                        {article.title}
                                    </motion.h2>

                                    <div className="news-content-wrapper prose prose-slate max-w-none prose-p:leading-[1.85] sm:prose-p:leading-[1.9] prose-p:text-[var(--dark-plum,#2d202c)]/90 prose-p:text-[1.1rem] sm:prose-p:text-[1.15rem] prose-headings:text-[var(--dark-plum,#2d202c)] prose-headings:font-script prose-headings:font-semibold prose-strong:text-[var(--dark-plum,#2d202c)] prose-strong:font-bold prose-a:text-primary prose-a:underline prose-a:decoration-primary/30 hover:prose-a:decoration-primary transition-all duration-300">
                                        {article.excerpt && (
                                            <motion.p
                                                initial={{ opacity: 0, x: -10 }}
                                                animate={{ opacity: 1, x: 0 }}
                                                transition={{ delay: 0.35, duration: 0.5 }}
                                                className="text-[1.2rem] sm:text-[1.35rem] text-[var(--dark-plum,#2d202c)]/85 leading-[1.6] font-medium italic border-l-4 border-primary/35 pl-6 my-10 animate-fade-in"
                                            >
                                                {article.excerpt}
                                            </motion.p>
                                        )}

                                        <motion.div
                                            initial={{ opacity: 0 }}
                                            animate={{ opacity: 1 }}
                                            transition={{ delay: 0.45, duration: 0.7 }}
                                            className="pt-10 sm:pt-12 border-t border-primary/10 mt-12"
                                        >
                                            <div
                                                className="text-[var(--dark-plum,#2d202c)]/85 news-content-rich"
                                                dangerouslySetInnerHTML={{
                                                    __html: sanitizedContent,
                                                }}
                                            />
                                        </motion.div>
                                    </div>

                                    <motion.div
                                        initial={{ opacity: 0, y: 10 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        transition={{ delay: 0.6, duration: 0.5 }}
                                        className="mt-14 pt-8 border-t border-primary/10 flex flex-col md:flex-row items-center justify-between gap-6"
                                    >
                                        <button
                                            onClick={onClose}
                                            className="px-10 py-4 rounded-full text-sm font-bold uppercase tracking-[0.15em] border border-primary/30 text-[var(--dark-plum,#2d202c)] bg-white hover:bg-[rgba(240,232,239,0.3)] hover:border-primary/50 transition-all duration-300 shadow-sm flex items-center gap-2"
                                        >
                                            <X size={16} />
                                            {t('buttons.close', 'Zamknij')}
                                        </button>

                                        <div className="text-[11px] uppercase tracking-widest text-[var(--dark-plum,#2d202c)]/40 font-medium">
                                            AMC-VISION © {new Date().getFullYear()}
                                        </div>
                                    </motion.div>
                                </div>
                            </div>
                        </div>
                    </div>
                </motion.div>
            </motion.div>
        </AnimatePresence>
    );
};
