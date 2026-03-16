'use client';

import { useRef, useState, useEffect, useMemo, memo } from 'react';
import { adminApi } from '../services/adminApi';
import { usePerformanceMode } from '../hooks/useReducedMotion';
import { fetchWithRetry } from '../utils/fetchWithRetry';
import {
    buildOptimizedImageUrl,
    buildOptimizedSrcSet,
    normalizeImageSource,
} from '../utils/responsiveImageUrl';
import { getContainedTileWidth } from '../utils/galleryImageLayout';
import './PhotoGridCarousel.css';

interface PhotoGridCarouselProps {
    className?: string;
    style?: React.CSSProperties;
    sectionKeys?: string[];
}

// Default section keys for PhotoGridCarousel - homepage sections
const DEFAULT_PHOTO_GRID_SECTIONS = [
    'home_team', // Team photos
    'home_featured', // Featured galleries on homepage
    'our_center', // Our Center
];

type RowConfig = {
    rowIndex: number;
    images: PhotoGridImage[];
    speed: number;
    direction: 'left' | 'right';
    entryDelay: number;
};

type PhotoGridImage = {
    src: string;
    width?: number;
    height?: number;
};

const PHOTO_GRID_IMAGE_LOADING: NonNullable<React.ImgHTMLAttributes<HTMLImageElement>['loading']> =
    'lazy';

const PhotoGridCarousel = ({ className = '', style, sectionKeys }: PhotoGridCarouselProps) => {
    const containerRef = useRef<HTMLDivElement>(null);
    const [dimensions, setDimensions] = useState({ w: 1200, h: 800 });
    const [images, setImages] = useState<PhotoGridImage[]>([]);
    const [rows, setRows] = useState<RowConfig[]>([]);
    const [loading, setLoading] = useState(true);
    const [isVisible, setIsVisible] = useState(true);
    const { shouldReduceAnimations } = usePerformanceMode();

    // Phase 2 image loading: defer actual <img> rendering by 4 seconds
    // after this component mounts. This ensures the hero description text
    // is established as the LCP element (~1.9s) before photo tile images
    // start loading and potentially hijack LCP.
    const [imagesReady, setImagesReady] = useState(false);
    useEffect(() => {
        const timer = globalThis.setTimeout(() => setImagesReady(true), 4000);
        return () => globalThis.clearTimeout(timer);
    }, []);

    // Determine which sections to fetch
    const activeSectionKeys =
        sectionKeys && sectionKeys.length > 0 ? sectionKeys : DEFAULT_PHOTO_GRID_SECTIONS;

    // Fetch all gallery images in a single batched request with retry
    useEffect(() => {
        const fetchAllImages = async () => {
            try {
                const response = await fetchWithRetry(
                    () => adminApi.getAllGallerySectionPhotos(activeSectionKeys),
                    {
                        retries: 3,
                        delay: 1000,
                        backoff: 2,
                    }
                );
                const list = Array.isArray(response?.data) ? response.data : [];
                const allImages = list
                    .map(
                        (photo: {
                            url?: string;
                            image_url?: string;
                            width?: number;
                            height?: number;
                        }) => {
                            const url = photo.url ?? photo.image_url ?? '';
                            return {
                                src: normalizeImageSource(url),
                                width: photo.width,
                                height: photo.height,
                            };
                        }
                    )
                    .filter((photo) => Boolean(photo.src));
                if (allImages.length > 0) {
                    setImages(allImages);
                }
            } catch {
                // No fallback; show empty when backend has no photos
            } finally {
                setLoading(false);
            }
        };

        fetchAllImages();
    }, [activeSectionKeys]);

    // Measure container
    useEffect(() => {
        const el = containerRef.current;
        if (!el) return;
        const measure = () => setDimensions({ w: el.clientWidth, h: el.clientHeight });
        measure();
        const ro = new ResizeObserver(() => measure());
        ro.observe(el);
        return () => ro.disconnect();
    }, []);

    useEffect(() => {
        const el = containerRef.current;
        if (!el) return;

        const observer = new IntersectionObserver(
            ([entry]) => {
                setIsVisible(entry.isIntersecting);
            },
            { threshold: 0.05 }
        );

        observer.observe(el);

        const handleVisibilityChange = () => {
            if (document.hidden) {
                setIsVisible(false);
            } else {
                const rect = el.getBoundingClientRect();
                const inViewport = rect.bottom > 0 && rect.top < window.innerHeight;
                setIsVisible(inViewport);
            }
        };

        document.addEventListener('visibilitychange', handleVisibilityChange, { passive: true });

        return () => {
            observer.disconnect();
            document.removeEventListener('visibilitychange', handleVisibilityChange);
        };
    }, []);

    useEffect(() => {
        if (!images.length) {
            setRows([]);
            return;
        }

        const worker = new Worker(new URL('../workers/photoGridRows.worker.ts', import.meta.url));

        worker.onmessage = (event: MessageEvent<RowConfig[]>) => {
            setRows(event.data);
        };

        worker.postMessage({
            images,
            width: dimensions.w,
            height: dimensions.h,
        });

        return () => {
            worker.terminate();
        };
    }, [images, dimensions.h, dimensions.w]);

    const showPlaceholder = loading || images.length === 0;

    return (
        <div
            ref={containerRef}
            className={`photo-grid-carousel ${className}`}
            style={{
                width: '100%',
                height: '100%',
                position: 'absolute',
                inset: 0,
                zIndex: 1, // Behind hero panels (z-20) and icons
                opacity: 0.75, // 75% transparency
                pointerEvents: 'none', // Don't interfere with interactions
                ...style,
            }}
        >
            {showPlaceholder ? (
                <div
                    className="photo-grid-carousel-placeholder"
                    aria-hidden
                    style={{
                        position: 'absolute',
                        inset: 0,
                        background:
                            'linear-gradient(135deg, rgba(111,77,124,0.07) 0%, rgba(160,132,202,0.05) 50%, rgba(204,172,89,0.05) 100%)',
                        borderRadius: 0,
                    }}
                />
            ) : (
                rows.map((row) => (
                    <PhotoCarouselRow
                        key={row.rowIndex}
                        config={row}
                        tileHeight={150}
                        gap={12}
                        reducedMotion={shouldReduceAnimations}
                        isActive={isVisible}
                        showImages={imagesReady}
                    />
                ))
            )}
        </div>
    );
};

// Single carousel row component
interface CarouselRowProps {
    config: {
        rowIndex: number;
        images: PhotoGridImage[];
        speed: number;
        direction: 'left' | 'right';
        entryDelay: number;
    };
    tileHeight: number;
    gap: number;
    reducedMotion: boolean;
    isActive: boolean;
    /** When false, only CSS gradient tiles are rendered (no images).
     *  This prevents photo tiles from becoming the LCP element. */
    showImages: boolean;
}

const PhotoCarouselRow = memo(
    ({ config, tileHeight, gap, reducedMotion, isActive, showImages }: CarouselRowProps) => {
        const { images, speed, direction, entryDelay, rowIndex } = config;
        const stripRef = useRef<HTMLDivElement>(null);
        const offsetRef = useRef(0);
        const rafRef = useRef(0);
        const [entered, setEntered] = useState(false);

        const tileMetrics = useMemo(() => {
            const minWidth = Math.round(tileHeight * 0.72);
            const maxWidth = Math.round(tileHeight * 1.68);

            return images.map((image) => ({
                ...image,
                displayWidth: getContainedTileWidth({
                    width: image.width,
                    height: image.height,
                    rowHeight: tileHeight,
                    minWidth,
                    maxWidth,
                }),
            }));
        }, [images, tileHeight]);

        const setWidth = useMemo(() => {
            if (tileMetrics.length === 0) return 0;

            return (
                tileMetrics.reduce((total, image) => total + image.displayWidth, 0) +
                gap * (tileMetrics.length - 1)
            );
        }, [gap, tileMetrics]);

        // Phase 1: staggered entry animation
        useEffect(() => {
            const t = setTimeout(() => setEntered(true), entryDelay);
            return () => clearTimeout(t);
        }, [entryDelay]);

        // Phase 2: continuous carousel motion
        useEffect(() => {
            // Skip continuous motion when user/device prefers reduced animations
            if (!entered || reducedMotion || !isActive) return;

            const motionDelay = setTimeout(() => {
                let last = performance.now();
                const tick = (now: number) => {
                    const dt = Math.min(now - last, 50) / 1000;
                    last = now;
                    const delta = speed * dt;

                    if (direction === 'right') {
                        offsetRef.current -= delta;
                    } else {
                        offsetRef.current += delta;
                    }

                    // Wrap offset for seamless looping
                    offsetRef.current = ((offsetRef.current % setWidth) + setWidth) % setWidth;

                    if (stripRef.current) {
                        stripRef.current.style.transform = `translate3d(${-offsetRef.current}px, 0, 0)`;
                    }
                    rafRef.current = requestAnimationFrame(tick);
                };
                rafRef.current = requestAnimationFrame(tick);
            }, 800); // Wait for entry animation to finish

            return () => {
                clearTimeout(motionDelay);
                cancelAnimationFrame(rafRef.current);
            };
        }, [entered, speed, direction, setWidth, reducedMotion, isActive]);

        // Render 3 copies for seamless wrapping
        const tiles = useMemo(() => {
            const all: Array<PhotoGridImage & { key: string; displayWidth: number }> = [];
            for (let copy = 0; copy < 3; copy++) {
                for (let i = 0; i < tileMetrics.length; i++) {
                    all.push({ ...tileMetrics[i], key: `${copy}-${i}` });
                }
            }
            return all;
        }, [tileMetrics]);

        return (
            <div
                className="photo-carousel-row"
                style={{
                    height: tileHeight,
                    overflow: 'hidden',
                    position: 'absolute',
                    left: 0,
                    right: 0,
                    top: rowIndex * (tileHeight + gap),
                    opacity: entered ? 1 : 0,
                    transform: entered ? 'translateY(0)' : 'translateY(20px)',
                    transition: 'opacity 0.8s ease-out, transform 0.8s ease-out',
                }}
                data-row={rowIndex}
            >
                <div
                    ref={stripRef}
                    style={{
                        display: 'flex',
                        gap,
                        position: 'absolute',
                        top: 0,
                        left: -setWidth, // Start offset for seamless wrap
                        willChange: 'transform',
                    }}
                >
                    {tiles.map(({ src, key, displayWidth }) => (
                        <div
                            key={key}
                            className="photo-tile"
                            style={{
                                width: displayWidth,
                                height: tileHeight,
                                flexShrink: 0,
                                borderRadius: 8,
                                overflow: 'hidden',
                                position: 'relative',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                background:
                                    'linear-gradient(135deg, rgba(255,255,255,0.22) 0%, rgba(255,255,255,0.08) 100%)',
                            }}
                        >
                            {/* Decorative blur placeholder — uses CSS gradient
                                instead of a real background-image to prevent the
                                tile from becoming the Largest Contentful Paint
                                element (at ~28% compound opacity these tiles are
                                purely decorative behind the hero glass panel). */}
                            <div
                                aria-hidden="true"
                                className="absolute inset-0 opacity-70"
                                style={{
                                    background:
                                        'linear-gradient(135deg, rgba(var(--beige-orchid-rgb,225,199,220), 0.35) 0%, rgba(var(--primary-rgb,45,32,44), 0.18) 50%, rgba(var(--beige-richest-rgb,206,162,119), 0.22) 100%)',
                                    filter: 'blur(18px)',
                                    transform: 'scale(1.08)',
                                }}
                            />
                            <picture className="relative z-10 block h-full w-full">
                                {showImages && (
                                    <>
                                        <source
                                            type="image/avif"
                                            srcSet={buildOptimizedSrcSet(
                                                src,
                                                [200, 400, 800],
                                                'avif',
                                                50
                                            )}
                                            sizes={`${displayWidth}px`}
                                        />
                                        <source
                                            type="image/webp"
                                            srcSet={buildOptimizedSrcSet(
                                                src,
                                                [200, 400, 800],
                                                'webp',
                                                62
                                            )}
                                            sizes={`${displayWidth}px`}
                                        />
                                        <img
                                            src={buildOptimizedImageUrl(src, 200, 'jpeg', 70)}
                                            alt=""
                                            width={200}
                                            height={150}
                                            loading={PHOTO_GRID_IMAGE_LOADING}
                                            fetchPriority="low"
                                            decoding="async"
                                            style={{
                                                width: '100%',
                                                height: '100%',
                                                objectFit: 'contain',
                                                objectPosition: 'center center',
                                                display: 'block',
                                                filter: 'brightness(0.98) contrast(1.02)',
                                                padding: '6px 8px',
                                            }}
                                        />
                                    </>
                                )}
                            </picture>
                        </div>
                    ))}
                </div>
            </div>
        );
    }
);

PhotoCarouselRow.displayName = 'PhotoCarouselRow';

export default PhotoGridCarousel;
