import { useState, useEffect, useMemo, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useSectionPhotos } from '../hooks/useGallerySections';
import { GlassPanel } from './shared/GlassPanel';

const AUTOPLAY_MS = 5000;

const FeaturedGallery = () => {
    const { photos, loading } = useSectionPhotos('home_featured', { fallbackToImages: true });

    const images = useMemo(
        () =>
            photos.map((p) => ({
                url: p.url.startsWith('/') || p.url.startsWith('http') ? p.url : `/${p.url}`,
                alt: p.alt_text || 'Art Medical Center',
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

    if (loading) {
        return (
            <GlassPanel
                className="h-full min-h-[400px]"
                showDecorations={false}
                hoverScale={1.01}
                hoverY={-2}
            >
                <div className="w-full h-full min-h-[400px] flex items-center justify-center">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
                </div>
            </GlassPanel>
        );
    }

    if (count === 0) {
        return (
            <GlassPanel
                className="h-full min-h-[400px]"
                showDecorations={false}
                hoverScale={1.01}
                hoverY={-2}
            >
                <div className="w-full h-full min-h-[400px] flex items-center justify-center">
                    <p className="text-sm text-foreground/50 font-light">Galeria</p>
                </div>
            </GlassPanel>
        );
    }

    return (
        <GlassPanel
            data-bp="featured-gallery"
            className="h-full min-h-[400px]"
            showDecorations={false}
            hoverScale={1.01}
            hoverY={-2}
        >
            <div className="relative w-full h-full min-h-[400px] overflow-hidden rounded-[1.5rem]">
                <AnimatePresence mode="wait">
                    <motion.img
                        key={current}
                        src={images[current].url}
                        alt={images[current].alt}
                        className="absolute inset-0 w-full h-full object-cover"
                        width={600}
                        height={800}
                        loading={current === 0 ? 'eager' : 'lazy'}
                        decoding="async"
                        initial={{ opacity: 0, scale: 1.04 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.97 }}
                        transition={{ duration: 0.7, ease: 'easeInOut' }}
                    />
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
                                className={`w-2 h-2 rounded-full transition-all duration-300 ${
                                    i === current ? 'bg-white w-5' : 'bg-white/50 hover:bg-white/70'
                                }`}
                                aria-label={`Go to image ${i + 1}`}
                            />
                        ))}
                    </div>
                )}
            </div>
        </GlassPanel>
    );
};

export default FeaturedGallery;
