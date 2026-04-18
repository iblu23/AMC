'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Image from 'next/image';
import { useSectionPhotos } from '@/hooks/useGallerySections';
import { useSectionBackground } from '@/hooks/useSectionBackground';
import { COUNTRY_CONFIG, type CountryCode } from './internationalData';
import {
    buildOptimizedImageUrl,
    buildOptimizedSrcSet,
    normalizeImageSource,
} from '@/utils/responsiveImageUrl';

const DEFAULT_SECTION_KEY = 'international_plastic_surgery_poland';
const DEFAULT_BACKGROUND_PAGE_KEY = 'international-plastic-surgery-poland';
const AUTOPLAY_MS = 5200;

const COUNTRY_GALLERY_MAP: Record<CountryCode, { sectionKey: string; pageKey: string }> = {
    de: {
        sectionKey: 'international_plastic_surgery_germany',
        pageKey: 'plastic-surgery-germany-patients',
    },
    gb: {
        sectionKey: 'international_plastic_surgery_uk',
        pageKey: 'plastic-surgery-uk-patients',
    },
    us: {
        sectionKey: 'international_plastic_surgery_usa',
        pageKey: 'plastic-surgery-usa-patients',
    },
};

type GalleryItem = {
    id: number;
    url: string;
    alt: string;
    width: number;
    height: number;
};

interface InternationalGalleryGridCarouselProps {
    country?: CountryCode;
}

export default function InternationalGalleryGridCarousel({
    country,
}: InternationalGalleryGridCarouselProps) {
    const galleryConfig = country
        ? COUNTRY_GALLERY_MAP[country]
        : {
              sectionKey: DEFAULT_SECTION_KEY,
              pageKey: DEFAULT_BACKGROUND_PAGE_KEY,
          };

    const { photos, loading: sectionLoading } = useSectionPhotos(galleryConfig.sectionKey);
    const { backgroundUrl } = useSectionBackground(galleryConfig.pageKey);
    const [activeIndex, setActiveIndex] = useState(0);
    const [isHovering, setIsHovering] = useState(false);

    const sectionItems = useMemo(
        () =>
            photos
                .map((photo) => {
                    const source = normalizeImageSource(photo.url);
                    if (!source) return null;
                    return {
                        id: photo.id,
                        url: source,
                        alt: photo.alt_text || photo.original_name || 'Art Medical Center',
                        width: photo.width ?? 1280,
                        height: photo.height ?? 860,
                    } satisfies GalleryItem;
                })
                .filter((item): item is GalleryItem => item !== null),
        [photos]
    );

    const items = sectionItems;
    const loading = sectionLoading;

    useEffect(() => {
        if (items.length === 0) {
            setActiveIndex(0);
            return;
        }
        if (activeIndex >= items.length) {
            setActiveIndex(0);
        }
    }, [activeIndex, items.length]);

    useEffect(() => {
        if (items.length <= 1 || isHovering) return;
        const timer = setInterval(() => {
            setActiveIndex((prev) => (prev + 1) % items.length);
        }, AUTOPLAY_MS);
        return () => clearInterval(timer);
    }, [isHovering, items.length]);

    const goPrev = useCallback(() => {
        setActiveIndex((prev) => (prev - 1 + items.length) % items.length);
    }, [items.length]);

    const goNext = useCallback(() => {
        setActiveIndex((prev) => (prev + 1) % items.length);
    }, [items.length]);

    return (
        <section className="relative py-20 md:py-28 overflow-hidden bg-transparent">
            <div
                className="absolute inset-0 opacity-[0.03]"
                style={{
                    background:
                        'radial-gradient(ellipse at 50% 20%, rgba(206, 162, 119, 0.45) 0%, transparent 68%)',
                }}
            />

            <div className="relative z-10 max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
                <div className="text-center mb-12">
                    <motion.p
                        initial={{ opacity: 0, y: 15 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true }}
                        className="text-xs uppercase tracking-[0.25em] font-medium mb-4"
                        style={{ color: '#cea277' }}
                    >
                        International Patient Gallery
                    </motion.p>
                    <motion.h2
                        initial={{ opacity: 0, y: 20 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true }}
                        transition={{ delay: 0.1 }}
                        className="font-serif text-3xl md:text-4xl font-light mb-4"
                        style={{ color: '#2d202c' }}
                    >
                        {country
                            ? `${COUNTRY_CONFIG[country].name} Patient Results & Recovery Experience`
                            : 'Clinic Results & Recovery Experience'}
                    </motion.h2>
                </div>

                <div
                    className="relative rounded-[2.5rem] overflow-hidden p-4 sm:p-6"
                    style={{
                        background:
                            'linear-gradient(135deg, rgba(255,255,255,0.72) 0%, rgba(255,255,255,0.5) 55%, rgba(250,236,216,0.34) 100%)',
                        border: '1px solid rgba(206, 162, 119, 0.18)',
                        backdropFilter: 'blur(16px)',
                    }}
                >
                    {backgroundUrl && (
                        <div
                            className="absolute inset-0 opacity-[0.16]"
                            style={{
                                backgroundImage: `url(${backgroundUrl})`,
                                backgroundSize: 'cover',
                                backgroundPosition: 'center',
                            }}
                        />
                    )}

                    <div
                        className="absolute inset-0"
                        style={{
                            background:
                                'linear-gradient(180deg, rgba(255,255,255,0.2) 0%, rgba(255,255,255,0.08) 45%, rgba(206, 162, 119, 0.08) 100%)',
                        }}
                    />

                    <div
                        className="relative z-10"
                        onMouseEnter={() => setIsHovering(true)}
                        onMouseLeave={() => setIsHovering(false)}
                    >
                        <div className="relative rounded-2xl overflow-hidden border border-[rgba(206,162,119,0.16)] min-h-[260px] sm:min-h-[360px]">
                            {loading && (
                                <div className="absolute inset-0 flex items-center justify-center bg-white/25">
                                    <div className="h-20 w-20 rounded-2xl bg-white/60 animate-pulse" />
                                </div>
                            )}

                            {!loading && items.length === 0 && (
                                <div className="absolute inset-0 flex items-center justify-center bg-white/20">
                                    <p
                                        className="text-sm"
                                        style={{ color: 'rgba(45, 32, 44, 0.7)' }}
                                    >
                                        Gallery will appear once media is added in Gallery Sections.
                                    </p>
                                </div>
                            )}

                            {!loading && items.length > 0 && (
                                <AnimatePresence mode="wait">
                                    <motion.div
                                        key={items[activeIndex].id}
                                        initial={{ opacity: 0, scale: 1.03 }}
                                        animate={{ opacity: 1, scale: 1 }}
                                        exit={{ opacity: 0, scale: 0.98 }}
                                        transition={{ duration: 0.5, ease: 'easeOut' }}
                                        className="absolute inset-0"
                                    >
                                        {/* Blurred backdrop fill for aspect ratio gaps */}
                                        <div
                                            aria-hidden="true"
                                            className="absolute inset-0"
                                            style={{
                                                backgroundImage: `url("${buildOptimizedImageUrl(items[activeIndex].url, 400, 'webp', 30)}")`,
                                                backgroundPosition: 'center center',
                                                backgroundRepeat: 'no-repeat',
                                                backgroundSize: 'cover',
                                                filter: 'blur(24px)',
                                                opacity: 0.4,
                                                transform: 'scale(1.08)',
                                            }}
                                        />
                                        <picture className="relative z-[1] block w-full h-full">
                                            <source
                                                type="image/avif"
                                                srcSet={buildOptimizedSrcSet(
                                                    items[activeIndex].url,
                                                    [640, 960, 1280, 1600],
                                                    'avif'
                                                )}
                                                sizes="(max-width: 768px) 100vw, 1200px"
                                            />
                                            <source
                                                type="image/webp"
                                                srcSet={buildOptimizedSrcSet(
                                                    items[activeIndex].url,
                                                    [640, 960, 1280, 1600],
                                                    'webp'
                                                )}
                                                sizes="(max-width: 768px) 100vw, 1200px"
                                            />
                                            <img
                                                src={buildOptimizedImageUrl(
                                                    items[activeIndex].url,
                                                    1280,
                                                    'jpeg',
                                                    82
                                                )}
                                                alt={items[activeIndex].alt}
                                                width={items[activeIndex].width}
                                                height={items[activeIndex].height}
                                                loading="eager"
                                                decoding="async"
                                                fetchPriority="high"
                                                className="w-full h-full object-contain p-2"
                                            />
                                        </picture>
                                    </motion.div>
                                </AnimatePresence>
                            )}

                            {items.length > 1 && (
                                <>
                                    <button
                                        type="button"
                                        onClick={goPrev}
                                        className="absolute left-3 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-white/25 backdrop-blur-md border border-white/35 text-[#2d202c] hover:bg-white/40 transition-all"
                                        aria-label="Previous image"
                                    >
                                        ‹
                                    </button>
                                    <button
                                        type="button"
                                        onClick={goNext}
                                        className="absolute right-3 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-white/25 backdrop-blur-md border border-white/35 text-[#2d202c] hover:bg-white/40 transition-all"
                                        aria-label="Next image"
                                    >
                                        ›
                                    </button>
                                </>
                            )}
                        </div>

                        {items.length > 1 && (
                            <div className="mt-4 grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-6 gap-2">
                                {items.slice(0, 6).map((item, index) => (
                                    <button
                                        key={item.id}
                                        type="button"
                                        onClick={() => setActiveIndex(index)}
                                        className={`relative rounded-xl overflow-hidden border transition-all ${
                                            index === activeIndex
                                                ? 'border-[rgba(206,162,119,0.55)] ring-1 ring-[rgba(206,162,119,0.35)]'
                                                : 'border-[rgba(206,162,119,0.22)]'
                                        }`}
                                    >
                                        {/* #region agent log */}
                                        {typeof window !== 'undefined'
                                            ? (() => {
                                                  fetch(
                                                      'http://127.0.0.1:7467/ingest/4d19e06f-8b2a-495f-bc81-df137284bb04',
                                                      {
                                                          method: 'POST',
                                                          headers: {
                                                              'Content-Type': 'application/json',
                                                              'X-Debug-Session-Id': 'c4f242',
                                                          },
                                                          body: JSON.stringify({
                                                              sessionId: 'c4f242',
                                                              location:
                                                                  'InternationalGalleryGridCarousel.tsx:thumbnail',
                                                              message: 'intl gallery thumb Image',
                                                              data: {
                                                                  hypothesisId: 'H1',
                                                                  index,
                                                                  srcTail: item.url.slice(-64),
                                                                  className:
                                                                      'w-full aspect-[4/3] object-cover',
                                                              },
                                                              timestamp: Date.now(),
                                                              runId: 'pre-fix',
                                                          }),
                                                      }
                                                  ).catch(() => {});
                                                  return null;
                                              })()
                                            : null}
                                        {/* #endregion */}
                                        <Image
                                            src={buildOptimizedImageUrl(item.url, 200, 'jpeg', 68)}
                                            alt={item.alt}
                                            width={200}
                                            height={150}
                                            className="w-full aspect-[4/3] object-cover"
                                            unoptimized
                                        />
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </section>
    );
}
