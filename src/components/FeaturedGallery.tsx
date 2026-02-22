import { useState, useEffect, useMemo, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useSectionPhotos } from '../hooks/useGallerySections';
import {
    buildOptimizedImageUrl,
    buildOptimizedSrcSet,
    normalizeImageSource,
} from '../utils/responsiveImageUrl';

const AUTOPLAY_MS = 5000;
const MIN_HEIGHT = 400;

const FeaturedGallery = () => {
    const { photos, loading } = useSectionPhotos('home_featured', { fallbackToImages: true });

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
    const count = images.length;

    const next = useCallback(() => setCurrent((i) => (i + 1) % count), [count]);
    const prev = useCallback(() => setCurrent((i) => (i - 1 + count) % count), [count]);

    useEffect(() => {
        if (count <= 1) return;
        const id = setInterval(next, AUTOPLAY_MS);
        return () => clearInterval(id);
    }, [count, next]);

    return (
        <motion.div
            data-bp="featured-gallery"
            className="relative group w-full h-full"
            style={{ minHeight: MIN_HEIGHT }}
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
            whileHover={{ scale: 1.01, y: -2, transition: { duration: 0.3, ease: 'easeOut' } }}
        >
            {/* Glow layers */}
            <div
                className="absolute -inset-6 rounded-[2.5rem] blur-3xl group-hover:blur-[3.5rem] transition-all duration-700 pointer-events-none"
                style={{
                    background:
                        'linear-gradient(135deg, var(--beige-iris-hex, #ede8f5) 0%, var(--beige-cashmere-hex, #f0e8ef) 50%, var(--beige-richest-hex, #cea277) 100%)',
                    opacity: 0.18,
                }}
            />
            <div
                className="absolute -inset-1 rounded-[1.25rem] blur-lg group-hover:blur-xl transition-all duration-300 pointer-events-none"
                style={{
                    background:
                        'linear-gradient(135deg, var(--glow-color-1-hex) 0%, var(--glow-color-2-hex) 100%)',
                    opacity: 'var(--glow-opacity, 0.35)',
                }}
            />

            {/* Glass frame */}
            <div
                className="relative w-full h-full overflow-hidden rounded-[1.25rem] bg-gradient-medical shadow-xl border border-primary/10 group-hover:shadow-2xl transition-all duration-300"
                style={{ minHeight: MIN_HEIGHT }}
            >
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
                        <AnimatePresence mode="wait">
                            <motion.div
                                key={current}
                                className="absolute inset-0 w-full h-full"
                                initial={{ opacity: 0, scale: 1.04 }}
                                animate={{ opacity: 1, scale: 1 }}
                                exit={{ opacity: 0, scale: 0.97 }}
                                transition={{ duration: 0.7, ease: 'easeInOut' }}
                            >
                                <picture>
                                    <source
                                        type="image/avif"
                                        srcSet={buildOptimizedSrcSet(
                                            images[current].url,
                                            [400, 800, 1200],
                                            'avif'
                                        )}
                                        sizes="(max-width: 640px) 100vw, (max-width: 1280px) 90vw, 1080px"
                                    />
                                    <source
                                        type="image/webp"
                                        srcSet={buildOptimizedSrcSet(
                                            images[current].url,
                                            [400, 800, 1200],
                                            'webp'
                                        )}
                                        sizes="(max-width: 640px) 100vw, (max-width: 1280px) 90vw, 1080px"
                                    />
                                    <img
                                        src={buildOptimizedImageUrl(
                                            images[current].url,
                                            800,
                                            'jpeg'
                                        )}
                                        alt={images[current].alt}
                                        className="absolute inset-0 w-full h-full object-cover"
                                        loading={current === 0 ? 'eager' : 'lazy'}
                                        decoding="async"
                                        width={images[current].width}
                                        height={images[current].height}
                                        fetchPriority={current === 0 ? 'high' : 'auto'}
                                    />
                                </picture>
                            </motion.div>
                        </AnimatePresence>

                        {/* Warm cinematic vignette */}
                        <div
                            className="absolute inset-0 pointer-events-none"
                            style={{
                                background:
                                    'radial-gradient(ellipse at center, transparent 40%, rgba(138,117,104,0.2) 100%), linear-gradient(to top, rgba(138,117,104,0.3) 0%, transparent 30%)',
                            }}
                        />

                        {/* Navigation arrows */}
                        {count > 1 && (
                            <>
                                <button
                                    onClick={prev}
                                    className="absolute left-2 top-1/2 -translate-y-1/2 z-10 w-8 h-8 rounded-full bg-black/30 backdrop-blur-sm flex items-center justify-center text-white/80 hover:bg-black/50 hover:text-white transition-all"
                                    aria-label="Previous image"
                                >
                                    <svg
                                        className="w-4 h-4"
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
                                </button>
                                <button
                                    onClick={next}
                                    className="absolute right-2 top-1/2 -translate-y-1/2 z-10 w-8 h-8 rounded-full bg-black/30 backdrop-blur-sm flex items-center justify-center text-white/80 hover:bg-black/50 hover:text-white transition-all"
                                    aria-label="Next image"
                                >
                                    <svg
                                        className="w-4 h-4"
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
                                </button>
                            </>
                        )}

                        {/* Dot indicators */}
                        {count > 1 && (
                            <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-10 flex gap-1.5">
                                {images.map((_, i) => (
                                    <button
                                        key={i}
                                        onClick={() => setCurrent(i)}
                                        className={`h-2 rounded-full transition-all duration-300 ${
                                            i === current
                                                ? 'bg-white w-5'
                                                : 'w-2 bg-white/50 hover:bg-white/70'
                                        }`}
                                        aria-label={`Go to image ${i + 1}`}
                                    />
                                ))}
                            </div>
                        )}
                    </>
                )}
            </div>
        </motion.div>
    );
};

export default FeaturedGallery;
