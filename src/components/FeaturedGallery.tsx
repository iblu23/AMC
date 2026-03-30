'use client';

import dynamic from 'next/dynamic';
import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { motion, AnimatePresence, LayoutGroup, useInView } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { useSectionPhotos } from '../hooks/useGallerySections';
import { useBreakpoint, usePerformanceMode } from '../hooks/useReducedMotion';
import {
    buildOptimizedImageUrl,
    buildOptimizedSrcSet,
    normalizeImageSource,
} from '../utils/responsiveImageUrl';
import { getFeaturedGalleryLayout } from '../utils/galleryImageLayout';
import { SharedElement } from './motion/SharedElement';

const AUTOPLAY_MS = 5000;

const GalleryModal = dynamic(() => import('./GalleryModal').then((mod) => mod.GalleryModal), {
    ssr: false,
    loading: () => null,
});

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
                alt: p.alt_text || 'Art Medical Center',
                width: p.width ?? 1080,
                height: p.height ?? 810,
            })),
        [photos]
    );

    const [current, setCurrent] = useState(0);
    const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
    const [isHovering, setIsHovering] = useState(false);
    const count = images.length;
    const currentImage = count > 0 ? images[current] : null;
    const galleryLayout = useMemo(
        () => getFeaturedGalleryLayout(currentImage?.width, currentImage?.height),
        [currentImage?.height, currentImage?.width]
    );
    const previewAspectRatio = galleryLayout.aspectRatio;
    const galleryMinHeightClass = galleryLayout.isPortrait
        ? 'min-h-[100px] sm:min-h-[124px] lg:min-h-[150px]'
        : 'min-h-[90px] sm:min-h-[114px] lg:min-h-[134px]';
    const imageViewportPaddingClass = galleryLayout.isPortrait
        ? 'p-3 sm:p-4 lg:p-5'
        : 'p-3 sm:p-4 lg:p-5';
    const imageObjectFitClass =
        galleryLayout.imageFit === 'cover' ? 'object-cover' : 'object-contain';
    const imageObjectPosition = galleryLayout.isPortrait ? 'center top' : 'center center';
    const aspectRatioStyle = isDesktop ? undefined : { aspectRatio: previewAspectRatio.toString() };

    const next = useCallback(() => setCurrent((i) => (i + 1) % count), [count]);
    const prev = useCallback(() => setCurrent((i) => (i - 1 + count) % count), [count]);

    useEffect(() => {
        if (count <= 1 || isHovering || shouldReduceAnimations) return;
        const id = setInterval(next, AUTOPLAY_MS);
        return () => clearInterval(id);
    }, [count, next, isHovering, shouldReduceAnimations]);

    return (
        <LayoutGroup id="featured-gallery-shared-elements">
            <motion.div
                ref={sectionRef}
                data-bp="featured-gallery"
                className={`relative group w-full h-full lg:max-h-[70vh] ${galleryMinHeightClass}`}
                style={aspectRatioStyle}
                initial={shouldReduceAnimations ? false : { opacity: 0, y: 40 }}
                animate={shouldReduceAnimations ? undefined : isInView ? { opacity: 1, y: 0 } : {}}
                transition={
                    shouldReduceAnimations ? undefined : { duration: 0.8, ease: [0.22, 1, 0.36, 1] }
                }
                onMouseEnter={() => setIsHovering(true)}
                onMouseLeave={() => setIsHovering(false)}
            >
                {/* Layer 1: Outer glow - Premium hero style */}
                <div
                    className="absolute -inset-8 rounded-[3rem] blur-3xl group-hover:blur-[4rem] transition-all duration-700 pointer-events-none"
                    style={{
                        background:
                            'linear-gradient(135deg, rgba(139, 92, 246, 0.1) 0%, rgba(206, 162, 119, 0.08) 50%, rgba(255, 255, 255, 0.05) 100%)',
                        opacity: '0.25',
                    }}
                />

                {/* Layer 2: Gradient border */}
                <div className="absolute inset-0 rounded-[3rem] -z-10 pointer-events-none">
                    <div className="w-full h-full rounded-[3rem] p-px">
                        <div className="w-full h-full rounded-[3rem] bg-gradient-to-br from-white/35 via-white/12 to-white/25 dark:from-white/2 dark:via-white/08 dark:to-white/15" />
                    </div>
                </div>

                {/* Layer 3: Main glass panel */}
                <div
                    className={`relative w-full h-full lg:max-h-[70vh] ${galleryMinHeightClass} overflow-hidden rounded-[3rem] bg-gradient-to-br from-white/40 via-white/25 to-white/35 dark:from-white/08 dark:via-white/04 dark:to-white/06 backdrop-blur-[20px] shadow-2xl border border-white/15 dark:border-white/05 group-hover:shadow-xl transition-all duration-500 fine-pointer:hover:scale-[1.005] fine-pointer:hover:-translate-y-0.5`}
                    style={aspectRatioStyle}
                >
                    {/* Inner shimmer layers */}
                    <div className="absolute inset-0 bg-gradient-to-br from-white/25 via-transparent to-transparent opacity-20 pointer-events-none z-10" />
                    <div className="absolute inset-0 rounded-[3rem] bg-gradient-to-tl from-white/08 via-transparent to-transparent opacity-15 pointer-events-none z-10" />

                    {loading && (
                        <div className="absolute inset-0 flex items-center justify-center">
                            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
                        </div>
                    )}

                    {!loading && count === 0 && (
                        <div className="absolute inset-0 flex items-center justify-center">
                            <p className="text-sm text-foreground/50 font-light">Galeria</p>
                        </div>
                    )}

                    {!loading && count > 0 && (
                        <>
                            {shouldReduceAnimations ? (
                                <div className="absolute inset-0 w-full h-full">
                                    <div
                                        aria-hidden="true"
                                        className="absolute inset-0 scale-[1.08] opacity-40"
                                        style={{
                                            backgroundImage: `url("${buildOptimizedImageUrl(images[current].url, 800, 'webp', 35)}")`,
                                            backgroundPosition: 'center center',
                                            backgroundRepeat: 'no-repeat',
                                            backgroundSize: 'cover',
                                            filter: 'blur(28px)',
                                        }}
                                    />
                                    <div
                                        className={`absolute inset-0 z-[1] flex items-center justify-center ${imageViewportPaddingClass}`}
                                    >
                                        <button
                                            type="button"
                                            onClick={() => setSelectedIndex(current)}
                                            className="relative h-full w-full overflow-hidden rounded-[2.35rem] border border-white/18 bg-gradient-to-br from-white/18 via-white/8 to-black/10 text-left shadow-[0_24px_80px_rgba(46,25,43,0.16)] transition-transform duration-300 cursor-zoom-in focus:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
                                            aria-label={t('gallery.openImage', {
                                                defaultValue: 'Open gallery image',
                                            })}
                                        >
                                            <div className="pointer-events-none absolute inset-0 z-[1] bg-gradient-to-br from-white/18 via-transparent to-black/10" />
                                            <div className="pointer-events-none absolute left-4 top-4 z-[2] rounded-full border border-white/20 bg-[rgba(245,237,228,0.18)] px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-white/90 backdrop-blur-md">
                                                {t('gallery.openViewer', {
                                                    defaultValue: 'Open View',
                                                })}
                                            </div>
                                            <SharedElement
                                                layoutId={`featured-gallery-image-${current}`}
                                                className="block h-full w-full overflow-hidden rounded-[2.35rem]"
                                            >
                                                <picture className="block h-full w-full overflow-hidden rounded-[2.35rem]">
                                                    <source
                                                        type="image/avif"
                                                        srcSet={buildOptimizedSrcSet(
                                                            images[current].url,
                                                            [640, 960, 1280, 1600],
                                                            'avif'
                                                        )}
                                                        sizes="(max-width: 640px) 100vw, (max-width: 1280px) 90vw, 1400px"
                                                    />
                                                    <source
                                                        type="image/webp"
                                                        srcSet={buildOptimizedSrcSet(
                                                            images[current].url,
                                                            [640, 960, 1280, 1600],
                                                            'webp'
                                                        )}
                                                        sizes="(max-width: 640px) 100vw, (max-width: 1280px) 90vw, 1400px"
                                                    />
                                                    <img
                                                        src={buildOptimizedImageUrl(
                                                            images[current].url,
                                                            1280,
                                                            'jpeg',
                                                            82
                                                        )}
                                                        alt={images[current].alt}
                                                        className={`h-full w-full ${imageObjectFitClass}`}
                                                        loading="lazy"
                                                        decoding="async"
                                                        width={images[current].width}
                                                        height={images[current].height}
                                                        style={{
                                                            objectPosition: imageObjectPosition,
                                                        }}
                                                    />
                                                </picture>
                                            </SharedElement>
                                        </button>
                                    </div>
                                </div>
                            ) : (
                                <AnimatePresence>
                                    <motion.div
                                        key={current}
                                        className="absolute inset-0 w-full h-full"
                                        initial={{ opacity: 0, scale: 1.05 }}
                                        animate={{ opacity: 1, scale: 1 }}
                                        exit={{ opacity: 0, scale: 0.97 }}
                                        transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
                                    >
                                        <div
                                            aria-hidden="true"
                                            className="absolute inset-0 scale-[1.08] opacity-40"
                                            style={{
                                                backgroundImage: `url("${buildOptimizedImageUrl(images[current].url, 800, 'webp', 35)}")`,
                                                backgroundPosition: 'center center',
                                                backgroundRepeat: 'no-repeat',
                                                backgroundSize: 'cover',
                                                filter: 'blur(28px)',
                                            }}
                                        />

                                        <div
                                            className={`absolute inset-0 z-[1] flex items-center justify-center ${imageViewportPaddingClass}`}
                                        >
                                            <button
                                                type="button"
                                                onClick={() => setSelectedIndex(current)}
                                                className="relative h-full w-full overflow-hidden rounded-[2.35rem] border border-white/18 bg-gradient-to-br from-white/18 via-white/8 to-black/10 text-left shadow-[0_24px_80px_rgba(46,25,43,0.16)] transition-transform duration-300 cursor-zoom-in focus:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
                                                aria-label={t('gallery.openImage', {
                                                    defaultValue: 'Open gallery image',
                                                })}
                                            >
                                                <div className="pointer-events-none absolute inset-0 z-[1] bg-gradient-to-br from-white/18 via-transparent to-black/10" />
                                                <div className="pointer-events-none absolute left-4 top-4 z-[2] rounded-full border border-white/20 bg-[rgba(245,237,228,0.18)] px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-white/90 backdrop-blur-md">
                                                    {t('gallery.openViewer', {
                                                        defaultValue: 'Open View',
                                                    })}
                                                </div>
                                                <SharedElement
                                                    layoutId={`featured-gallery-image-${current}`}
                                                    className="block h-full w-full overflow-hidden rounded-[2.35rem]"
                                                >
                                                    <picture className="block h-full w-full overflow-hidden rounded-[2.35rem]">
                                                        <source
                                                            type="image/avif"
                                                            srcSet={buildOptimizedSrcSet(
                                                                images[current].url,
                                                                [640, 960, 1280, 1600],
                                                                'avif'
                                                            )}
                                                            sizes="(max-width: 640px) 100vw, (max-width: 1280px) 90vw, 1400px"
                                                        />
                                                        <source
                                                            type="image/webp"
                                                            srcSet={buildOptimizedSrcSet(
                                                                images[current].url,
                                                                [640, 960, 1280, 1600],
                                                                'webp'
                                                            )}
                                                            sizes="(max-width: 640px) 100vw, (max-width: 1280px) 90vw, 1400px"
                                                        />
                                                        <img
                                                            src={buildOptimizedImageUrl(
                                                                images[current].url,
                                                                1280,
                                                                'jpeg',
                                                                82
                                                            )}
                                                            alt={images[current].alt}
                                                            className={`h-full w-full ${imageObjectFitClass}`}
                                                            loading="lazy"
                                                            decoding="async"
                                                            width={images[current].width}
                                                            height={images[current].height}
                                                            style={{
                                                                objectPosition: imageObjectPosition,
                                                            }}
                                                        />
                                                    </picture>
                                                </SharedElement>
                                            </button>
                                        </div>
                                    </motion.div>
                                </AnimatePresence>
                            )}

                            {/* Warm cinematic vignette - premium */}
                            <div
                                className="absolute inset-0 pointer-events-none z-10"
                                style={{
                                    background:
                                        'radial-gradient(ellipse at center, transparent 35%, rgba(0,0,0,0.25) 100%), linear-gradient(to top, rgba(0,0,0,0.35) 0%, transparent 35%)',
                                }}
                            />

                            {/* Premium Navigation arrows - CSS transitions for perf */}
                            {count > 1 && (
                                <>
                                    <button
                                        onClick={prev}
                                        className="absolute left-3 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-white/20 backdrop-blur-md border border-white/30 flex items-center justify-center text-white/90 hover:bg-white/35 hover:scale-110 active:scale-95 transition-all duration-300"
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
                                        <div className="absolute inset-0 rounded-full opacity-0 hover:opacity-100 transition-opacity duration-300 -z-10 blur-md bg-gradient-to-r from-primary/30 to-accent/30" />
                                    </button>
                                    <button
                                        onClick={next}
                                        className="absolute right-3 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-white/20 backdrop-blur-md border border-white/30 flex items-center justify-center text-white/90 hover:bg-white/35 hover:scale-110 active:scale-95 transition-all duration-300"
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
                                        <div className="absolute inset-0 rounded-full opacity-0 hover:opacity-100 transition-opacity duration-300 -z-10 blur-md bg-gradient-to-r from-primary/30 to-accent/30" />
                                    </button>
                                </>
                            )}

                            {/* Premium Dot indicators - CSS transitions for perf */}
                            {count > 1 && (
                                <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20 flex gap-2 px-3 py-1.5 rounded-full bg-black/20 backdrop-blur-md">
                                    {images.map((_, i) => (
                                        <button
                                            key={i}
                                            type="button"
                                            onClick={() => setCurrent(i)}
                                            aria-label={t('gallery.goToImage', {
                                                index: i + 1,
                                                defaultValue: 'Go to image {{index}}',
                                            })}
                                            className={`relative h-1.5 rounded-full transition-all duration-300 hover:scale-[1.2] ${
                                                i === current
                                                    ? 'w-8 bg-gradient-to-r from-white to-white/80'
                                                    : 'w-1.5 bg-white/40 hover:bg-white/60'
                                            }`}
                                        />
                                    ))}
                                </div>
                            )}

                            {/* Image counter */}
                            {count > 1 && (
                                <div className="absolute top-4 right-4 z-20 px-3 py-1 rounded-full bg-black/20 backdrop-blur-md">
                                    <span className="text-xs text-white/70 font-light">
                                        {current + 1} / {count}
                                    </span>
                                </div>
                            )}
                        </>
                    )}
                </div>
            </motion.div>

            {selectedIndex !== null && (
                <GalleryModal
                    images={images.map((image) => image.url)}
                    imageAlts={images.map((image) => image.alt)}
                    initialIndex={selectedIndex}
                    isOpen={true}
                    sharedLayoutPrefix="featured-gallery-image"
                    onClose={() => setSelectedIndex(null)}
                />
            )}
        </LayoutGroup>
    );
};

export default FeaturedGallery;
