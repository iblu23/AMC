'use client';

import { useState, useRef, useCallback, useEffect } from 'react';
import dynamic from 'next/dynamic';
import { LayoutGroup, motion, useInView } from 'framer-motion';
import { Calendar, ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import Image from 'next/image';
import type { NewsArticlePublic } from '../hooks/useNews';
import { usePerformanceMode, useBreakpoint, BREAKPOINTS } from '../hooks/useReducedMotion';
import { TransitionLink } from './TransitionLink';
import { SharedElement } from './motion/SharedElement';

const NewsModal = dynamic(() => import('./NewsModal').then((mod) => mod.NewsModal), {
    ssr: false,
    loading: () => null,
});

const premiumUiSansFontFamily = 'var(--font-body, sans-serif)';

/* ─── Design tokens aligned with FuturisticHeroPanel / IntroGlassPanel ──── */

const NEWS_DECORATIVE_LINE_GRADIENT =
    'linear-gradient(90deg, transparent 0%, rgba(174, 145, 157, 0.45) 12%, rgba(174, 145, 159, 0.45) 24%, rgba(151, 124, 137, 0.45) 36%, rgba(143, 116, 129, 0.45) 48%, rgba(134, 104, 119, 0.45) 60%, rgba(119, 82, 98, 0.45) 72%, rgba(91, 59, 74, 0.45) 84%, rgba(63, 33, 46, 0.45) 92%, transparent 100%)';

const NEWS_DECORATIVE_DOT_COLOR = 'rgba(119, 82, 98, 0.35)';

interface NewsClientProps {
    initialArticles?: NewsArticlePublic[];
}

const NewsClient = ({ initialArticles = [] }: NewsClientProps) => {
    const { t } = useTranslation();
    const articles = initialArticles;
    const loading = false;
    const [selectedItem, setSelectedItem] = useState<NewsArticlePublic | null>(null);
    const sectionRef = useRef<HTMLElement>(null);
    const isInView = useInView(sectionRef, { once: true, amount: 0.2 });
    const { shouldReduceAnimations } = usePerformanceMode();
    const { width } = useBreakpoint();
    const getNewsLayoutKey = (article: NewsArticlePublic) =>
        `news-${article.slug || String(article.id)}`;

    const itemsPerView = width < BREAKPOINTS.SM ? 1 : width < BREAKPOINTS.LG ? 2 : 3;
    const maxIndex = Math.max(0, articles.length - itemsPerView);
    const [currentIndex, setCurrentIndex] = useState(0);

    useEffect(() => {
        setCurrentIndex(0);
    }, [articles.length]);

    const goToSlide = useCallback(
        (index: number) => {
            const wrappedIndex =
                maxIndex === 0 ? 0 : ((index % (maxIndex + 1)) + (maxIndex + 1)) % (maxIndex + 1);
            setCurrentIndex(wrappedIndex);
        },
        [maxIndex]
    );

    const goNext = useCallback(() => goToSlide(currentIndex + 1), [currentIndex, goToSlide]);
    const goPrev = useCallback(() => goToSlide(currentIndex - 1), [currentIndex, goToSlide]);

    return (
        <section
            id="aktualnosci"
            ref={sectionRef}
            className="py-0 bg-transparent relative overflow-hidden"
        >
            <div className="max-w-[1400px] mx-auto px-4 sm:px-6 md:px-8 relative z-10">
                {/* Premium Header — Hero-style Glass Panel */}
                <motion.div
                    initial={shouldReduceAnimations ? false : { opacity: 0, y: 40 }}
                    animate={
                        shouldReduceAnimations ? undefined : isInView ? { opacity: 1, y: 0 } : {}
                    }
                    transition={
                        shouldReduceAnimations
                            ? undefined
                            : { duration: 0.8, ease: [0.22, 0.61, 0.36, 1] }
                    }
                    className="group relative max-w-[800px] mx-auto mb-16"
                >
                    {/* ═══ BORDER — Mask-based gradient stroke (1/3 of hero = ~5 px) ═══ */}
                    <div
                        aria-hidden
                        className="pointer-events-none absolute inset-0"
                        style={{
                            borderRadius: '2rem',
                            padding: '5px',
                            background: `linear-gradient(
                                148deg,
                                rgba(91, 59, 74, 0.55)     0%,
                                rgba(119, 82, 98, 0.55)   18%,
                                rgba(151, 124, 137, 0.55)  38%,
                                rgba(174, 145, 157, 0.55)  50%,
                                rgba(151, 124, 137, 0.55)  62%,
                                rgba(134, 104, 119, 0.55)  82%,
                                rgba(63, 33, 46, 0.55)    100%
                            )`,
                            WebkitMask:
                                'linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)',
                            WebkitMaskComposite: 'xor',
                            maskComposite: 'exclude',
                            zIndex: 10,
                        }}
                    />

                    {/* ═══ MAIN PANEL — warm off-white beige glass surface ═══ */}
                    <div
                        className="relative rounded-[2rem] overflow-hidden"
                        style={{
                            background: `linear-gradient(
                                160deg,
                                rgba(255, 253, 250, 0.78) 0%,
                                rgba(252, 248, 242, 0.74) 45%,
                                rgba(250, 245, 238, 0.70) 100%
                            )`,
                            backdropFilter: 'blur(28px) saturate(1.6) brightness(1.02)',
                            WebkitBackdropFilter: 'blur(28px) saturate(1.6) brightness(1.02)',
                            border: '1px solid rgba(206, 163, 120, 0.18)',
                            boxShadow:
                                '0 1px 0 rgba(255,255,255,0.88) inset, 0 6px 28px rgba(0,0,0,0.05)',
                            zIndex: 2,
                        }}
                    >
                        {/* Top decorative rule */}
                        <div
                            aria-hidden
                            className="absolute top-0 inset-x-0 h-px pointer-events-none"
                            style={{ background: NEWS_DECORATIVE_LINE_GRADIENT }}
                        />
                        {/* Bottom decorative rule */}
                        <div
                            aria-hidden
                            className="absolute bottom-0 inset-x-0 h-px pointer-events-none"
                            style={{ background: NEWS_DECORATIVE_LINE_GRADIENT }}
                        />

                        {/* Subtle inner radial highlight */}
                        <div
                            aria-hidden
                            className="absolute inset-0 rounded-[2rem] pointer-events-none"
                            style={{
                                background:
                                    'radial-gradient(ellipse at 50% 0%, rgba(255,255,255,0.15) 0%, transparent 60%)',
                            }}
                        />

                        <div className="relative z-10 p-6 md:p-8 lg:p-10">
                            <div className="space-y-6">
                                {/* Tag with plum decorative lines */}
                                <motion.div
                                    initial={{ opacity: 0, y: 8 }}
                                    animate={isInView ? { opacity: 1, y: 0 } : {}}
                                    transition={{
                                        duration: 0.32,
                                        delay: 0.08,
                                        ease: [0.22, 0.61, 0.36, 1],
                                    }}
                                    className="flex items-center justify-center gap-3"
                                >
                                    <div
                                        className="h-px w-8"
                                        style={{ background: NEWS_DECORATIVE_LINE_GRADIENT }}
                                    />
                                    <span
                                        className="font-sans text-xs font-medium uppercase"
                                        style={{
                                            letterSpacing: '0.22em',
                                            color: 'rgba(46, 25, 43, 0.55)',
                                        }}
                                    >
                                        {t('news.label', 'Aktualności')}
                                    </span>
                                    <div
                                        className="h-px w-8"
                                        style={{ background: NEWS_DECORATIVE_LINE_GRADIENT }}
                                    />
                                </motion.div>

                                {/* Title */}
                                <motion.h2
                                    initial={{ opacity: 0, y: 14 }}
                                    animate={isInView ? { opacity: 1, y: 0 } : {}}
                                    transition={{
                                        duration: 0.42,
                                        delay: 0.16,
                                        ease: [0.22, 0.61, 0.36, 1],
                                    }}
                                    className="font-script text-2xl sm:text-3xl md:text-4xl font-semibold tracking-tight leading-tight text-center"
                                    style={{ color: 'rgb(119, 82, 98)' }}
                                >
                                    {t('news.title')}
                                </motion.h2>

                                {/* Plum decorative divider */}
                                <motion.div
                                    className="flex justify-center"
                                    initial={{ opacity: 0, scaleX: 0 }}
                                    animate={isInView ? { opacity: 1, scaleX: 1 } : {}}
                                    transition={{
                                        duration: 0.5,
                                        delay: 0.24,
                                        ease: [0.22, 0.61, 0.36, 1],
                                    }}
                                    style={{ transformOrigin: 'center center' }}
                                >
                                    <div
                                        className="h-[2px] w-20 rounded-full"
                                        style={{
                                            background:
                                                'linear-gradient(90deg, transparent 0%, rgba(119, 82, 98, 0.5) 25%, rgba(91, 59, 74, 0.7) 50%, rgba(119, 82, 98, 0.5) 75%, transparent 100%)',
                                        }}
                                    />
                                </motion.div>

                                {/* Subtitle */}
                                <motion.p
                                    initial={{ opacity: 0, y: 10 }}
                                    animate={isInView ? { opacity: 1, y: 0 } : {}}
                                    transition={{ duration: 0.42, delay: 0.32 }}
                                    className="text-base sm:text-lg md:text-xl max-w-2xl mx-auto leading-relaxed font-light text-center"
                                    style={{ color: 'rgba(46, 25, 43, 0.70)' }}
                                >
                                    {t('news.subtitle', 'Najnowsze informacje z naszego centrum')}
                                </motion.p>

                                {/* CTA — hero-style pill */}
                                <motion.div
                                    className="flex justify-center pt-2"
                                    initial={{ opacity: 0, y: 14 }}
                                    animate={isInView ? { opacity: 1, y: 0 } : {}}
                                    transition={{
                                        duration: 0.34,
                                        delay: 0.4,
                                        ease: [0.22, 0.61, 0.36, 1],
                                    }}
                                >
                                    <TransitionLink
                                        to="/aktualnosci"
                                        className="group/cta relative inline-flex items-center gap-2 px-9 py-3.5 rounded-full overflow-hidden transition-all duration-300"
                                        style={{
                                            background: 'rgba(255, 252, 248, 0.88)',
                                            backdropFilter: 'blur(12px)',
                                            WebkitBackdropFilter: 'blur(12px)',
                                            border: '1px solid rgba(206, 163, 120, 0.32)',
                                            boxShadow:
                                                '0 2px 12px rgba(46, 25, 43, 0.06), 0 1px 0 rgba(255,255,255,0.9) inset',
                                        }}
                                    >
                                        <span
                                            className="relative z-10 flex items-center gap-2 font-medium text-sm uppercase"
                                            style={{
                                                letterSpacing: '0.14em',
                                                color: 'rgba(46, 25, 43, 0.75)',
                                                fontFamily: premiumUiSansFontFamily,
                                            }}
                                        >
                                            {t('news.seeAll')}
                                            <ChevronRight
                                                size={14}
                                                className="group-hover/cta:translate-x-0.5 transition-transform duration-200"
                                            />
                                        </span>
                                    </TransitionLink>
                                </motion.div>

                                {/* Bottom ornament — diamond dot motif */}
                                <motion.div
                                    className="flex justify-center"
                                    initial={{ opacity: 0 }}
                                    animate={isInView ? { opacity: 1 } : {}}
                                    transition={{ duration: 0.4, delay: 0.48 }}
                                >
                                    <div className="flex items-center gap-2">
                                        <div
                                            className="h-px w-7"
                                            style={{
                                                background:
                                                    'linear-gradient(to right, transparent, rgba(143, 116, 129, 0.30))',
                                            }}
                                        />
                                        <div
                                            className="w-1 h-1 rotate-45"
                                            style={{ background: NEWS_DECORATIVE_DOT_COLOR }}
                                        />
                                        <div
                                            className="h-px w-7"
                                            style={{
                                                background:
                                                    'linear-gradient(to left, transparent, rgba(143, 116, 129, 0.30))',
                                            }}
                                        />
                                    </div>
                                </motion.div>
                            </div>
                        </div>
                    </div>
                </motion.div>

                {/* News Cards Grid */}
                <LayoutGroup id="news-home-shared-elements">
                    {loading ? (
                        /* ── AMC-aligned skeleton ── */
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 md:gap-8">
                            {Array.from({ length: 3 }).map((_, i) => (
                                <motion.div
                                    key={i}
                                    initial={{ opacity: 0 }}
                                    animate={{ opacity: 1 }}
                                    transition={{ delay: i * 0.12 }}
                                    className="animate-pulse overflow-hidden rounded-[2rem]"
                                    style={{
                                        background:
                                            'linear-gradient(160deg, rgba(255,253,250,0.88) 0%, rgba(252,248,242,0.84) 45%, rgba(250,245,238,0.80) 100%)',
                                        border: '1px solid rgba(206,163,120,0.18)',
                                        boxShadow:
                                            '0 1px 0 rgba(255,255,255,0.88) inset, 0 4px 24px rgba(0,0,0,0.04)',
                                    }}
                                >
                                    <div
                                        className="aspect-[4/3]"
                                        style={{ background: 'rgba(174,145,157,0.10)' }}
                                    />
                                    <div className="p-7 space-y-4">
                                        <div
                                            className="h-4 rounded-full w-3/4"
                                            style={{ background: 'rgba(119,82,98,0.09)' }}
                                        />
                                        <div
                                            className="h-4 rounded-full w-1/2"
                                            style={{ background: 'rgba(119,82,98,0.06)' }}
                                        />
                                        <div className="space-y-2 pt-1">
                                            <div
                                                className="h-3 rounded-full w-full"
                                                style={{ background: 'rgba(46,25,43,0.05)' }}
                                            />
                                            <div
                                                className="h-3 rounded-full w-2/3"
                                                style={{ background: 'rgba(46,25,43,0.04)' }}
                                            />
                                        </div>
                                    </div>
                                </motion.div>
                            ))}
                        </div>
                    ) : articles.length === 0 ? null : (
                        <div className="relative">
                            {/* Desktop side navigation — AMC glass pill buttons */}
                            {articles.length > itemsPerView && (
                                <>
                                    <div className="absolute -left-5 top-1/2 -translate-y-1/2 z-20 hidden md:block">
                                        <motion.button
                                            onClick={goPrev}
                                            disabled={maxIndex === 0}
                                            whileHover={{ scale: 1.06 }}
                                            whileTap={{ scale: 0.95 }}
                                            aria-label={t('a11y.previous', 'Poprzednie')}
                                            className="flex h-11 w-11 items-center justify-center rounded-full transition-all duration-300 disabled:cursor-not-allowed disabled:opacity-30"
                                            style={{
                                                background: 'rgba(255,252,248,0.92)',
                                                backdropFilter: 'blur(12px)',
                                                WebkitBackdropFilter: 'blur(12px)',
                                                border: '1px solid rgba(206,163,120,0.32)',
                                                boxShadow:
                                                    '0 2px 12px rgba(46,25,43,0.06), 0 1px 0 rgba(255,255,255,0.90) inset',
                                            }}
                                        >
                                            <ChevronLeft
                                                size={18}
                                                style={{ color: 'rgba(119,82,98,0.80)' }}
                                            />
                                        </motion.button>
                                    </div>
                                    <div className="absolute -right-5 top-1/2 -translate-y-1/2 z-20 hidden md:block">
                                        <motion.button
                                            onClick={goNext}
                                            disabled={maxIndex === 0}
                                            whileHover={{ scale: 1.06 }}
                                            whileTap={{ scale: 0.95 }}
                                            aria-label={t('a11y.next', 'Następne')}
                                            className="flex h-11 w-11 items-center justify-center rounded-full transition-all duration-300 disabled:cursor-not-allowed disabled:opacity-30"
                                            style={{
                                                background: 'rgba(255,252,248,0.92)',
                                                backdropFilter: 'blur(12px)',
                                                WebkitBackdropFilter: 'blur(12px)',
                                                border: '1px solid rgba(206,163,120,0.32)',
                                                boxShadow:
                                                    '0 2px 12px rgba(46,25,43,0.06), 0 1px 0 rgba(255,255,255,0.90) inset',
                                            }}
                                        >
                                            <ChevronRight
                                                size={18}
                                                style={{ color: 'rgba(119,82,98,0.80)' }}
                                            />
                                        </motion.button>
                                    </div>
                                </>
                            )}

                            <div className="overflow-hidden">
                                <motion.div
                                    className="flex"
                                    style={{
                                        transform: `translateX(-${currentIndex * (100 / itemsPerView)}%)`,
                                        transitionProperty: 'transform',
                                        transitionTimingFunction: 'cubic-bezier(0.22, 1, 0.36, 1)',
                                        transitionDuration: shouldReduceAnimations
                                            ? '0ms'
                                            : '520ms',
                                    }}
                                >
                                    {articles.map((article, index) => (
                                        <motion.article
                                            key={article.id}
                                            initial={
                                                shouldReduceAnimations
                                                    ? false
                                                    : { opacity: 0, y: 24 }
                                            }
                                            animate={
                                                shouldReduceAnimations
                                                    ? undefined
                                                    : isInView
                                                      ? { opacity: 1, y: 0 }
                                                      : {}
                                            }
                                            transition={
                                                shouldReduceAnimations
                                                    ? undefined
                                                    : {
                                                          duration: 0.65,
                                                          delay: 0.4 + index * 0.1,
                                                          ease: [0.22, 0.61, 0.36, 1],
                                                      }
                                            }
                                            className="flex-shrink-0 px-3 md:px-4 group relative cursor-pointer"
                                            style={{ width: `${100 / itemsPerView}%` }}
                                            onClick={() => setSelectedItem(article)}
                                        >
                                            {/* Outer ambient glow — plum/champagne colour, appears on hover */}
                                            <div
                                                aria-hidden
                                                className="pointer-events-none absolute -inset-4 -z-10 rounded-[2.5rem] blur-3xl opacity-0 transition-opacity duration-700 group-hover:opacity-100"
                                                style={{
                                                    background:
                                                        'radial-gradient(ellipse at center, rgba(119,82,98,0.13) 0%, rgba(206,163,120,0.07) 60%, transparent 100%)',
                                                }}
                                            />

                                            {/* Gradient border via mask — mirrors FuturisticHeroPanel technique */}
                                            <div
                                                aria-hidden
                                                className="pointer-events-none absolute inset-0 opacity-60 transition-opacity duration-300 group-hover:opacity-100"
                                                style={{
                                                    borderRadius: '2rem',
                                                    padding: '1px',
                                                    background:
                                                        'linear-gradient(148deg, rgba(91,59,74,0.50) 0%, rgba(119,82,98,0.50) 18%, rgba(151,124,137,0.50) 38%, rgba(174,145,157,0.50) 50%, rgba(151,124,137,0.50) 62%, rgba(134,104,119,0.50) 82%, rgba(63,33,46,0.50) 100%)',
                                                    WebkitMask:
                                                        'linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)',
                                                    WebkitMaskComposite: 'xor',
                                                    maskComposite: 'exclude',
                                                }}
                                            />

                                            {/* Main glass panel — warm off-white beige, mirrors FuturisticHeroPanel */}
                                            <div
                                                className="relative h-full overflow-hidden rounded-[2rem] transition-shadow duration-500"
                                                style={{
                                                    background:
                                                        'linear-gradient(160deg, rgba(255,253,250,0.82) 0%, rgba(252,248,242,0.78) 45%, rgba(250,245,238,0.74) 100%)',
                                                    backdropFilter:
                                                        'blur(24px) saturate(1.45) brightness(1.01)',
                                                    WebkitBackdropFilter:
                                                        'blur(24px) saturate(1.45) brightness(1.01)',
                                                    border: '1px solid rgba(206,163,120,0.15)',
                                                    boxShadow:
                                                        '0 1px 0 rgba(255,255,255,0.88) inset, 0 4px 24px rgba(0,0,0,0.05)',
                                                }}
                                            >
                                                {/* Top decorative line — mirrors section header */}
                                                <div
                                                    aria-hidden
                                                    className="pointer-events-none absolute inset-x-0 top-0 h-px"
                                                    style={{
                                                        background: NEWS_DECORATIVE_LINE_GRADIENT,
                                                    }}
                                                />

                                                {/* Inner radial highlight — top bloom */}
                                                <div
                                                    aria-hidden
                                                    className="pointer-events-none absolute inset-0 rounded-[2rem]"
                                                    style={{
                                                        background:
                                                            'radial-gradient(ellipse at 50% 0%, rgba(255,255,255,0.13) 0%, transparent 55%)',
                                                    }}
                                                />

                                                <div className="relative z-10">
                                                    {/* Image container */}
                                                    <div className="relative aspect-[4/3] overflow-hidden rounded-t-[2rem]">
                                                        {article.image_url && (
                                                            <SharedElement
                                                                layoutId={`news-image-${getNewsLayoutKey(article)}`}
                                                                className="w-full h-full"
                                                            >
                                                                <div className="w-full h-full transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.05]">
                                                                    {/* #region agent log */}
                                                                    {typeof window !== 'undefined'
                                                                        ? (() => {
                                                                              fetch(
                                                                                  'http://127.0.0.1:7467/ingest/4d19e06f-8b2a-495f-bc81-df137284bb04',
                                                                                  {
                                                                                      method: 'POST',
                                                                                      headers: {
                                                                                          'Content-Type':
                                                                                              'application/json',
                                                                                          'X-Debug-Session-Id':
                                                                                              'c4f242',
                                                                                      },
                                                                                      body: JSON.stringify(
                                                                                          {
                                                                                              sessionId:
                                                                                                  'c4f242',
                                                                                              location:
                                                                                                  'NewsClient.tsx:articleCard',
                                                                                              message:
                                                                                                  'news card Image',
                                                                                              data: {
                                                                                                  hypothesisId:
                                                                                                      'H5',
                                                                                                  srcTail:
                                                                                                      article.image_url.slice(
                                                                                                          -64
                                                                                                      ),
                                                                                                  className:
                                                                                                      'w-full h-full object-cover',
                                                                                                  width: 800,
                                                                                                  height: 600,
                                                                                              },
                                                                                              timestamp:
                                                                                                  Date.now(),
                                                                                              runId:
                                                                                                  'pre-fix',
                                                                                          }
                                                                                      )
                                                                                  }
                                                                              ).catch(() => {});
                                                                              return null;
                                                                          })()
                                                                        : null}
                                                                    {/* #endregion */}
                                                                    <Image
                                                                        src={article.image_url}
                                                                        alt={article.title}
                                                                        className="w-full h-full object-cover"
                                                                        width={800}
                                                                        height={600}
                                                                        sizes="(max-width: 768px) 100vw, (max-width: 1280px) 33vw, 420px"
                                                                        quality={85}
                                                                        loading="lazy"
                                                                        unoptimized
                                                                    />
                                                                </div>
                                                            </SharedElement>
                                                        )}

                                                        {/* Overlay — soft plum vignette instead of flat black */}
                                                        <div
                                                            aria-hidden
                                                            className="pointer-events-none absolute inset-0"
                                                            style={{
                                                                background:
                                                                    'linear-gradient(to top, rgba(46,25,43,0.52) 0%, rgba(46,25,43,0.12) 42%, transparent 100%)',
                                                            }}
                                                        />

                                                        {/* Date badge — champagne glass pill */}
                                                        <div
                                                            className="absolute bottom-3 left-4 flex items-center gap-1.5"
                                                            style={{
                                                                background:
                                                                    'rgba(255,252,248,0.84)',
                                                                backdropFilter: 'blur(10px)',
                                                                WebkitBackdropFilter: 'blur(10px)',
                                                                border: '1px solid rgba(206,163,120,0.28)',
                                                                borderRadius: '100px',
                                                                padding: '4px 10px 4px 8px',
                                                                boxShadow:
                                                                    '0 1px 0 rgba(255,255,255,0.85) inset',
                                                            }}
                                                        >
                                                            <Calendar
                                                                size={11}
                                                                style={{
                                                                    color: 'rgba(119,82,98,0.72)',
                                                                }}
                                                            />
                                                            <span
                                                                className="text-xs font-medium tabular-nums"
                                                                style={{
                                                                    color: 'rgba(46,25,43,0.70)',
                                                                    fontFamily:
                                                                        premiumUiSansFontFamily,
                                                                    letterSpacing: '0.03em',
                                                                }}
                                                            >
                                                                {article.published_at
                                                                    ? new Date(
                                                                          article.published_at
                                                                      ).toLocaleDateString(
                                                                          'pl-PL',
                                                                          {
                                                                              day: '2-digit',
                                                                              month: 'short',
                                                                              year: 'numeric',
                                                                          }
                                                                      )
                                                                    : ''}
                                                            </span>
                                                        </div>
                                                    </div>

                                                    {/* Content */}
                                                    <div className="space-y-4 p-6 md:p-7">
                                                        <SharedElement
                                                            layoutId={`news-title-${getNewsLayoutKey(article)}`}
                                                        >
                                                            <h3
                                                                className="line-clamp-2 text-lg leading-snug md:text-xl"
                                                                style={{
                                                                    fontFamily:
                                                                        'var(--font-heading, serif)',
                                                                    fontWeight: 600,
                                                                    letterSpacing: '-0.01em',
                                                                    color: 'rgb(119, 82, 98)',
                                                                }}
                                                            >
                                                                {article.title}
                                                            </h3>
                                                        </SharedElement>

                                                        <p
                                                            className="line-clamp-3 text-sm leading-relaxed"
                                                            style={{
                                                                color: 'rgba(46, 25, 43, 0.62)',
                                                                fontFamily: premiumUiSansFontFamily,
                                                            }}
                                                        >
                                                            {article.excerpt}
                                                        </p>

                                                        {/* Champagne hairline divider */}
                                                        <div
                                                            aria-hidden
                                                            className="h-px w-full"
                                                            style={{
                                                                background:
                                                                    'linear-gradient(to right, rgba(206,163,120,0.28) 0%, rgba(206,163,120,0.08) 100%)',
                                                            }}
                                                        />

                                                        {/* Read more — always visible, refined */}
                                                        <div className="flex items-center justify-between">
                                                            <span
                                                                className="text-xs font-medium uppercase"
                                                                style={{
                                                                    letterSpacing: '0.14em',
                                                                    color: 'rgba(46,25,43,0.42)',
                                                                    fontFamily:
                                                                        premiumUiSansFontFamily,
                                                                }}
                                                            >
                                                                {t('news.readMore')}
                                                            </span>

                                                            {/* Champagne arrow circle */}
                                                            <div
                                                                className="flex h-7 w-7 items-center justify-center rounded-full transition-transform duration-300 group-hover:translate-x-0.5 group-hover:scale-110"
                                                                style={{
                                                                    background:
                                                                        'rgba(255,252,248,0.90)',
                                                                    border: '1px solid rgba(206,163,120,0.28)',
                                                                    boxShadow:
                                                                        '0 1px 0 rgba(255,255,255,0.85) inset',
                                                                }}
                                                            >
                                                                <ArrowRight
                                                                    size={13}
                                                                    style={{
                                                                        color: 'rgba(119,82,98,0.78)',
                                                                    }}
                                                                />
                                                            </div>
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>
                                        </motion.article>
                                    ))}
                                </motion.div>
                            </div>

                            {/* Mobile pagination — AMC dot indicators */}
                            {articles.length > itemsPerView && (
                                <div className="mt-8 flex items-center justify-center gap-4 md:hidden">
                                    <button
                                        type="button"
                                        onClick={goPrev}
                                        disabled={maxIndex === 0}
                                        className="flex h-9 w-9 items-center justify-center rounded-full transition-all duration-300 disabled:cursor-not-allowed disabled:opacity-25"
                                        style={{
                                            background: 'rgba(255,252,248,0.90)',
                                            border: '1px solid rgba(206,163,120,0.28)',
                                            boxShadow:
                                                '0 1px 6px rgba(46,25,43,0.05), 0 1px 0 rgba(255,255,255,0.85) inset',
                                        }}
                                        aria-label={t('a11y.previous', 'Poprzednie')}
                                    >
                                        <ChevronLeft
                                            size={16}
                                            style={{ color: 'rgba(119,82,98,0.75)' }}
                                        />
                                    </button>

                                    {/* Dot indicators — pill expands on active */}
                                    <div className="flex items-center gap-1.5" role="tablist">
                                        {Array.from({ length: maxIndex + 1 }).map((_, i) => (
                                            <button
                                                key={i}
                                                type="button"
                                                role="tab"
                                                aria-selected={i === currentIndex}
                                                aria-label={`Slajd ${i + 1}`}
                                                onClick={() => goToSlide(i)}
                                                className="rounded-full transition-all duration-300"
                                                style={{
                                                    width: i === currentIndex ? 20 : 6,
                                                    height: 6,
                                                    background:
                                                        i === currentIndex
                                                            ? 'rgba(119,82,98,0.72)'
                                                            : 'rgba(119,82,98,0.22)',
                                                }}
                                            />
                                        ))}
                                    </div>

                                    <button
                                        type="button"
                                        onClick={goNext}
                                        disabled={maxIndex === 0}
                                        className="flex h-9 w-9 items-center justify-center rounded-full transition-all duration-300 disabled:cursor-not-allowed disabled:opacity-25"
                                        style={{
                                            background: 'rgba(255,252,248,0.90)',
                                            border: '1px solid rgba(206,163,120,0.28)',
                                            boxShadow:
                                                '0 1px 6px rgba(46,25,43,0.05), 0 1px 0 rgba(255,255,255,0.85) inset',
                                        }}
                                        aria-label={t('a11y.next', 'Następne')}
                                    >
                                        <ChevronRight
                                            size={16}
                                            style={{ color: 'rgba(119,82,98,0.75)' }}
                                        />
                                    </button>
                                </div>
                            )}
                        </div>
                    )}

                    {selectedItem && (
                        <NewsModal
                            article={selectedItem}
                            sharedLayoutKey={getNewsLayoutKey(selectedItem)}
                            onClose={() => setSelectedItem(null)}
                        />
                    )}
                </LayoutGroup>
            </div>
        </section>
    );
};

export default NewsClient;
