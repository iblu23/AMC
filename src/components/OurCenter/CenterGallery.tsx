'use client';

import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import Image from 'next/image';
import { motion, AnimatePresence, useInView } from 'framer-motion';
import { useSectionPhotos } from '../../hooks/useGallerySections';
import { buildOptimizedImageUrl, normalizeImageSource } from '../../utils/responsiveImageUrl';

const ROTATE_MS = 5000;
const SLOT_COUNT = 4;

const CenterGallery = () => {
    const { photos, loading } = useSectionPhotos('our_center');
    const sectionRef = useRef<HTMLDivElement>(null);
    const isInView = useInView(sectionRef, { once: true, amount: 0.2 });

    const images = useMemo(
        () =>
            photos.map((p) => ({
                url: normalizeImageSource(p.url),
                thumbnailUrl: normalizeImageSource(p.thumbnail_url ?? ''),
                originalUrl: normalizeImageSource(p.original_url ?? ''),
                alt: p.alt_text || 'Art Medical Center',
            })),
        [photos]
    );

    const count = images.length;
    const visibleCount = Math.min(SLOT_COUNT, count);

    const buildSlots = useCallback(
        (offset: number) => Array.from({ length: visibleCount }, (_, i) => (offset + i) % count),
        [visibleCount, count]
    );

    const [offset, setOffset] = useState(0);
    const slots = useMemo(() => (count > 0 ? buildSlots(offset) : []), [count, offset, buildSlots]);

    useEffect(() => {
        if (count <= SLOT_COUNT) return;
        const id = setInterval(() => setOffset((o) => (o + SLOT_COUNT) % count), ROTATE_MS);
        return () => clearInterval(id);
    }, [count]);

    useEffect(() => {
        if (count === 0) {
            setOffset(0);
            return;
        }

        setOffset((currentOffset) => currentOffset % count);
    }, [count]);

    const slotConfig: Array<{
        colSpan: string;
        height: string;
        radius: string;
        alt: string;
        w: number;
        h: number;
    }> = [
        {
            colSpan: 'col-span-2',
            height: 'h-80',
            radius: 'rounded-[2.5rem]',
            alt: 'Sala Operacyjna AMC',
            w: 800,
            h: 600,
        },
        {
            colSpan: '',
            height: 'h-48',
            radius: 'rounded-[2rem]',
            alt: 'Sprzęt Medyczny',
            w: 400,
            h: 300,
        },
        {
            colSpan: '',
            height: 'h-48',
            radius: 'rounded-[2rem]',
            alt: 'Nowoczesny Sprzęt',
            w: 400,
            h: 300,
        },
        {
            colSpan: 'col-span-2',
            height: 'h-64',
            radius: 'rounded-[2rem]',
            alt: 'Gabinet Zabiegowy',
            w: 800,
            h: 400,
        },
    ];

    const getTileSource = useCallback(
        (
            image: { url: string; thumbnailUrl: string; originalUrl: string; alt: string },
            width: number,
            height: number,
            quality: number
        ) => {
            const source = image.originalUrl || image.url || image.thumbnailUrl;
            if (!source) {
                return '';
            }

            if (!image.originalUrl && image.thumbnailUrl) {
                return image.thumbnailUrl;
            }

            return buildOptimizedImageUrl(source, width, 'webp', quality, {
                height,
                fit: 'cover',
                position: 'attention',
            });
        },
        []
    );

    const getBackdropSource = useCallback(
        (
            image: { url: string; thumbnailUrl: string; originalUrl: string; alt: string },
            width: number,
            height: number
        ) => {
            if (image.thumbnailUrl) {
                return image.thumbnailUrl;
            }

            const source = image.originalUrl || image.url;
            if (!source) {
                return '';
            }

            return buildOptimizedImageUrl(source, width, 'webp', 35, {
                height,
                fit: 'cover',
                position: 'attention',
            });
        },
        []
    );

    return (
        <motion.div
            ref={sectionRef}
            data-bp="center-gallery"
            className="relative group w-full min-h-[600px]"
            initial={{ opacity: 0, y: 40 }}
            animate={isInView ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
        >
            {/* Layer 1: Outer glow - Premium hero style */}
            <div
                className="absolute -inset-6 rounded-[3rem] blur-3xl group-hover:blur-[4rem] transition-all duration-700 pointer-events-none"
                style={{
                    background:
                        'linear-gradient(135deg, rgba(139, 92, 246, 0.1) 0%, rgba(206, 162, 119, 0.08) 50%, rgba(255, 255, 255, 0.05) 100%)',
                    opacity: '0.2',
                }}
            />

            {/* Layer 2: Gradient border */}
            <div className="absolute inset-0 rounded-[3rem] -z-10 pointer-events-none">
                <div className="w-full h-full rounded-[3rem] p-px">
                    <div className="w-full h-full rounded-[3rem] bg-gradient-to-br from-white/35 via-white/12 to-white/25 dark:from-white/2 dark:via-white/08 dark:to-white/15" />
                </div>
            </div>

            {/* Layer 3: Main glass panel */}
            <div className="relative min-h-[600px] overflow-hidden rounded-[3rem] bg-gradient-to-br from-white/40 via-white/25 to-white/35 dark:from-white/08 dark:via-white/04 dark:to-white/06 backdrop-blur-[20px] shadow-2xl border border-white/15 dark:border-white/05 group-hover:shadow-xl transition-all duration-500 p-4 md:p-6">
                {/* Inner shimmer */}
                <div className="absolute inset-0 bg-gradient-to-br from-white/20 via-transparent to-transparent opacity-15 pointer-events-none" />

                {loading ? (
                    <div className="relative z-10 flex min-h-[552px] items-center justify-center">
                        <div className="h-[420px] w-full rounded-[2.2rem] bg-white/30 animate-pulse border border-white/20" />
                    </div>
                ) : count === 0 ? (
                    <div className="relative z-10 flex min-h-[552px] items-center justify-center">
                        <p className="text-sm text-foreground/60">Gallery unavailable</p>
                    </div>
                ) : (
                    <div className="relative z-10 grid grid-cols-2 gap-4 md:gap-6">
                        {slots.map((imgIdx, slotIdx) => {
                            const cfg = slotConfig[slotIdx];
                            const img = images[imgIdx];
                            if (!cfg || !img) return null;

                            return (
                                <motion.div
                                    key={slotIdx}
                                    initial={{ opacity: 0, y: 20 }}
                                    animate={isInView ? { opacity: 1, y: 0 } : {}}
                                    transition={{
                                        duration: 0.5,
                                        delay: slotIdx * 0.1,
                                        ease: [0.22, 1, 0.36, 1],
                                    }}
                                    className={`${cfg.colSpan} overflow-hidden ${cfg.radius} ${cfg.height} relative group/img`}
                                >
                                    {/* Blurred backdrop fill for aspect ratio gaps */}
                                    <div
                                        aria-hidden="true"
                                        className="absolute inset-0"
                                        style={{
                                            backgroundImage: `url("${getBackdropSource(img, cfg.w, cfg.h)}")`,
                                            backgroundPosition: 'center center',
                                            backgroundRepeat: 'no-repeat',
                                            backgroundSize: 'cover',
                                            filter: 'blur(24px)',
                                            opacity: 0.45,
                                            transform: 'scale(1.08)',
                                        }}
                                    />

                                    <AnimatePresence mode="wait">
                                        <motion.div
                                            key={imgIdx}
                                            className="absolute inset-0"
                                            initial={{ opacity: 0, scale: 0.98 }}
                                            animate={{ opacity: 1, scale: 1 }}
                                            exit={{ opacity: 0, scale: 0.97 }}
                                            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
                                        >
                                            <Image
                                                src={getTileSource(img, cfg.w, cfg.h, 74)}
                                                alt={img.alt || cfg.alt}
                                                className="absolute inset-0 w-full h-full object-cover object-center"
                                                fill
                                                sizes="(max-width: 768px) 50vw, 33vw"
                                                loading="lazy"
                                                decoding="async"
                                            />
                                        </motion.div>
                                    </AnimatePresence>

                                    {/* Warm cinematic vignette - premium */}
                                    <div
                                        className="absolute inset-0 pointer-events-none"
                                        style={{
                                            background:
                                                'radial-gradient(ellipse at center, transparent 35%, rgba(0,0,0,0.2) 100%), linear-gradient(to top, rgba(0,0,0,0.25) 0%, transparent 30%)',
                                        }}
                                    />

                                    {/* Corner accent */}
                                    <div className="absolute top-0 right-0 w-16 h-16 overflow-hidden pointer-events-none">
                                        <div className="absolute top-1 right-1 w-8 h-8 rotate-45 translate-x-5 -translate-y-5 bg-gradient-to-br from-primary/15 to-transparent" />
                                    </div>
                                </motion.div>
                            );
                        })}
                    </div>
                )}
            </div>
        </motion.div>
    );
};

export default CenterGallery;
