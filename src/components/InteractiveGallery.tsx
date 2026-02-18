import React, { useState, useEffect, useRef } from 'react';
import { useSectionPhotos } from '../hooks/useGallerySections';
import { gsap } from 'gsap';
import { MotionPathPlugin } from 'gsap/MotionPathPlugin';

try {
    gsap.registerPlugin(MotionPathPlugin);
} catch (e) {
    console.warn('InteractiveGallery: Failed to register GSAP MotionPathPlugin:', e);
}

interface InteractiveGalleryProps {
    className?: string;
}

const InteractiveGallery: React.FC<InteractiveGalleryProps> = ({ className = '' }) => {
    const { photos: interiorPhotos, loading, error } = useSectionPhotos('home_featured', { fallbackToImages: true });
    const [opened, setOpened] = useState(0);
    const [inPlace, setInPlace] = useState(0);
    const [disabled, setDisabled] = useState(false);
    const containerRef = useRef<HTMLDivElement>(null);
    const touchStartX = useRef<number>(0);
    const touchEndX = useRef<number>(0);

    // Get all images from gallery — cap at 12 to keep GSAP animation stable
    const images = interiorPhotos.slice(0, 12).map((photo, index) => ({
        title: photo.alt_text || `AMC Gallery ${index + 1}`,
        url:
            photo.url.startsWith('/') || photo.url.startsWith('http') ? photo.url : `/${photo.url}`,
    }));

    // Dynamic dot sizes to prevent overflow
    const dotRadius = images.length > 12 ? 5 : 7;
    const dotGap = images.length > 12 ? 8 : 10;

    const onClick = (index: number) => {
        if (!disabled) setOpened(index);
    };

    const onInPlace = (index: number) => setInPlace(index);

    const prev = () => {
        let prevIndex = opened - 1;
        if (prevIndex < 0) prevIndex = images.length - 1;
        onClick(prevIndex);
    };

    const next = () => {
        let nextIndex = opened + 1;
        if (nextIndex >= images.length) nextIndex = 0;
        onClick(nextIndex);
    };

    const handleClickZone = (e: React.MouseEvent<HTMLDivElement>) => {
        if (disabled) return;
        const rect = e.currentTarget.getBoundingClientRect();
        const clickX = e.clientX - rect.left;
        const containerWidth = rect.width;

        if (clickX < containerWidth / 2) {
            prev();
        } else {
            next();
        }
    };

    const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
        touchStartX.current = e.touches[0].clientX;
    };

    const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
        touchEndX.current = e.touches[0].clientX;
    };

    const handleTouchEnd = () => {
        if (disabled) return;
        const swipeThreshold = 50;
        const swipeDistance = touchStartX.current - touchEndX.current;

        if (Math.abs(swipeDistance) > swipeThreshold) {
            if (swipeDistance > 0) {
                next();
            } else {
                prev();
            }
        }

        touchStartX.current = 0;
        touchEndX.current = 0;
    };

    useEffect(() => setDisabled(true), [opened]);
    useEffect(() => setDisabled(false), [inPlace]);

    if (loading) {
        return (
            <div
                className={`relative overflow-hidden rounded-[2.5rem] shadow-2xl min-h-[400px] flex items-center justify-center bg-gradient-to-br from-primary/5 to-accent/5 animate-pulse ${className}`}
            >
                <div className="flex flex-col items-center gap-3">
                    <div className="w-16 h-16 rounded-full bg-primary/10" />
                    <div className="h-3 w-20 rounded bg-primary/10" />
                </div>
            </div>
        );
    }

    if (error) {
        console.error('InteractiveGallery: API error:', error);
    }

    if (images.length === 0) {
        return (
            <div
                className={`relative overflow-hidden min-h-[400px] flex items-center justify-center ${className}`}
            >
                <div className="text-center space-y-3 p-8">
                    <div className="w-16 h-16 mx-auto rounded-full bg-primary/10 flex items-center justify-center">
                        <svg
                            className="w-8 h-8 text-primary/40"
                            fill="none"
                            viewBox="0 0 24 24"
                            stroke="currentColor"
                        >
                            <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={1.5}
                                d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                            />
                        </svg>
                    </div>
                    <p className="text-sm text-foreground/50 font-light">Galeria wnętrz</p>
                </div>
            </div>
        );
    }

    return (
        <div className={`relative ${className}`} ref={containerRef}>
            <style>{`
                @import url('https://fonts.googleapis.com/css2?family=Courier+Prime:wght@700&display=swap');
                
                .interactive-gallery-container {
                    position: relative;
                    width: 100%;
                    height: 100%;
                    overflow: hidden;
                }
                
                .interactive-gallery-shadow {
                    box-shadow:
                        0 2.8px 2.2px rgba(0, 0, 0, 0.02),
                        0 6.7px 5.3px rgba(0, 0, 0, 0.028),
                        0 12.5px 10px rgba(0, 0, 0, 0.035),
                        0 22.3px 17.9px rgba(0, 0, 0, 0.042),
                        0 41.8px 33.4px rgba(0, 0, 0, 0.05),
                        0 100px 80px rgba(0, 0, 0, 0.07);
                }
                
                .gallery-image, .gallery-tabs {
                    position: absolute;
                    top: 0;
                    left: 0;
                    width: 100%;
                    height: 100%;
                }
                
                .gallery-image svg {
                    width: 100%;
                }
                
                .gallery-border {
                    fill: white;
                    fill-opacity: 0;
                    stroke: white;
                    stroke-width: 2;
                    stroke-opacity: 0.7;
                    cursor: pointer;
                    transition: stroke-opacity 0.2s ease;
                }
                
                .gallery-border:hover {
                    stroke-opacity: 1;
                }
                
                .gallery-text {
                    fill: white;
                    font-size: 28px;
                    stroke: black;
                    stroke-width: 1;
                    stroke-opacity: 0.75;
                }
                
                .gallery-tabs {
                    z-index: 100;
                }
                
                .gallery-click-zone {
                    position: absolute;
                    top: 0;
                    bottom: 0;
                    width: 50%;
                    z-index: 102;
                    cursor: pointer;
                    transition: background-color 0.2s ease;
                }
                
                .gallery-click-zone.left {
                    left: 0;
                }
                
                .gallery-click-zone.right {
                    right: 0;
                }
                
                .gallery-click-zone:hover {
                    background-color: rgba(0, 0, 0, 0.05);
                }
                
                @media (max-width: 768px) {
                    .gallery-click-zone:hover {
                        background-color: transparent;
                    }
                }
            `}</style>

            <div
                className="interactive-gallery-container"
                onTouchStart={handleTouchStart}
                onTouchMove={handleTouchMove}
                onTouchEnd={handleTouchEnd}
            >
                {images.map((image, i) => (
                    <div
                        key={image.url}
                        className="gallery-image"
                        style={{ zIndex: inPlace === i ? i : images.length + 1 }}
                    >
                        <GalleryImage
                            total={images.length}
                            id={i}
                            url={image.url}
                            title={image.title}
                            open={opened === i}
                            inPlace={inPlace === i}
                            onInPlace={onInPlace}
                            dotRadius={dotRadius}
                            dotGap={dotGap}
                        />
                    </div>
                ))}
                <div className="gallery-tabs">
                    <GalleryTabs
                        images={images}
                        onSelect={onClick}
                        dotRadius={dotRadius}
                        dotGap={dotGap}
                    />
                </div>
                <div
                    className="gallery-click-zone left"
                    onClick={handleClickZone}
                    aria-label="Poprzednie zdjęcie"
                />
                <div
                    className="gallery-click-zone right"
                    onClick={handleClickZone}
                    aria-label="Następne zdjęcie"
                />
            </div>
        </div>
    );
};

interface GalleryImageProps {
    url: string;
    title: string;
    open: boolean;
    inPlace: boolean;
    id: number;
    onInPlace: (id: number) => void;
    total: number;
    dotRadius: number;
    dotGap: number;
}

const GalleryImage: React.FC<GalleryImageProps> = ({
    url,
    open,
    inPlace,
    id,
    onInPlace,
    total,
    dotRadius,
    dotGap,
}) => {
    const [firstLoad, setFirstLoad] = useState(true);
    const clipRef = useRef<SVGCircleElement>(null);
    const borderRef = useRef<SVGCircleElement>(null);

    const gap = dotGap;
    const circle = dotRadius;
    const defaults = { transformOrigin: 'center center' };
    const duration = 0.4;
    const width = 400;
    const height = 400;
    const scale = 700;

    const bigSize = circle * scale;
    const overlap = 0;

    const getPosSmall = () => ({
        x: width / 2 - (total * (circle * 2 + gap) - gap) / 2 + id * (circle * 2 + gap),
        y: height - 30,
        scale: 1,
    });

    const getPosSmallAbove = () => ({
        x: width / 2 - (total * (circle * 2 + gap) - gap) / 2 + id * (circle * 2 + gap),
        y: height / 2,
        scale: 1,
    });

    const getPosCenter = () => ({ x: width / 2, y: height / 2, scale: 7 });
    const getPosEnd = () => ({ x: width / 2 - bigSize + overlap, y: height / 2, scale: scale });
    const getPosStart = () => ({ x: width / 2 + bigSize - overlap, y: height / 2, scale: scale });

    const onStateChange = () => {
        try {
            setFirstLoad(false);
            if (borderRef.current) {
                gsap.set(borderRef.current, { ...defaults, ...getPosSmall() });
            }
            if (clipRef.current) {
                const flipDuration = firstLoad ? 0 : duration;
                const upDuration = firstLoad ? 0 : 0.2;
                const bounceDuration = firstLoad ? 0.01 : 1;
                const delay = firstLoad ? 0 : flipDuration + upDuration;

                if (open) {
                    gsap.timeline()
                        .set(clipRef.current, { ...defaults, ...getPosSmall() })
                        .to(clipRef.current, {
                            ...defaults,
                            ...getPosCenter(),
                            duration: upDuration,
                            ease: 'power3.inOut',
                        })
                        .to(clipRef.current, {
                            ...defaults,
                            ...getPosEnd(),
                            duration: flipDuration,
                            ease: 'power4.in',
                            onComplete: () => onInPlace(id),
                        });
                } else {
                    gsap.timeline({ overwrite: true })
                        .set(clipRef.current, { ...defaults, ...getPosStart() })
                        .to(clipRef.current, {
                            ...defaults,
                            ...getPosCenter(),
                            delay: delay,
                            duration: flipDuration,
                            ease: 'power4.out',
                        })
                        .to(clipRef.current, {
                            ...defaults,
                            motionPath: [getPosSmallAbove(), getPosSmall()],
                            duration: bounceDuration,
                            ease: 'bounce.out',
                        });
                }
            }
        } catch (e) {
            console.error('InteractiveGallery: GSAP animation error:', e);
        }
    };

    useEffect(onStateChange, [open, clipRef.current]);

    return (
        <svg
            xmlns="http://www.w3.org/2000/svg"
            xmlnsXlink="http://www.w3.org/1999/xlink"
            viewBox={`0 0 ${width} ${height}`}
            preserveAspectRatio="xMidYMid slice"
        >
            <defs>
                <clipPath id={`${id}_circleClip`}>
                    <circle className="clip" cx="0" cy="0" r={circle} ref={clipRef}></circle>
                </clipPath>
                <clipPath id={`${id}_squareClip`}>
                    <rect className="clip" width={width} height={height}></rect>
                </clipPath>
            </defs>
            <g clipPath={`url(#${id + (inPlace ? '_squareClip' : '_circleClip')})`}>
                <image width={width} height={height} xlinkHref={url}></image>
            </g>
        </svg>
    );
};

interface GalleryTabsProps {
    images: Array<{ url: string }>;
    onSelect: (index: number) => void;
    dotRadius: number;
    dotGap: number;
}

const GalleryTabs: React.FC<GalleryTabsProps> = ({ images, onSelect, dotRadius, dotGap }) => {
    const gap = dotGap;
    const circle = dotRadius;
    const width = 400;
    const height = 400;

    const getPosX = (i: number) =>
        width / 2 - (images.length * (circle * 2 + gap) - gap) / 2 + i * (circle * 2 + gap);
    const getPosY = () => height - 30;

    return (
        <svg
            xmlns="http://www.w3.org/2000/svg"
            xmlnsXlink="http://www.w3.org/1999/xlink"
            viewBox={`0 0 ${width} ${height}`}
            preserveAspectRatio="xMidYMid slice"
        >
            {images.map((_, i) => (
                <circle
                    key={i}
                    onClick={() => onSelect(i)}
                    className="gallery-border"
                    cx={getPosX(i)}
                    cy={getPosY()}
                    r={circle + 2}
                />
            ))}
        </svg>
    );
};

export default InteractiveGallery;
