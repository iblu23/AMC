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
import './PhotoGridCarousel.css';

interface PhotoGridCarouselProps {
    className?: string;
    style?: React.CSSProperties;
}

type RowConfig = {
    rowIndex: number;
    images: string[];
    speed: number;
    direction: 'left' | 'right';
    entryDelay: number;
};

const PhotoGridCarousel = ({ className = '', style }: PhotoGridCarouselProps) => {
    const containerRef = useRef<HTMLDivElement>(null);
    const [dimensions, setDimensions] = useState({ w: 1200, h: 800 });
    const [images, setImages] = useState<string[]>([]);
    const [rows, setRows] = useState<RowConfig[]>([]);
    const [loading, setLoading] = useState(true);
    const [isVisible, setIsVisible] = useState(true);
    const { shouldReduceAnimations } = usePerformanceMode();

    // Fetch all gallery images in a single batched request with retry
    useEffect(() => {
        const fetchAllImages = async () => {
            try {
                const response = await fetchWithRetry(() => adminApi.getAllGallerySectionPhotos(), {
                    retries: 3,
                    delay: 1000,
                    backoff: 2,
                });
                const list = Array.isArray(response?.data) ? response.data : [];
                const allImages = list
                    .map((photo: { url?: string; image_url?: string }) => {
                        const url = photo.url ?? photo.image_url ?? '';
                        return normalizeImageSource(url);
                    })
                    .filter(Boolean);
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
    }, []);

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
                        tileWidth={200}
                        tileHeight={150}
                        gap={12}
                        reducedMotion={shouldReduceAnimations}
                        isActive={isVisible}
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
        images: string[];
        speed: number;
        direction: 'left' | 'right';
        entryDelay: number;
    };
    tileWidth: number;
    tileHeight: number;
    gap: number;
    reducedMotion: boolean;
    isActive: boolean;
}

const PhotoCarouselRow = memo(
    ({ config, tileWidth, tileHeight, gap, reducedMotion, isActive }: CarouselRowProps) => {
        const { images, speed, direction, entryDelay, rowIndex } = config;
        const stripRef = useRef<HTMLDivElement>(null);
        const offsetRef = useRef(0);
        const rafRef = useRef(0);
        const [entered, setEntered] = useState(false);

        const step = tileWidth + gap;
        const setWidth = images.length * step;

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
            const all: { src: string; key: string }[] = [];
            for (let copy = 0; copy < 3; copy++) {
                for (let i = 0; i < images.length; i++) {
                    all.push({ src: images[i], key: `${copy}-${i}` });
                }
            }
            return all;
        }, [images]);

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
                    {tiles.map(({ src, key }) => (
                        <div
                            key={key}
                            className="photo-tile"
                            style={{
                                width: tileWidth,
                                height: tileHeight,
                                flexShrink: 0,
                                borderRadius: 8,
                                overflow: 'hidden',
                            }}
                        >
                            <picture>
                                <source
                                    type="image/avif"
                                    srcSet={buildOptimizedSrcSet(src, [200, 400, 800], 'avif', 50)}
                                    sizes="200px"
                                />
                                <source
                                    type="image/webp"
                                    srcSet={buildOptimizedSrcSet(src, [200, 400, 800], 'webp', 62)}
                                    sizes="200px"
                                />
                                <img
                                    src={buildOptimizedImageUrl(src, 200, 'jpeg', 70)}
                                    alt=""
                                    width={200}
                                    height={150}
                                    loading="lazy"
                                    decoding="async"
                                    style={{
                                        width: '100%',
                                        height: '100%',
                                        objectFit: 'cover',
                                        display: 'block',
                                        filter: 'brightness(0.9) contrast(1.1)',
                                    }}
                                />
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
