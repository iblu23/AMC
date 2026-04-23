'use client';

import Image from 'next/image';
import { lazy, Suspense, useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { motion, AnimatePresence, LayoutGroup, useInView } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { useSectionPhotos } from '../hooks/useGallerySections';
import { useBreakpoint, usePerformanceMode } from '../hooks/useReducedMotion';
import {
    buildOptimizedImageUrl,
    buildOptimizedSrcSet,
    normalizeImageSource,
} from '../utils/responsiveImageUrl';
import {
    FEATURED_GALLERY_BACKGROUND_TRANSFORM,
    FEATURED_GALLERY_FRAME_ASPECT_RATIO,
    FEATURED_GALLERY_IMAGE_SIZES,
    FEATURED_GALLERY_IMAGE_WIDTHS,
    FEATURED_GALLERY_TRANSFORM,
} from '../utils/featuredGallerySettings';
import { SharedElement } from './motion/SharedElement';
import { markComponentReveal, markComponentSkeleton } from '@/lib/performance/perceivedTimingMarks';

const AUTOPLAY_MS = 5600;
const DRAG_THRESHOLD = 52;

const GalleryModal = lazy(() =>
    import('./GalleryModal').then((mod) => ({ default: mod.GalleryModal }))
);

const FeaturedGallery = () => {
    const { t } = useTranslation();
    const { photos, loading } = useSectionPhotos('home_featured');
    const { shouldReduceAnimations } = usePerformanceMode();
    const { isDesktop } = useBreakpoint();
    const sectionRef = useRef<HTMLDivElement>(null);
    const isInView = useInView(sectionRef, { once: true, amount: 0.2 });

    const images = useMemo(
        () =>
            photos.map((p) => ({
                url: normalizeImageSource(p.url),
                thumbnailUrl: normalizeImageSource(p.thumbnail_url ?? ''),
                alt: p.alt_text || 'Art Medical Center',
                width: p.width ?? 1080,
                height: p.height ?? 810,
            })),
        [photos]
    );

    const [current, setCurrent] = useState(0);
    const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
    const [isInteracting, setIsInteracting] = useState(false);
    const count = images.length;
    const galleryMinHeightClass = 'min-h-[210px] sm:min-h-[300px] lg:min-h-[380px]';
    const imageViewportPaddingClass = 'p-2.5 sm:p-3.5 lg:p-4';
    const aspectRatioStyle = isDesktop
        ? undefined
        : { aspectRatio: FEATURED_GALLERY_FRAME_ASPECT_RATIO.toString() };

    const getMainImageSrc = useCallback(
        (image: (typeof images)[number]) =>
            buildOptimizedImageUrl(image.url, 1600, 'jpeg', 82, FEATURED_GALLERY_TRANSFORM),
        []
    );

    const getBackgroundImageSrc = useCallback(
        (image: (typeof images)[number]) =>
            image.thumbnailUrl ||
            buildOptimizedImageUrl(
                image.url,
                960,
                'webp',
                35,
                FEATURED_GALLERY_BACKGROUND_TRANSFORM
            ),
        []
    );

    const next = useCallback(() => setCurrent((i) => (i + 1) % count), [count]);
    const prev = useCallback(() => setCurrent((i) => (i - 1 + count) % count), [count]);
    const openCurrent = useCallback(() => setSelectedIndex(current), [current]);

    const handleKeyDown = useCallback(
        (event: React.KeyboardEvent<HTMLDivElement>) => {
            if (count <= 1) {
                if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault();
                    openCurrent();
                }
                return;
            }

            if (event.key === 'ArrowRight') {
                event.preventDefault();
                next();
                return;
            }

            if (event.key === 'ArrowLeft') {
                event.preventDefault();
                prev();
                return;
            }

            if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                openCurrent();
            }
        },
        [count, next, prev, openCurrent]
    );

    const handleBlurCapture = useCallback((event: React.FocusEvent<HTMLDivElement>) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
            setIsInteracting(false);
        }
    }, []);

    useEffect(() => {
        if (count <= 1 || isInteracting || shouldReduceAnimations) return;
        const id = setInterval(next, AUTOPLAY_MS);
        return () => clearInterval(id);
    }, [count, next, isInteracting, shouldReduceAnimations]);

    useEffect(() => {
        if (loading) {
            markComponentSkeleton('featured-gallery');
            return;
        }

        markComponentReveal('featured-gallery');
    }, [loading]);

    return (
        <LayoutGroup id="featured-gallery-shared-elements">
            <motion.div
                ref={sectionRef}
                data-bp="featured-gallery"
                className={`featured-gallery-shell relative group w-full h-full lg:max-h-[74vh] ${galleryMinHeightClass}`}
                style={aspectRatioStyle}
                role="region"
                aria-label={t('gallery.featuredTitle', { defaultValue: 'Featured gallery' })}
                tabIndex={0}
                initial={shouldReduceAnimations ? false : { opacity: 0, y: 40 }}
                animate={shouldReduceAnimations ? undefined : isInView ? { opacity: 1, y: 0 } : {}}
                transition={
                    shouldReduceAnimations ? undefined : { duration: 0.8, ease: [0.22, 1, 0.36, 1] }
                }
                onMouseEnter={() => setIsInteracting(true)}
                onMouseLeave={() => setIsInteracting(false)}
                onFocusCapture={() => setIsInteracting(true)}
                onBlurCapture={handleBlurCapture}
                onKeyDown={handleKeyDown}
            >
                <div className="sr-only" aria-live="polite">
                    {count > 0
                        ? t('gallery.status', {
                              defaultValue: `Image ${current + 1} of ${count}`,
                          })
                        : t('gallery.empty', { defaultValue: 'No gallery images available' })}
                </div>

                {/* Layer 1: Ambient halo */}
                <div
                    className="absolute -inset-8 rounded-[2rem] sm:rounded-[2.4rem] lg:rounded-[2.8rem] blur-3xl group-hover:blur-[3.6rem] transition-all duration-700 pointer-events-none"
                    style={{
                        background:
                            'radial-gradient(120% 95% at 6% 12%, rgba(174,145,157,0.24) 0%, rgba(206,163,120,0.14) 44%, rgba(255,255,255,0.06) 100%)',
                        opacity: '0.4',
                    }}
                />

                {/* Layer 2: Brand border stroke */}
                <div className="absolute inset-0 rounded-[2rem] sm:rounded-[2.4rem] lg:rounded-[2.8rem] -z-10 pointer-events-none">
                    <div className="w-full h-full rounded-[2rem] sm:rounded-[2.4rem] lg:rounded-[2.8rem] p-px">
                        <div className="w-full h-full rounded-[2rem] sm:rounded-[2.4rem] lg:rounded-[2.8rem] bg-gradient-to-br from-[rgba(91,59,74,0.38)] via-[rgba(174,145,157,0.2)] to-[rgba(206,163,120,0.34)]" />
                    </div>
                </div>

                {/* Layer 3: Main glass panel */}
                <div
                    className={`relative w-full h-full lg:max-h-[74vh] ${galleryMinHeightClass} overflow-hidden rounded-[2rem] sm:rounded-[2.4rem] lg:rounded-[2.8rem] bg-[linear-gradient(160deg,rgba(255,253,250,0.78)_0%,rgba(252,248,242,0.72)_45%,rgba(250,245,238,0.66)_100%)] dark:bg-[linear-gradient(160deg,rgba(40,24,34,0.56)_0%,rgba(34,21,30,0.5)_45%,rgba(27,18,24,0.54)_100%)] backdrop-blur-[22px] shadow-[0_24px_72px_rgba(46,25,43,0.16)] border border-[rgba(206,163,120,0.24)] dark:border-white/10 group-hover:shadow-[0_28px_86px_rgba(46,25,43,0.22)] transition-all duration-500`}
                    style={aspectRatioStyle}
                >
                    <motion.div
                        aria-hidden="true"
                        className="absolute inset-0 pointer-events-none z-10"
                        style={{
                            background:
                                'linear-gradient(120deg, transparent 20%, rgba(206,163,120,0.2) 38%, rgba(255,253,250,0.44) 44%, rgba(206,163,120,0.24) 50%, transparent 64%)',
                            backgroundSize: '200% 100%',
                            opacity: 0.28,
                        }}
                        animate={
                            shouldReduceAnimations
                                ? undefined
                                : { backgroundPosition: ['180% 50%', '-180% 50%'] }
                        }
                        transition={
                            shouldReduceAnimations
                                ? undefined
                                : {
                                      duration: 7,
                                      ease: 'easeInOut',
                                      repeat: Infinity,
                                  }
                        }
                    />
                    <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-black/28 pointer-events-none z-10" />
                    <div className="absolute inset-0 rounded-[2rem] sm:rounded-[2.4rem] lg:rounded-[2.8rem] bg-gradient-to-tr from-white/20 via-transparent to-white/5 pointer-events-none z-10" />

                    {loading && (
                        <div
                            className="absolute inset-0 flex items-center justify-center px-4 sm:px-6"
                            aria-live="polite"
                            aria-busy="true"
                        >
                            <div className="w-full h-full max-h-[74vh] p-3 sm:p-4 lg:p-5">
                                <div className="h-full w-full rounded-[1.75rem] sm:rounded-[2rem] lg:rounded-[2.2rem] bg-gradient-to-br from-white/30 via-white/18 to-black/10 animate-pulse border border-white/20" />
                            </div>
                        </div>
                    )}

                    {!loading && count === 0 && (
                        <div className="absolute inset-0 flex items-center justify-center">
                            <p className="text-sm text-foreground/50 font-light">Galeria</p>
                        </div>
                    )}

                    {!loading && count > 0 && (
                        <>
                            <AnimatePresence mode="wait">
                                <motion.div
                                    key={current}
                                    className="absolute inset-0 w-full h-full"
                                    initial={
                                        shouldReduceAnimations ? false : { opacity: 0, scale: 1.02 }
                                    }
                                    animate={{ opacity: 1, scale: 1 }}
                                    exit={
                                        shouldReduceAnimations
                                            ? undefined
                                            : { opacity: 0, scale: 0.985 }
                                    }
                                    transition={
                                        shouldReduceAnimations
                                            ? undefined
                                            : { duration: 0.62, ease: [0.22, 1, 0.36, 1] }
                                    }
                                    drag={count > 1 && !shouldReduceAnimations ? 'x' : false}
                                    dragSnapToOrigin
                                    dragConstraints={{ left: 0, right: 0 }}
                                    dragElastic={0.08}
                                    whileDrag={{ cursor: 'grabbing' }}
                                    onDragEnd={(_, info) => {
                                        if (info.offset.x <= -DRAG_THRESHOLD) {
                                            next();
                                            return;
                                        }

                                        if (info.offset.x >= DRAG_THRESHOLD) {
                                            prev();
                                        }
                                    }}
                                >
                                    <div
                                        aria-hidden="true"
                                        className="absolute inset-0 scale-[1.08] opacity-45"
                                        style={{
                                            backgroundImage: `url("${getBackgroundImageSrc(images[current])}")`,
                                            backgroundPosition: 'center center',
                                            backgroundRepeat: 'no-repeat',
                                            backgroundSize: 'cover',
                                            filter: 'blur(26px)',
                                        }}
                                    />

                                    <div
                                        className={`absolute inset-0 z-[1] flex items-center justify-center ${imageViewportPaddingClass}`}
                                    >
                                        <button
                                            type="button"
                                            onClick={openCurrent}
                                            className="relative h-full w-full overflow-hidden rounded-[1.75rem] sm:rounded-[2rem] lg:rounded-[2.2rem] border border-white/25 bg-gradient-to-br from-white/20 via-white/10 to-black/12 text-left shadow-[0_28px_80px_rgba(46,25,43,0.22)] transition-transform duration-300 cursor-zoom-in touch-pan-y focus:outline-none focus-visible:ring-2 focus-visible:ring-[rgba(206,163,120,0.75)] focus-visible:ring-offset-2 focus-visible:ring-offset-black/30 fine-pointer:hover:scale-[1.004]"
                                            aria-label={t('gallery.openImage', {
                                                defaultValue: 'Open gallery image',
                                            })}
                                        >
                                            <div className="pointer-events-none absolute inset-0 z-[1] bg-gradient-to-b from-transparent via-transparent to-black/24" />
                                            <div className="pointer-events-none absolute left-4 top-4 z-[2] rounded-full border border-white/30 bg-[rgba(245,237,228,0.2)] px-3 py-1.5 text-[10px] sm:text-[11px] font-semibold uppercase tracking-[0.18em] text-white/92 backdrop-blur-md">
                                                {t('gallery.openViewer', {
                                                    defaultValue: 'Open View',
                                                })}
                                            </div>
                                            <SharedElement
                                                layoutId={`featured-gallery-image-${current}`}
                                                className="block h-full w-full overflow-hidden rounded-[1.75rem] sm:rounded-[2rem] lg:rounded-[2.2rem]"
                                            >
                                                <picture className="block h-full w-full overflow-hidden rounded-[1.75rem] sm:rounded-[2rem] lg:rounded-[2.2rem]">
                                                    <source
                                                        type="image/avif"
                                                        srcSet={buildOptimizedSrcSet(
                                                            images[current].url,
                                                            [...FEATURED_GALLERY_IMAGE_WIDTHS],
                                                            'avif',
                                                            undefined,
                                                            FEATURED_GALLERY_TRANSFORM
                                                        )}
                                                        sizes={FEATURED_GALLERY_IMAGE_SIZES}
                                                    />
                                                    <source
                                                        type="image/webp"
                                                        srcSet={buildOptimizedSrcSet(
                                                            images[current].url,
                                                            [...FEATURED_GALLERY_IMAGE_WIDTHS],
                                                            'webp',
                                                            undefined,
                                                            FEATURED_GALLERY_TRANSFORM
                                                        )}
                                                        sizes={FEATURED_GALLERY_IMAGE_SIZES}
                                                    />
                                                    <img
                                                        src={getMainImageSrc(images[current])}
                                                        alt={images[current].alt}
                                                        className="h-full w-full object-cover"
                                                        loading="lazy"
                                                        decoding="async"
                                                        width={images[current].width}
                                                        height={images[current].height}
                                                        style={{ objectPosition: 'center center' }}
                                                    />
                                                </picture>
                                            </SharedElement>
                                        </button>
                                    </div>
                                </motion.div>
                            </AnimatePresence>

                            <div className="absolute left-4 right-4 top-4 z-20 sm:left-6 sm:right-6 sm:top-6 flex items-start justify-between gap-4 pointer-events-none">
                                <div className="max-w-[70%] rounded-2xl border border-white/20 bg-black/18 backdrop-blur-md px-3 py-2 sm:px-4 sm:py-3">
                                    <p className="text-[10px] sm:text-[11px] uppercase tracking-[0.18em] text-white/72 font-medium">
                                        {t('gallery.featuredLabel', {
                                            defaultValue: 'Featured Cases',
                                        })}
                                    </p>
                                    <p className="mt-1 text-sm sm:text-base md:text-lg text-white/96 font-medium leading-tight">
                                        {images[current].alt}
                                    </p>
                                </div>

                                {count > 1 && (
                                    <div className="rounded-full border border-white/18 bg-black/22 px-3 py-1.5 backdrop-blur-md">
                                        <span className="text-[11px] sm:text-xs text-white/78 font-medium">
                                            {current + 1} / {count}
                                        </span>
                                    </div>
                                )}
                            </div>

                            {/* Navigation arrows */}
                            {count > 1 && (
                                <>
                                    <button
                                        onClick={prev}
                                        className="absolute left-2.5 sm:left-4 top-1/2 -translate-y-1/2 z-20 w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-[rgba(46,25,43,0.38)] backdrop-blur-md border border-white/30 flex items-center justify-center text-white/90 hover:bg-[rgba(46,25,43,0.58)] hover:scale-105 active:scale-95 transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-[rgba(206,163,120,0.78)]"
                                        aria-label="Previous image"
                                    >
                                        <svg
                                            className="w-5 h-5"
                                            fill="none"
                                            viewBox="0 0 24 24"
                                            stroke="currentColor"
                                            strokeWidth={2}
                                        >
                                            <path
                                                strokeLinecap="round"
                                                strokeLinejoin="round"
                                                d="M15 19l-7-7 7-7"
                                            />
                                        </svg>
                                        <div className="absolute inset-0 rounded-full opacity-0 hover:opacity-100 transition-opacity duration-200 -z-10 blur-md bg-gradient-to-r from-[rgba(174,145,157,0.35)] to-[rgba(206,163,120,0.4)]" />
                                    </button>
                                    <button
                                        onClick={next}
                                        className="absolute right-2.5 sm:right-4 top-1/2 -translate-y-1/2 z-20 w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-[rgba(46,25,43,0.38)] backdrop-blur-md border border-white/30 flex items-center justify-center text-white/90 hover:bg-[rgba(46,25,43,0.58)] hover:scale-105 active:scale-95 transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-[rgba(206,163,120,0.78)]"
                                        aria-label="Next image"
                                    >
                                        <svg
                                            className="w-5 h-5"
                                            fill="none"
                                            viewBox="0 0 24 24"
                                            stroke="currentColor"
                                            strokeWidth={2}
                                        >
                                            <path
                                                strokeLinecap="round"
                                                strokeLinejoin="round"
                                                d="M9 5l7 7-7 7"
                                            />
                                        </svg>
                                        <div className="absolute inset-0 rounded-full opacity-0 hover:opacity-100 transition-opacity duration-200 -z-10 blur-md bg-gradient-to-r from-[rgba(174,145,157,0.35)] to-[rgba(206,163,120,0.4)]" />
                                    </button>
                                </>
                            )}

                            {/* Thumbnail rail for desktop/tablet */}
                            {count > 1 && (
                                <div className="hidden sm:flex absolute bottom-4 left-4 right-4 z-20 items-center justify-center">
                                    <div className="max-w-[min(92%,46rem)] flex gap-2 rounded-2xl border border-white/18 bg-black/20 p-2 backdrop-blur-lg">
                                        {images.map((image, i) => (
                                            <button
                                                key={i}
                                                type="button"
                                                onClick={() => setCurrent(i)}
                                                aria-label={t('gallery.goToImage', {
                                                    index: i + 1,
                                                    defaultValue: 'Go to image {{index}}',
                                                })}
                                                className={`relative overflow-hidden rounded-xl border transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-[rgba(206,163,120,0.78)] ${
                                                    i === current
                                                        ? 'border-[rgba(206,163,120,0.76)] w-16 md:w-20 h-10 md:h-12 opacity-100 shadow-[0_0_0_1px_rgba(255,255,255,0.3)]'
                                                        : 'border-white/30 w-12 md:w-14 h-10 md:h-12 opacity-70 hover:opacity-95'
                                                }`}
                                            >
                                                <Image
                                                    src={getBackgroundImageSrc(image)}
                                                    alt=""
                                                    aria-hidden="true"
                                                    className="h-full w-full object-cover"
                                                    fill
                                                    sizes="80px"
                                                    loading="lazy"
                                                />
                                                <span className="pointer-events-none absolute inset-0 bg-black/20" />
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {/* Mobile indicator row */}
                            {count > 1 && (
                                <div className="sm:hidden absolute bottom-3 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2 px-3 py-1.5 rounded-full bg-black/25 backdrop-blur-md">
                                    {images.map((_, i) => (
                                        <button
                                            key={i}
                                            type="button"
                                            onClick={() => setCurrent(i)}
                                            aria-label={t('gallery.goToImage', {
                                                index: i + 1,
                                                defaultValue: 'Go to image {{index}}',
                                            })}
                                            className={`relative h-1.5 rounded-full transition-all duration-200 hover:scale-[1.15] ${
                                                i === current
                                                    ? 'w-7 bg-gradient-to-r from-[rgba(255,253,250,0.96)] to-[rgba(206,163,120,0.82)]'
                                                    : 'w-1.5 bg-white/46 hover:bg-white/68'
                                            }`}
                                        />
                                    ))}
                                    <span className="ml-1 text-[10px] uppercase tracking-[0.14em] text-white/72">
                                        {t('gallery.swipeHint', { defaultValue: 'Swipe' })}
                                    </span>
                                </div>
                            )}
                        </>
                    )}
                </div>
            </motion.div>

            {selectedIndex !== null && (
                <Suspense fallback={null}>
                    <GalleryModal
                        images={images.map((image) => image.url)}
                        imageAlts={images.map((image) => image.alt)}
                        initialIndex={selectedIndex}
                        isOpen={true}
                        sharedLayoutPrefix="featured-gallery-image"
                        onClose={() => setSelectedIndex(null)}
                    />
                </Suspense>
            )}
        </LayoutGroup>
    );
};

export default FeaturedGallery;
