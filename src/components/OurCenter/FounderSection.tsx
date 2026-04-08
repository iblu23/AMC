'use client';

import { useRef, useState, useEffect, useMemo } from 'react';
import { motion, useInView, AnimatePresence, useReducedMotion } from 'framer-motion';
import Image from 'next/image';
import { useFounderPhotos } from '../../hooks/useFounderPhotos';
import { buildOptimizedImageUrl } from '../../utils/responsiveImageUrl';
import { resolveMediaUrl } from '../../utils/mediaUrl';

const ROTATE_MS = 3500;
const SEGMENT_COUNT = 3;
const FOUNDER_GALLERY_BORDER_GRAD =
    'linear-gradient(148deg, rgba(91,59,74,0.5) 0%, rgba(119,82,98,0.5) 18%, rgba(151,124,137,0.5) 38%, rgba(174,145,157,0.5) 52%, rgba(151,124,137,0.5) 66%, rgba(119,82,98,0.5) 82%, rgba(63,33,46,0.5) 100%)';
const FOUNDER_SEGMENT_TRANSFORMS = {
    tall: {
        width: 960,
        height: 1440,
        quality: 76,
    },
    square: {
        width: 840,
        height: 840,
        quality: 74,
    },
} as const;

function pickRandomSegment(exclude?: number): number {
    let idx: number;
    do {
        idx = Math.floor(Math.random() * SEGMENT_COUNT);
    } while (idx === exclude);
    return idx;
}

function pickRandomImage(totalImages: number, exclude: number[]): number {
    if (totalImages <= exclude.length) {
        return Math.floor(Math.random() * totalImages);
    }
    let idx: number;
    do {
        idx = Math.floor(Math.random() * totalImages);
    } while (exclude.includes(idx));
    return idx;
}

interface SegmentCellProps {
    imageUrl: string;
    imageAlt: string;
    reducedMotion: boolean | null;
    segmentKey: string;
    imageWidth: number;
    imageHeight: number;
    className?: string;
    sizes?: string;
}

const SegmentCell = ({
    imageUrl,
    imageAlt,
    reducedMotion,
    segmentKey,
    imageWidth,
    imageHeight,
    className = '',
    sizes = '(max-width: 1024px) 50vw, 30vw',
}: SegmentCellProps) => (
    <div className={`relative overflow-hidden w-full h-full ${className}`}>
        {reducedMotion ? (
            <Image
                src={imageUrl}
                alt={imageAlt}
                fill
                className="object-cover object-center"
                sizes={sizes}
                loading="lazy"
                decoding="async"
                width={imageWidth}
                height={imageHeight}
                unoptimized
            />
        ) : (
            <AnimatePresence mode="wait">
                <motion.div
                    key={segmentKey}
                    className="absolute inset-0"
                    initial={{ opacity: 0, scale: 1.06 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.96 }}
                    transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
                >
                    <Image
                        src={imageUrl}
                        alt={imageAlt}
                        fill
                        className="object-cover object-center"
                        sizes={sizes}
                        loading="lazy"
                        decoding="async"
                        width={imageWidth}
                        height={imageHeight}
                        unoptimized
                    />
                </motion.div>
            </AnimatePresence>
        )}
        <div
            className="absolute inset-0 pointer-events-none z-10"
            style={{
                background:
                    'radial-gradient(ellipse at center, transparent 50%, rgba(0,0,0,0.12) 100%)',
            }}
        />
    </div>
);

const FounderSection = () => {
    const sectionRef = useRef<HTMLElement>(null);
    const isInView = useInView(sectionRef, { once: true, amount: 0.2 });
    const prefersReducedMotion = useReducedMotion();
    const { photos, loading } = useFounderPhotos();

    const images = useMemo(
        () =>
            photos.map((p) => ({
                url: resolveMediaUrl(p.url),
                thumbnailUrl: resolveMediaUrl(p.thumbnail_url || ''),
                alt: p.alt_text || p.display_name || 'Art Medical Center',
            })),
        [photos]
    );

    const getSegmentImageSrc = useMemo(
        () =>
            (
                image: { url: string; thumbnailUrl: string; alt: string },
                variant: keyof typeof FOUNDER_SEGMENT_TRANSFORMS
            ) => {
                const transform = FOUNDER_SEGMENT_TRANSFORMS[variant];
                const source = image.url || image.thumbnailUrl;

                if (!source) {
                    return '';
                }

                if (!image.url && image.thumbnailUrl) {
                    return image.thumbnailUrl;
                }

                return buildOptimizedImageUrl(
                    image.url,
                    transform.width,
                    'webp',
                    transform.quality,
                    {
                        height: transform.height,
                        fit: 'cover',
                        position: 'attention',
                    }
                );
            },
        []
    );

    const count = images.length;

    const [segments, setSegments] = useState<[number, number, number]>([0, 1, 2]);
    const [segmentKeys, setSegmentKeys] = useState<[number, number, number]>([0, 0, 0]);
    const [isHovering, setIsHovering] = useState(false);
    const lastRotatedRef = useRef<number>(-1);

    useEffect(() => {
        if (count < SEGMENT_COUNT) {
            const init = Array.from(
                { length: SEGMENT_COUNT },
                (_, i) => i % Math.max(count, 1)
            ) as [number, number, number];
            setSegments(init);
        } else {
            setSegments([0, 1, 2]);
        }
        setSegmentKeys([0, 0, 0]);
    }, [count]);

    useEffect(() => {
        if (count <= 1 || isHovering || prefersReducedMotion) return;

        const id = setInterval(() => {
            setSegments((prev) => {
                const segIdx = pickRandomSegment(lastRotatedRef.current);
                lastRotatedRef.current = segIdx;
                const newImgIdx = pickRandomImage(count, [...prev]);
                const next = [...prev] as [number, number, number];
                next[segIdx] = newImgIdx;
                return next;
            });
            setSegmentKeys((prev) => {
                const next = [...prev] as [number, number, number];
                const segIdx = lastRotatedRef.current;
                next[segIdx] = prev[segIdx] + 1;
                return next;
            });
        }, ROTATE_MS);

        return () => clearInterval(id);
    }, [count, isHovering, prefersReducedMotion]);

    return (
        <section
            ref={sectionRef}
            data-bp="founder"
            className="py-12 overflow-hidden bg-transparent"
        >
            <div className="max-w-[1600px] mx-auto px-4 sm:px-12 lg:px-20 xl:px-32">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-stretch">
                    {/* Left Column — Founder Gallery */}
                    <div className="lg:col-span-7 flex flex-col">
                        <motion.div
                            initial={{ opacity: 0, y: 30 }}
                            animate={isInView ? { opacity: 1, y: 0 } : {}}
                            transition={{
                                duration: 0.8,
                                ease: [0.22, 1, 0.36, 1],
                            }}
                            className="relative group h-full"
                        >
                            {/* Layer 0: Ambient halo */}
                            <div
                                className="absolute -inset-8 rounded-[2rem] sm:rounded-[2.4rem] lg:rounded-[2.8rem] blur-3xl group-hover:blur-[3.6rem] transition-all duration-700 pointer-events-none"
                                style={{
                                    background:
                                        'radial-gradient(120% 95% at 6% 12%, rgba(174,145,157,0.24) 0%, rgba(206,163,120,0.14) 44%, rgba(255,255,255,0.06) 100%)',
                                    opacity: isHovering ? 0.52 : 0.4,
                                }}
                            />

                            {/* Layer 1: Brand border stroke */}
                            <div className="absolute inset-0 rounded-[2rem] sm:rounded-[2.4rem] lg:rounded-[2.8rem] -z-10 pointer-events-none">
                                <div className="w-full h-full rounded-[2rem] sm:rounded-[2.4rem] lg:rounded-[2.8rem] p-px">
                                    <div
                                        className="w-full h-full rounded-[2rem] sm:rounded-[2.4rem] lg:rounded-[2.8rem]"
                                        style={{ background: FOUNDER_GALLERY_BORDER_GRAD }}
                                    />
                                </div>
                            </div>

                            {/* Layer 2: Main glass panel */}
                            <div
                                className="relative overflow-hidden rounded-[2rem] sm:rounded-[2.4rem] lg:rounded-[2.8rem] bg-[linear-gradient(160deg,rgba(255,253,250,0.78)_0%,rgba(252,248,242,0.72)_45%,rgba(250,245,238,0.66)_100%)] backdrop-blur-[22px] border border-[rgba(206,163,120,0.24)] shadow-[0_24px_72px_rgba(46,25,43,0.16)] transition-all duration-500 h-full min-h-[480px] lg:min-h-[540px]"
                                style={{
                                    boxShadow: isHovering
                                        ? '0 28px 86px rgba(46,25,43,0.22)'
                                        : '0 24px 72px rgba(46,25,43,0.16)',
                                }}
                                onMouseEnter={() => setIsHovering(true)}
                                onMouseLeave={() => setIsHovering(false)}
                            >
                                {/* Glass shimmer */}
                                <div
                                    aria-hidden
                                    className="absolute inset-0 pointer-events-none z-20 overflow-hidden rounded-[2rem] sm:rounded-[2.4rem] lg:rounded-[2.8rem]"
                                >
                                    <div
                                        className="absolute inset-0 opacity-[0.03]"
                                        style={{
                                            background:
                                                'linear-gradient(120deg, transparent 20%, rgba(206,163,120,0.2) 38%, rgba(255,253,250,0.44) 44%, rgba(206,163,120,0.24) 50%, transparent 64%)',
                                            backgroundSize: '200% 100%',
                                            opacity: 0.28,
                                            animation: prefersReducedMotion
                                                ? 'none'
                                                : 'founderGalleryShimmer 7s ease-in-out infinite',
                                        }}
                                    />
                                    <style>{`
                                        @keyframes founderGalleryShimmer {
                                            0%, 100% { background-position: 200% center; }
                                            50%      { background-position: -200% center; }
                                        }
                                    `}</style>
                                </div>
                                <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-black/28 pointer-events-none z-10" />
                                <div className="absolute inset-0 rounded-[2rem] sm:rounded-[2.4rem] lg:rounded-[2.8rem] bg-gradient-to-tr from-white/20 via-transparent to-white/5 pointer-events-none z-10" />

                                {loading && (
                                    <div className="absolute inset-0 flex items-center justify-center px-4 sm:px-6">
                                        <div className="w-full h-full p-3 sm:p-4 lg:p-5">
                                            <div className="h-full w-full rounded-[1.75rem] sm:rounded-[2rem] lg:rounded-[2.2rem] bg-gradient-to-br from-white/30 via-white/18 to-black/10 animate-pulse border border-white/20" />
                                        </div>
                                    </div>
                                )}

                                {!loading && count === 0 && (
                                    <div className="absolute inset-0 flex items-center justify-center">
                                        <p className="text-sm text-foreground/50 font-light">
                                            Galeria zdjęć
                                        </p>
                                    </div>
                                )}

                                {!loading && count > 0 && (
                                    <div className="absolute inset-0 z-[1] flex items-center justify-center p-2.5 sm:p-3.5 lg:p-4">
                                        <div className="relative h-full w-full overflow-hidden rounded-[1.75rem] sm:rounded-[2rem] lg:rounded-[2.2rem] border border-white/25 bg-gradient-to-br from-white/20 via-white/10 to-black/12 shadow-[0_28px_80px_rgba(46,25,43,0.22)]">
                                            <div className="pointer-events-none absolute inset-0 z-[1] bg-gradient-to-b from-transparent via-transparent to-black/24" />
                                            <div className="absolute inset-0 grid grid-cols-[1fr_1fr] grid-rows-[1fr_1fr] gap-[3px] p-[3px]">
                                                {/* Left: tall rectangle spanning 2 rows */}
                                                <SegmentCell
                                                    imageUrl={getSegmentImageSrc(
                                                        images[segments[0] % count] ?? {
                                                            url: '',
                                                            thumbnailUrl: '',
                                                            alt: '',
                                                        },
                                                        'tall'
                                                    )}
                                                    imageAlt={
                                                        images[segments[0] % count]?.alt ?? ''
                                                    }
                                                    reducedMotion={prefersReducedMotion}
                                                    segmentKey={`s0-${segmentKeys[0]}`}
                                                    imageWidth={
                                                        FOUNDER_SEGMENT_TRANSFORMS.tall.width
                                                    }
                                                    imageHeight={
                                                        FOUNDER_SEGMENT_TRANSFORMS.tall.height
                                                    }
                                                    className="row-span-2 rounded-l-[1.7rem] sm:rounded-l-[1.9rem] lg:rounded-l-[2.1rem] rounded-r-md"
                                                    sizes="(max-width: 768px) 50vw, (max-width: 1024px) 45vw, 29vw"
                                                />
                                                {/* Top-right: square */}
                                                <SegmentCell
                                                    imageUrl={getSegmentImageSrc(
                                                        images[segments[1] % count] ?? {
                                                            url: '',
                                                            thumbnailUrl: '',
                                                            alt: '',
                                                        },
                                                        'square'
                                                    )}
                                                    imageAlt={
                                                        images[segments[1] % count]?.alt ?? ''
                                                    }
                                                    reducedMotion={prefersReducedMotion}
                                                    segmentKey={`s1-${segmentKeys[1]}`}
                                                    imageWidth={
                                                        FOUNDER_SEGMENT_TRANSFORMS.square.width
                                                    }
                                                    imageHeight={
                                                        FOUNDER_SEGMENT_TRANSFORMS.square.height
                                                    }
                                                    className="rounded-tr-[1.7rem] sm:rounded-tr-[1.9rem] lg:rounded-tr-[2.1rem] rounded-bl-md rounded-br-md rounded-tl-md"
                                                    sizes="(max-width: 768px) 50vw, (max-width: 1024px) 45vw, 29vw"
                                                />
                                                {/* Bottom-right: square */}
                                                <SegmentCell
                                                    imageUrl={getSegmentImageSrc(
                                                        images[segments[2] % count] ?? {
                                                            url: '',
                                                            thumbnailUrl: '',
                                                            alt: '',
                                                        },
                                                        'square'
                                                    )}
                                                    imageAlt={
                                                        images[segments[2] % count]?.alt ?? ''
                                                    }
                                                    reducedMotion={prefersReducedMotion}
                                                    segmentKey={`s2-${segmentKeys[2]}`}
                                                    imageWidth={
                                                        FOUNDER_SEGMENT_TRANSFORMS.square.width
                                                    }
                                                    imageHeight={
                                                        FOUNDER_SEGMENT_TRANSFORMS.square.height
                                                    }
                                                    className="rounded-br-[1.7rem] sm:rounded-br-[1.9rem] lg:rounded-br-[2.1rem] rounded-tl-md rounded-tr-md rounded-bl-md"
                                                    sizes="(max-width: 768px) 50vw, (max-width: 1024px) 45vw, 29vw"
                                                />
                                            </div>
                                            <div
                                                aria-hidden
                                                className="absolute inset-0 rounded-[1.75rem] sm:rounded-[2rem] lg:rounded-[2.2rem] pointer-events-none z-[2]"
                                                style={{
                                                    boxShadow:
                                                        'inset 0 0 0 1px rgba(255,255,255,0.12)',
                                                }}
                                            />
                                        </div>
                                    </div>
                                )}
                            </div>
                        </motion.div>
                    </div>

                    {/* Right Column — Founder Info Glass Panel */}
                    <div className="lg:col-span-5 flex flex-col">
                        <motion.div
                            initial={{ opacity: 0, y: 30 }}
                            animate={isInView ? { opacity: 1, y: 0 } : {}}
                            transition={{
                                duration: 0.8,
                                ease: [0.22, 0.61, 0.36, 1],
                            }}
                            className="relative group h-full"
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
                                className="relative rounded-[2rem] overflow-hidden h-full"
                                style={{
                                    background: `linear-gradient(
                                        160deg,
                                        rgba(255, 253, 250, 0.78) 0%,
                                        rgba(252, 248, 242, 0.74) 45%,
                                        rgba(250, 245, 238, 0.70) 100%
                                    )`,
                                    backdropFilter: 'blur(28px) saturate(1.6) brightness(1.02)',
                                    WebkitBackdropFilter:
                                        'blur(28px) saturate(1.6) brightness(1.02)',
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
                                    style={{
                                        background:
                                            'linear-gradient(90deg, transparent 0%, rgba(174, 145, 157, 0.45) 12%, rgba(151, 124, 137, 0.45) 36%, rgba(119, 82, 98, 0.45) 72%, rgba(63, 33, 46, 0.45) 92%, transparent 100%)',
                                    }}
                                />
                                {/* Bottom decorative rule */}
                                <div
                                    aria-hidden
                                    className="absolute bottom-0 inset-x-0 h-px pointer-events-none"
                                    style={{
                                        background:
                                            'linear-gradient(90deg, transparent 0%, rgba(174, 145, 157, 0.45) 12%, rgba(151, 124, 137, 0.45) 36%, rgba(119, 82, 98, 0.45) 72%, rgba(63, 33, 46, 0.45) 92%, transparent 100%)',
                                    }}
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

                                {/* Header content */}
                                <div className="relative z-10 px-6 sm:px-8 py-8 sm:py-10 space-y-5 flex flex-col justify-center h-full">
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
                                            style={{
                                                background:
                                                    'linear-gradient(to right, transparent, rgba(143, 116, 129, 0.45))',
                                            }}
                                        />
                                        <span
                                            className="text-xs uppercase font-medium text-center"
                                            style={{
                                                letterSpacing: '0.22em',
                                                color: 'rgba(46, 25, 43, 0.55)',
                                            }}
                                        >
                                            Założyciel &amp; Właściciel
                                        </span>
                                        <div
                                            className="h-px w-8"
                                            style={{
                                                background:
                                                    'linear-gradient(to left, transparent, rgba(143, 116, 129, 0.45))',
                                            }}
                                        />
                                    </motion.div>

                                    {/* Title */}
                                    <motion.h3
                                        initial={{ opacity: 0, y: 14 }}
                                        animate={isInView ? { opacity: 1, y: 0 } : {}}
                                        transition={{
                                            duration: 0.42,
                                            delay: 0.16,
                                            ease: [0.22, 0.61, 0.36, 1],
                                        }}
                                        className="font-script text-2xl sm:text-3xl md:text-4xl font-semibold tracking-tight text-center leading-tight"
                                        style={{ color: 'rgb(119, 82, 98)' }}
                                    >
                                        dr n. med Artur Śliwiński
                                    </motion.h3>

                                    {/* Plum decorative divider */}
                                    <motion.div
                                        initial={{ scaleX: 0 }}
                                        animate={isInView ? { scaleX: 1 } : {}}
                                        transition={{
                                            duration: 0.5,
                                            delay: 0.24,
                                            ease: [0.22, 0.61, 0.36, 1],
                                        }}
                                        className="flex justify-center"
                                        style={{ transformOrigin: 'center center' }}
                                    >
                                        <div
                                            className="h-[2px] w-16 rounded-full"
                                            style={{
                                                background:
                                                    'linear-gradient(90deg, transparent 0%, rgba(119, 82, 98, 0.5) 25%, rgba(91, 59, 74, 0.7) 50%, rgba(119, 82, 98, 0.5) 75%, transparent 100%)',
                                            }}
                                        />
                                    </motion.div>

                                    {/* Body text */}
                                    <motion.div
                                        initial={{ opacity: 0, y: 14 }}
                                        animate={isInView ? { opacity: 1, y: 0 } : {}}
                                        transition={{
                                            duration: 0.42,
                                            delay: 0.32,
                                            ease: [0.22, 0.61, 0.36, 1],
                                        }}
                                        className="space-y-4"
                                    >
                                        <h2
                                            className="text-lg sm:text-xl md:text-2xl leading-snug text-center font-extrabold tracking-tight"
                                            style={{ color: 'rgba(46, 25, 43, 0.92)' }}
                                        >
                                            Zapraszamy do AMC Art Medical Center – prywatnego
                                            centrum medycznego, które w całości zostało
                                            zaprojektowane i wygotowane zgodnie z najnowszymi
                                            standardami szpitalnymi oraz międzynarodowymi
                                            standardami bezpieczeństwa.
                                        </h2>
                                        <p
                                            className="text-lg sm:text-xl leading-relaxed text-center font-bold"
                                            style={{ color: 'rgba(46, 25, 43, 0.85)' }}
                                        >
                                            Centrum Chirurgii Plastycznej - AMC ART MEDICAL CENTER w
                                            Szczecinie prowadzona przez dr n. med Artura
                                            Śliwińskiego.
                                        </p>
                                        <p
                                            className="text-lg sm:text-xl leading-relaxed text-center font-bold"
                                            style={{ color: 'rgba(46, 25, 43, 0.85)' }}
                                        >
                                            Konsultant w zakresie chirurgii plastycznej i
                                            rekonstrukcyjnej w Zachodniopomorskim Centrum Onkologii
                                            w Szczecinie gdzie wykonuje głównie zabiegi operacyjne
                                            rekonstrukcji piersi w ramach kontraktu z NFZ.
                                        </p>
                                        <p
                                            className="text-lg sm:text-xl leading-relaxed text-center font-bold"
                                            style={{ color: 'rgba(46, 25, 43, 0.85)' }}
                                        >
                                            Ordynator Oddziału Chirurgii Plastycznej 109 Szpitala
                                            Wojskowego w Szczecinie w latach 2010-2012.
                                        </p>
                                    </motion.div>

                                    {/* Bottom ornament — diamond dot motif */}
                                    <motion.div
                                        initial={{ opacity: 0 }}
                                        animate={isInView ? { opacity: 1 } : {}}
                                        transition={{ duration: 0.4, delay: 0.48 }}
                                        className="flex justify-center pt-2"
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
                                                style={{ background: 'rgba(119, 82, 98, 0.35)' }}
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
                        </motion.div>
                    </div>
                </div>
            </div>
        </section>
    );
};

export default FounderSection;
