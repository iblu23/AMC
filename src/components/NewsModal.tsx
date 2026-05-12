import { useState, useEffect, useMemo, useRef, useCallback, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Calendar, X } from 'lucide-react';
import SmartImage from '@/components/images/SmartImage';
import { useTranslation } from 'react-i18next';

const newsTitleFontFamily =
    "var(--font-josefin-sans), 'Josefin Sans', 'Proxima Nova', var(--font-body), sans-serif";
import { sanitizeHtml } from '../utils/sanitize';
import { useFocusTrap } from '../hooks/useFocusTrap';
import NewsContentRenderer from './NewsContentRenderer';
import { SharedElement } from './motion/SharedElement';
import type { NewsArticlePublic } from '../hooks/useNews';

interface NewsModalProps {
    article: NewsArticlePublic | null;
    sharedLayoutKey?: string;
    onClose: () => void;
    /** When false the modal plays its exit animation (warm-standby support). Defaults to !!article. */
    open?: boolean;
}

const LOCALE_MAP: Record<string, string> = {
    pl: 'pl-PL',
    en: 'en-GB',
    de: 'de-DE',
};

export const NewsModal = ({
    article,
    sharedLayoutKey,
    onClose,
    open: openProp,
}: NewsModalProps) => {
    const [sanitizedContent, setSanitizedContent] = useState('');
    // useSyncExternalStore: false on server, true synchronously on first client render —
    // eliminates the useState(false)+useEffect tick that delayed portal creation.
    const mounted = useSyncExternalStore(
        (_cb) => () => {},
        () => true,
        () => false
    );
    const resolvedOpen = openProp !== undefined ? openProp : !!article;
    const { t, i18n } = useTranslation();
    const prefersReducedMotion = useReducedMotion();
    const modalRef = useRef<HTMLDivElement>(null);
    const closeButtonRef = useRef<HTMLButtonElement>(null);
    const previousFocusRef = useRef<Element | null>(null);
    const scrollYRef = useRef(0);

    useFocusTrap(modalRef, !!article);

    const lang = (i18n.resolvedLanguage || i18n.language || 'pl').split('-')[0];
    const dateLocale = LOCALE_MAP[lang] || 'pl-PL';

    const publishedDate = useMemo(() => {
        if (!article?.published_at) return '';
        return new Date(article.published_at).toLocaleDateString(dateLocale, {
            day: '2-digit',
            month: 'short',
            year: 'numeric',
        });
    }, [article?.published_at, dateLocale]);

    useEffect(() => {
        if (article?.content) {
            sanitizeHtml(article.content).then(setSanitizedContent);
            return;
        }
        setSanitizedContent('');
    }, [article?.content]);

    useEffect(() => {
        // Guard on resolvedOpen so cleanup fires when the modal closes even while the
        // warm-standby article prop (article={selectedItem ?? lastRef.current}) is still
        // non-null — otherwise the body scroll lock would never be released on mobile.
        if (!resolvedOpen || !article) return;

        previousFocusRef.current = document.activeElement;
        const previousOverflow = document.body.style.overflow;
        const previousPosition = document.body.style.position;
        const previousTop = document.body.style.top;
        const previousWidth = document.body.style.width;

        scrollYRef.current = window.scrollY;
        document.body.style.overflow = 'hidden';
        document.body.style.position = 'fixed';
        document.body.style.top = `-${scrollYRef.current}px`;
        document.body.style.width = '100%';
        setTimeout(() => closeButtonRef.current?.focus(), 100);

        return () => {
            document.body.style.overflow = previousOverflow;
            document.body.style.position = previousPosition;
            document.body.style.top = previousTop;
            document.body.style.width = previousWidth;
            window.scrollTo(0, scrollYRef.current);
            (previousFocusRef.current as HTMLElement)?.focus();
        };
    }, [resolvedOpen, article]);

    const handleEscapeKey = useCallback(
        (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                onClose();
            }
        },
        [onClose]
    );

    useEffect(() => {
        if (!resolvedOpen || !article) return;
        window.addEventListener('keydown', handleEscapeKey);
        return () => window.removeEventListener('keydown', handleEscapeKey);
    }, [resolvedOpen, article, handleEscapeKey]);

    const springTransition = prefersReducedMotion
        ? { duration: 0.01 }
        : { duration: 0.36, ease: [0.22, 1, 0.36, 1] as const };

    if (!mounted) return null;

    const modalContent = (
        <AnimatePresence>
            {resolvedOpen && article && (
                <motion.div
                    key="news-modal-backdrop"
                    initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0 }}
                    transition={{ duration: prefersReducedMotion ? 0.01 : 0.22 }}
                    className="fixed inset-0 z-[9999] flex items-center justify-center p-4 sm:p-5 md:p-8"
                    onClick={onClose}
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="news-modal-title"
                    style={{
                        paddingTop: 'max(1rem, env(safe-area-inset-top))',
                        paddingRight: 'max(1rem, env(safe-area-inset-right))',
                        paddingBottom: 'max(1rem, env(safe-area-inset-bottom))',
                        paddingLeft: 'max(1rem, env(safe-area-inset-left))',
                    }}
                >
                    {/* Backdrop */}
                    <div
                        className="absolute inset-0"
                        style={{
                            background:
                                'radial-gradient(ellipse at 50% 20%, rgba(45, 32, 44, 0.74) 0%, rgba(17, 12, 16, 0.88) 100%)',
                            backdropFilter: 'blur(8px)',
                        }}
                        aria-hidden="true"
                    />

                    {/* Modal Panel */}
                    <motion.div
                        ref={modalRef}
                        initial={
                            prefersReducedMotion
                                ? { opacity: 1 }
                                : { opacity: 0, scale: 0.96, y: 16 }
                        }
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={
                            prefersReducedMotion
                                ? { opacity: 0 }
                                : { opacity: 0, scale: 0.97, y: 12 }
                        }
                        transition={springTransition}
                        className="relative w-full max-w-5xl max-h-[calc(100vh-2rem)] max-h-[calc(100dvh-2rem)] overflow-hidden rounded-[1.5rem] sm:rounded-[2.5rem] border border-white/20 bg-white shadow-[0_38px_85px_-24px_rgba(0,0,0,0.45),0_18px_45px_-18px_rgba(0,0,0,0.28)]"
                        onClick={(e) => e.stopPropagation()}
                    >
                        {/* Radial highlight effects */}
                        <div
                            className="pointer-events-none absolute inset-0"
                            style={{
                                background:
                                    'radial-gradient(ellipse at 20% 0%, rgba(206, 162, 119, 0.09) 0%, transparent 50%), radial-gradient(ellipse at 85% 100%, rgba(237, 232, 245, 0.35) 0%, transparent 42%)',
                            }}
                        />
                        {/* Inner border highlight */}
                        <div className="pointer-events-none absolute inset-[1px] rounded-[2rem] sm:rounded-[2.45rem] border border-white/60" />

                        {/* Close Button */}
                        <motion.button
                            ref={closeButtonRef}
                            onClick={onClose}
                            whileHover={prefersReducedMotion ? undefined : { scale: 1.06 }}
                            whileTap={prefersReducedMotion ? undefined : { scale: 0.95 }}
                            className="absolute top-3 right-3 sm:top-6 sm:right-6 z-30 flex h-11 w-11 sm:h-10 sm:w-10 items-center justify-center rounded-full border border-primary/25 bg-white/90 text-[var(--dark-plum,#2d202c)] shadow-[0_8px_24px_rgba(45,32,44,0.14)] transition-all duration-300 hover:bg-white hover:shadow-[0_10px_30px_rgba(45,32,44,0.2)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:ring-offset-0 sm:focus-visible:ring-offset-2"
                            aria-label={t('buttons.close', 'Zamknij')}
                        >
                            <X size={18} aria-hidden="true" />
                        </motion.button>

                        {/* Scrollable Content */}
                        <div className="relative z-10 max-h-[calc(100vh-2rem)] max-h-[calc(100dvh-2rem)] overflow-y-auto overscroll-contain">
                            {/* Hero Image */}
                            {article.image_url && (
                                <div className="relative h-48 sm:h-80 md:h-96 lg:h-[420px] overflow-hidden">
                                    {sharedLayoutKey ? (
                                        <SharedElement
                                            layoutId={`news-image-${sharedLayoutKey}`}
                                            className="w-full h-full"
                                        >
                                            <SmartImage
                                                src={article.image_url}
                                                fallbackSrc="/images/news/basic_1459_pl-9839.webp"
                                                alt={article.image_alt || article.title}
                                                className="w-full h-full object-cover"
                                                fill
                                                priority
                                                sizes="(max-width: 768px) 100vw, 1024px"
                                                quality={92}
                                                criticalVisual
                                            />
                                        </SharedElement>
                                    ) : (
                                        <SmartImage
                                            src={article.image_url}
                                            fallbackSrc="/images/news/basic_1459_pl-9839.webp"
                                            alt={article.image_alt || article.title}
                                            className="w-full h-full object-cover"
                                            fill
                                            priority
                                            sizes="(max-width: 768px) 100vw, 1024px"
                                            quality={92}
                                            criticalVisual
                                        />
                                    )}
                                    <div className="absolute inset-0 bg-gradient-to-t from-white/80 via-transparent to-transparent" />
                                    <div className="absolute inset-0 bg-gradient-to-t from-black/15 via-transparent to-transparent" />
                                </div>
                            )}

                            {/* Content Body */}
                            <div className="px-4 py-6 sm:p-8 md:p-12 lg:p-14 text-[var(--dark-plum,#2d202c)]">
                                {/* Date Badge */}
                                <motion.div
                                    initial={
                                        prefersReducedMotion ? undefined : { opacity: 0, y: 8 }
                                    }
                                    animate={{ opacity: 1, y: 0 }}
                                    transition={{ delay: 0.08, duration: 0.4 }}
                                    className="flex items-center gap-3 mb-6"
                                >
                                    <div className="h-px w-10 bg-gradient-to-r from-transparent to-primary/40" />
                                    <div className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-[rgba(240,232,239,0.55)] px-4 py-1.5 text-xs sm:text-[11px] font-semibold uppercase tracking-[0.22em] text-[var(--dark-plum,#2d202c)]/75 backdrop-blur-sm">
                                        <Calendar size={12} className="text-primary/70" />
                                        {publishedDate}
                                    </div>
                                    {article.author_name && (
                                        <div className="inline-flex items-center gap-2 rounded-full border border-primary/15 bg-[rgba(237,232,245,0.45)] px-4 py-1.5 text-xs sm:text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--dark-plum,#2d202c)]/65 backdrop-blur-sm">
                                            {article.author_name}
                                        </div>
                                    )}
                                </motion.div>

                                {/* Title */}
                                {sharedLayoutKey ? (
                                    <SharedElement layoutId={`news-title-${sharedLayoutKey}`}>
                                        <motion.h2
                                            id="news-modal-title"
                                            initial={
                                                prefersReducedMotion
                                                    ? undefined
                                                    : { opacity: 0, y: 12 }
                                            }
                                            animate={{ opacity: 1, y: 0 }}
                                            transition={{ delay: 0.14, duration: 0.5 }}
                                            className="text-[1.5rem] sm:text-[2.5rem] md:text-[3rem] font-bold leading-[1.12] tracking-tight text-[var(--dark-plum,#2d202c)] mb-2"
                                            style={{ fontFamily: newsTitleFontFamily }}
                                        >
                                            {article.title}
                                        </motion.h2>
                                    </SharedElement>
                                ) : (
                                    <motion.h2
                                        id="news-modal-title"
                                        initial={
                                            prefersReducedMotion ? undefined : { opacity: 0, y: 12 }
                                        }
                                        animate={{ opacity: 1, y: 0 }}
                                        transition={{ delay: 0.14, duration: 0.5 }}
                                        className="text-[1.5rem] sm:text-[2.5rem] md:text-[3rem] font-bold leading-[1.12] tracking-tight text-[var(--dark-plum,#2d202c)] mb-2"
                                        style={{ fontFamily: newsTitleFontFamily }}
                                    >
                                        {article.title}
                                    </motion.h2>
                                )}

                                {/* Accent line */}
                                <motion.div
                                    initial={prefersReducedMotion ? undefined : { scaleX: 0 }}
                                    animate={{ scaleX: 1 }}
                                    transition={{ delay: 0.2, duration: 0.8 }}
                                    className="h-px w-24 mb-8 sm:mb-10 origin-left bg-gradient-to-r from-[var(--beige-richest-hex,#cea277)]/80 via-primary/30 to-transparent"
                                />

                                {/* Content wrapper */}
                                <div className="news-content-wrapper prose prose-slate max-w-none prose-p:leading-[1.85] sm:prose-p:leading-[1.9] prose-p:text-[var(--dark-plum,#2d202c)]/88 prose-p:text-[1.05rem] sm:prose-p:text-[1.1rem] prose-headings:text-[var(--dark-plum,#2d202c)] prose-headings:font-script prose-headings:font-semibold prose-strong:text-[var(--dark-plum,#2d202c)] prose-strong:font-bold prose-a:text-primary prose-a:underline prose-a:decoration-primary/30 hover:prose-a:decoration-primary transition-all duration-300">
                                    {/* Excerpt as blockquote */}
                                    {article.excerpt && (
                                        <motion.p
                                            initial={
                                                prefersReducedMotion
                                                    ? undefined
                                                    : { opacity: 0, x: -8 }
                                            }
                                            animate={{ opacity: 1, x: 0 }}
                                            transition={{ delay: 0.22, duration: 0.45 }}
                                            className="text-[1rem] sm:text-[1.2rem] text-[var(--dark-plum,#2d202c)]/80 leading-[1.65] font-medium italic border-l-[3px] border-[var(--beige-richest-hex,#cea277)]/40 pl-4 sm:pl-5 my-8"
                                        >
                                            {article.excerpt}
                                        </motion.p>
                                    )}

                                    {/* Rich content */}
                                    <motion.div
                                        initial={prefersReducedMotion ? undefined : { opacity: 0 }}
                                        animate={{ opacity: 1 }}
                                        transition={{ delay: 0.28, duration: 0.5 }}
                                        className="pt-8 border-t border-transparent mt-8 text-justify"
                                        style={{ fontFamily: newsTitleFontFamily }}
                                    >
                                        <NewsContentRenderer
                                            html={sanitizedContent}
                                            className="text-[var(--dark-plum,#2d202c)]/85 news-content-rich"
                                        />
                                    </motion.div>
                                </div>

                                {/* Footer */}
                                <motion.div
                                    initial={
                                        prefersReducedMotion ? undefined : { opacity: 0, y: 8 }
                                    }
                                    animate={{ opacity: 1, y: 0 }}
                                    transition={{ delay: 0.35, duration: 0.4 }}
                                    className="mt-12 pt-6 border-t border-transparent flex items-center justify-end"
                                >
                                    <button
                                        onClick={onClose}
                                        className="px-8 py-3 rounded-full text-sm font-semibold uppercase tracking-[0.14em] border border-primary/25 text-[var(--dark-plum,#2d202c)] bg-white hover:bg-[rgba(240,232,239,0.35)] hover:border-primary/45 transition-all duration-300 shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:ring-offset-0 sm:focus-visible:ring-offset-2 flex items-center gap-2"
                                    >
                                        <X size={15} aria-hidden="true" />
                                        {t('buttons.close', 'Zamknij')}
                                    </button>
                                </motion.div>
                            </div>
                        </div>

                        {/* Shimmer effect */}
                        {!prefersReducedMotion && (
                            <motion.div
                                className="absolute inset-0 pointer-events-none rounded-[2rem] sm:rounded-[2.5rem]"
                                style={{
                                    background:
                                        'linear-gradient(105deg, transparent 40%, rgba(255,255,255,0.08) 50%, transparent 60%)',
                                }}
                                initial={{ x: '-100%' }}
                                animate={{ x: '200%' }}
                                transition={{
                                    duration: 2,
                                    delay: 0.4,
                                    ease: 'easeInOut',
                                }}
                            />
                        )}
                    </motion.div>
                </motion.div>
            )}
        </AnimatePresence>
    );

    return createPortal(modalContent, document.body);
};
