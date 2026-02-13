import { useRef, useState, useEffect, useMemo, memo } from 'react';
import { adminApi } from '../services/adminApi';
import { usePerformanceMode } from '../hooks/useReducedMotion';
import './PhotoGridCarousel.css';

interface PhotoGridCarouselProps {
    className?: string;
    style?: React.CSSProperties;
}

const PhotoGridCarousel = ({ className = '', style }: PhotoGridCarouselProps) => {
    const containerRef = useRef<HTMLDivElement>(null);
    const [dimensions, setDimensions] = useState({ w: 1200, h: 800 });
    const [images, setImages] = useState<string[]>([]);
    const { shouldReduceAnimations } = usePerformanceMode();
    const retryCount = useRef(0);

    // Fetch all gallery images in a single batched request
    useEffect(() => {
        const fetchAllImages = async () => {
            try {
                const response = await adminApi.getAllGallerySectionPhotos();
                if (response && response.data && Array.isArray(response.data)) {
                    const allImages = response.data.map((photo) =>
                        photo.url.startsWith('/') ? photo.url : `/${photo.url}`
                    );
                    if (allImages.length > 0) {
                        setImages(allImages);
                    }
                }
            } catch (error) {
                console.error('Failed to fetch gallery images:', error);
                // Auto-retry up to 2 times with exponential backoff
                if (retryCount.current < 2) {
                    retryCount.current += 1;
                    const delay = retryCount.current * 2000;
                    setTimeout(fetchAllImages, delay);
                }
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

    // Seeded PRNG for deterministic image shuffling
    function seededRandom(seed: number) {
        let s = seed;
        return () => {
            s = (s * 16807 + 0) % 2147483647;
            return (s - 1) / 2147483646;
        };
    }

    // Build row data with alternating directions
    const rows = useMemo(() => {
        console.log('PhotoGridCarousel: Building rows with images:', images.length, 'images');
        if (images.length === 0) return [];

        const TILE_W = 200;
        const TILE_H = 150;
        const GAP = 12;
        const MIN_SPEED = 15;
        const MAX_SPEED = 30;

        const cols = Math.ceil(dimensions.w / (TILE_W + GAP)) + 2;
        const rowCount = Math.ceil(dimensions.h / (TILE_H + GAP)) + 1;

        const builtRows = [];

        for (let r = 0; r < rowCount; r++) {
            const rng = seededRandom(r * 7919 + 1301);

            // Shuffle images for this row
            const pool = [...images];
            for (let i = pool.length - 1; i > 0; i--) {
                const j = Math.floor(rng() * (i + 1));
                [pool[i], pool[j]] = [pool[j], pool[i]];
            }

            // Fill tiles
            const rowImages = [];
            for (let i = 0; i < cols; i++) {
                rowImages.push(pool[i % pool.length]);
            }

            // Direction: 1st left, 2nd right, 3rd left, 4th right, 5th left...
            const direction: 'left' | 'right' = r % 2 === 0 ? 'left' : 'right';
            const speed = MIN_SPEED + rng() * (MAX_SPEED - MIN_SPEED);

            builtRows.push({
                rowIndex: r,
                images: rowImages,
                speed,
                direction,
                entryDelay: r * 150, // Stagger entry by row
            });
        }

        console.log('PhotoGridCarousel: Built', builtRows.length, 'rows');
        return builtRows;
    }, [images, dimensions]);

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
            {(() => {
                console.log('PhotoGridCarousel: Rendering with rows:', rows.length);
                return rows.map((row) => (
                    <PhotoCarouselRow
                        key={row.rowIndex}
                        config={row}
                        tileWidth={200}
                        tileHeight={150}
                        gap={12}
                        reducedMotion={shouldReduceAnimations}
                    />
                ));
            })()}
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
}

const PhotoCarouselRow = memo(
    ({ config, tileWidth, tileHeight, gap, reducedMotion }: CarouselRowProps) => {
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
            if (!entered || reducedMotion) return;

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
        }, [entered, speed, direction, setWidth, reducedMotion]);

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
                            <img
                                src={src}
                                alt=""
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
                        </div>
                    ))}
                </div>
            </div>
        );
    }
);

PhotoCarouselRow.displayName = 'PhotoCarouselRow';

export default PhotoGridCarousel;
