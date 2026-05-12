'use client';

import { useRef, useState, useEffect, useMemo, memo } from 'react';
import { adminApi } from '@/services/adminApi';
import { usePerformanceMode } from '@/hooks/useReducedMotion';
import { useGalleryImageOptimization } from '@/hooks/useGalleryPerformance';
import { fetchWithRetry } from '@/utils/fetchWithRetry';
import { domBatch } from '@/lib/performance/domBatch';
import {
    buildOptimizedImageUrl,
    getGalleryDecorativeImageSource,
    getGalleryPrimaryImageSource,
    type GalleryImageSources,
} from '@/utils/responsiveImageUrl';
import SmartImage from '@/components/images/SmartImage';
import '@/components/PhotoGridCarousel.css';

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
    thumbnailSrc?: string;
    alt: string;
    width?: number;
    height?: number;
};

const PHOTO_GRID_TILE_ASPECT_RATIO = 4 / 3;
const PHOTO_GRID_TILE_BORDER_RADIUS = 12;

function getCarouselImageSource(
    image: PhotoGridImage, 
    displayWidth: number, 
    tileHeight: number, 
    imageOptimization: ReturnType<typeof useGalleryImageOptimization>
) {
    if (image.thumbnailSrc) {
        return image.thumbnailSrc;
    }

    const quality = imageOptimization.getQuality(68);
    return buildOptimizedImageUrl(image.src, displayWidth * 2, 'webp', quality, {
        height: tileHeight * 2,
        fit: 'cover',
        position: 'attention',
    });
}

const PhotoGridCarousel = ({ className = '', style, sectionKeys }: PhotoGridCarouselProps) => {
    const containerRef = useRef<HTMLDivElement>(null);
    const [dimensions, setDimensions] = useState({ w: 1200, h: 800 });
    const [images, setImages] = useState<PhotoGridImage[]>([]);
    const [rows, setRows] = useState<RowConfig[]>([]);
    const [loading, setLoading] = useState(true);
    const [isVisible, setIsVisible] = useState(true);
    const imageOptimization = useGalleryImageOptimization();
    const { shouldReduceAnimations } = usePerformanceMode();

    // Phase 2 image loading: defer actual <img> rendering briefly
    // after this component mounts so decorative tiles don't hijack LCP.
    const [imagesReady, setImagesReady] = useState(false);
    useEffect(() => {
        const timer = globalThis.setTimeout(() => setImagesReady(true), 800);
        return () => globalThis.clearTimeout(timer);
    }, []);

    // Determine which sections to fetch — memoized to prevent refetches
    const activeSectionKeys = useMemo(
        () => (sectionKeys && sectionKeys.length > 0 ? sectionKeys : DEFAULT_PHOTO_GRID_SECTIONS),
        [sectionKeys]
    );

    // Fetch all gallery images in a single batched request with retry
    useEffect(() => {
        const fetchAllImages = async () => {
            try {
                const response = await fetchWithRetry(
                    () => adminApi.getAllGallerySectionPhotos(activeSectionKeys),
                    {
                        retries: 2,
                        delay: 500,
                        backoff: 2,
                    }
                );
                const list = Array.isArray(response?.data) ? response.data : [];
                const allImages = list
                    .map(
                        (photo: GalleryImageSources & {
                            alt_text?: string | null;
                            width?: number;
                            height?: number;
                        }) => {
                            const primarySource = getGalleryPrimaryImageSource(photo);
                            const decorativeSource = getGalleryDecorativeImageSource(photo);
                            return {
                                src: primarySource,
                                thumbnailSrc: decorativeSource,
                                alt:
                                    (photo.alt_text || '').trim() ||
                                    'Clinic team gallery photograph',
                                width: photo.width,
                                height: photo.height,
                            };
                        }
                    )
                    .filter((photo) => Boolean(photo.src))
                    .slice(0, 12); // Limit to reasonable number for performance
                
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

    // Measure container — debounced to prevent per-pixel resize events from
    // repeatedly spawning new Web Workers and triggering expensive re-renders.
    useEffect(() => {
        const el = containerRef.current;
        if (!el || typeof window === 'undefined') return;

        const scheduleMeasure = () => {
            domBatch.measure(() => {
                const dims = { w: el.clientWidth, h: el.clientHeight };
                domBatch.mutate(() => {
                    setDimensions(dims);
                });
            });
        };

        scheduleMeasure();
        let debounceId: ReturnType<typeof setTimeout>;
        const ro = new ResizeObserver(() => {
            clearTimeout(debounceId);
            debounceId = setTimeout(scheduleMeasure, 150);
        });
        ro.observe(el);
        return () => {
            clearTimeout(debounceId);
            ro.disconnect();
        };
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
                domBatch.measure(() => {
                    const rect = el.getBoundingClientRect();
                    const inViewport = rect.bottom > 0 && rect.top < window.innerHeight;
                    domBatch.mutate(() => {
                        setIsVisible(inViewport);
                    });
                });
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

        // Defer Worker creation to avoid spawning mid-resize. The ResizeObserver
        // already debounces at 150 ms; this adds a small extra frame to let any
        // final layout settle before allocating the Worker thread.
        let worker: Worker | null = null;
        const scheduleId = setTimeout(() => {
            worker = new Worker(new URL('../workers/photoGridRows.worker.ts', import.meta.url));

            worker.onmessage = (event: MessageEvent<RowConfig[]>) => {
                setRows(event.data);
            };

            worker.postMessage({
                images,
                width: dimensions.w,
                height: dimensions.h,
            });
        }, 0);

        return () => {
            clearTimeout(scheduleId);
            worker?.terminate();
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
                        imageOptimization={imageOptimization}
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
    imageOptimization: ReturnType<typeof useGalleryImageOptimization>;
    /** When false, only CSS gradient tiles are rendered (no images).
     *  This prevents photo tiles from becoming the LCP element. */
    showImages: boolean;
}

const PhotoCarouselRow = memo(
    ({ config, tileHeight, gap, reducedMotion, isActive, imageOptimization, showImages }: CarouselRowProps) => {
        const { images, speed, direction, entryDelay, rowIndex } = config;
        const stripRef = useRef<HTMLDivElement>(null);
        const offsetRef = useRef(0);
        const rafRef = useRef(0);
        const [entered, setEntered] = useState(false);

        const tileMetrics = useMemo(() => {
            const displayWidth = Math.round(tileHeight * PHOTO_GRID_TILE_ASPECT_RATIO);

            return images.map((image) => ({
                ...image,
                displayWidth,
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
                    {tiles.map((tile) => (
                        <div
                            key={tile.key}
                            className="photo-tile"
                            style={{
                                width: tile.displayWidth,
                                height: tileHeight,
                                flexShrink: 0,
                                borderRadius: PHOTO_GRID_TILE_BORDER_RADIUS,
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
                            <div className="relative z-10 block h-full w-full">
                                {showImages && (
                                    <SmartImage
                                        src={getCarouselImageSource(
                                            tile,
                                            tile.displayWidth,
                                            tileHeight,
                                            imageOptimization
                                        )}
                                        fallbackSrc={tile.src || '/images/procedures/general.webp'}
                                        alt=""
                                        decorative
                                        fill
                                        sizes={`${tile.displayWidth}px`}
                                        className="photo-tile-image"
                                        loading={imageOptimization.getLoadingMode()}
                                        fetchPriority="low"
                                        decoding="async"
                                        style={{ filter: 'brightness(0.98) contrast(1.02)' }}
                                    />
                                )}
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        );
    }
);

PhotoCarouselRow.displayName = 'PhotoCarouselRow';

export default PhotoGridCarousel;
