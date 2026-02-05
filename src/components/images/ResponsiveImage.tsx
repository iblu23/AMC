import React, { useState, useRef, useEffect } from 'react';

interface ResponsiveImageProps {
    src: string;
    alt: string;
    width?: number;
    height?: number;
    sizes?: string;
    className?: string;
    loading?: 'lazy' | 'eager';
    priority?: boolean;
    quality?: number;
    placeholder?: 'blur' | 'empty' | string;
    onLoad?: () => void;
    onError?: () => void;
    fallbackSrc?: string;
    webpSrc?: string;
    avifSrc?: string;
    srcSet?: string;
    objectFit?: 'cover' | 'contain' | 'fill' | 'none' | 'scale-down';
    aspectRatio?: string;
}

/**
 * Modern responsive image component with AVIF/WebP support and lazy loading
 * Implements modern web standards for optimal image delivery
 */
export const ResponsiveImage: React.FC<ResponsiveImageProps> = ({
    src,
    alt,
    width,
    height,
    sizes = '100vw',
    className = '',
    loading = 'lazy',
    priority = false,
    quality = 80,
    placeholder = 'blur',
    onLoad,
    onError,
    fallbackSrc,
    webpSrc,
    avifSrc,
    srcSet,
    objectFit = 'cover',
    aspectRatio,
}) => {
    const [isLoaded, setIsLoaded] = useState(false);
    const [isError, setIsError] = useState(false);
    const [currentSrc, setCurrentSrc] = useState<string>('');
    const imgRef = useRef<HTMLImageElement>(null);
    const [isIntersecting, setIsIntersecting] = useState(priority);

    // Generate responsive sources
    const generateSources = () => {
        const sources = [];
        const baseQuality = quality;

        // AVIF sources (modern, best compression)
        if (avifSrc || src) {
            const avifSource = avifSrc || src.replace(/\.(jpe?g|png|webp)$/i, '.avif');
            sources.push({
                srcSet: generateSrcSet(avifSource, baseQuality),
                type: 'image/avif',
                sizes,
            });
        }

        // WebP sources (good compression, wide support)
        if (webpSrc || src) {
            const webpSource = webpSrc || src.replace(/\.(jpe?g|png)$/i, '.webp');
            sources.push({
                srcSet: generateSrcSet(webpSource, baseQuality),
                type: 'image/webp',
                sizes,
            });
        }

        return sources;
    };

    // Generate srcSet for different resolutions
    const generateSrcSet = (baseSrc: string, baseQuality: number) => {
        if (srcSet) return srcSet;

        const densities = [1, 2, 3];
        const qualities = [
            baseQuality,
            Math.max(baseQuality - 10, 60),
            Math.max(baseQuality - 20, 50),
        ];

        return densities
            .map((density, index) => {
                const url = new URL(baseSrc, window.location.origin);
                url.searchParams.set('w', String(Math.round((width || 800) * density)));
                url.searchParams.set('q', String(qualities[index]));
                return `${url.toString()} ${density}x`;
            })
            .join(', ');
    };

    // Intersection Observer for lazy loading
    useEffect(() => {
        if (priority || loading === 'eager') {
            setIsIntersecting(true);
            return;
        }

        const observer = new IntersectionObserver(
            ([entry]) => {
                if (entry.isIntersecting) {
                    setIsIntersecting(true);
                    observer.disconnect();
                }
            },
            {
                rootMargin: '50px', // Start loading 50px before entering viewport
                threshold: 0.1,
            }
        );

        if (imgRef.current) {
            observer.observe(imgRef.current);
        }

        return () => observer.disconnect();
    }, [priority, loading]);

    // Handle image loading
    const handleLoad = () => {
        setIsLoaded(true);
        setIsError(false);
        onLoad?.();
    };

    const handleError = () => {
        setIsError(true);
        if (fallbackSrc && currentSrc !== fallbackSrc) {
            setCurrentSrc(fallbackSrc);
        } else {
            onError?.();
        }
    };

    // Set initial src when intersecting
    useEffect(() => {
        if (isIntersecting && !currentSrc) {
            setCurrentSrc(src);
        }
    }, [isIntersecting, src, currentSrc]);

    // Generate placeholder
    const getPlaceholder = () => {
        if (placeholder === 'empty') return '';
        if (typeof placeholder === 'string' && placeholder !== 'blur') {
            return placeholder;
        }

        // Generate blur placeholder
        const canvas = document.createElement('canvas');
        canvas.width = 40;
        canvas.height = 30;
        const ctx = canvas.getContext('2d');
        if (ctx) {
            const gradient = ctx.createLinearGradient(0, 0, 40, 30);
            gradient.addColorStop(0, '#f3f4f6');
            gradient.addColorStop(1, '#e5e7eb');
            ctx.fillStyle = gradient;
            ctx.fillRect(0, 0, 40, 30);
        }
        return canvas.toDataURL();
    };

    // Styles
    const containerStyle: React.CSSProperties = {
        position: 'relative',
        overflow: 'hidden',
        ...(aspectRatio && { aspectRatio }),
        ...(width && { width }),
        ...(height && { height }),
    };

    const imageStyle: React.CSSProperties = {
        width: '100%',
        height: '100%',
        objectFit,
        transition: 'opacity 0.3s ease-in-out, filter 0.3s ease-in-out',
        opacity: isLoaded ? 1 : 0,
        filter: isLoaded ? 'none' : 'blur(5px)',
    };

    const placeholderStyle: React.CSSProperties = {
        position: 'absolute',
        top: 0,
        left: 0,
        width: '100%',
        height: '100%',
        objectFit,
        opacity: isLoaded ? 0 : 1,
        transition: 'opacity 0.3s ease-in-out',
        filter: 'blur(2px)',
        transform: 'scale(1.1)', // Slightly scale to hide blur edges
    };

    const sources = generateSources();

    return (
        <div
            className={`responsive-image-container ${className}`}
            style={containerStyle}
            ref={imgRef}
        >
            {/* Placeholder */}
            {placeholder !== 'empty' && !isLoaded && (
                <img src={getPlaceholder()} alt="" style={placeholderStyle} aria-hidden="true" />
            )}

            {/* Main image with modern format support */}
            {isIntersecting && (
                <picture>
                    {/* Modern format sources */}
                    {sources.map((source, index) => (
                        <source
                            key={index}
                            srcSet={source.srcSet}
                            type={source.type}
                            sizes={source.sizes}
                        />
                    ))}

                    {/* Fallback image */}
                    <img
                        src={currentSrc || src}
                        alt={alt}
                        width={width}
                        height={height}
                        style={imageStyle}
                        loading={priority ? 'eager' : 'lazy'}
                        decoding={priority ? 'sync' : 'async'}
                        onLoad={handleLoad}
                        onError={handleError}
                        fetchPriority={priority ? 'high' : 'auto'}
                    />
                </picture>
            )}

            {/* Loading indicator */}
            {isIntersecting && !isLoaded && !isError && (
                <div
                    className="absolute inset-0 flex items-center justify-center bg-gray-100 dark:bg-gray-800"
                    aria-label="Loading image"
                >
                    <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                </div>
            )}

            {/* Error state */}
            {isError && (
                <div
                    className="absolute inset-0 flex items-center justify-center bg-gray-100 dark:bg-gray-800 text-gray-500 dark:text-gray-400"
                    aria-label="Image failed to load"
                >
                    <div className="text-center">
                        <svg
                            className="w-12 h-12 mx-auto mb-2 opacity-50"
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
                        <p className="text-sm">Image unavailable</p>
                    </div>
                </div>
            )}

            {/* Schema.org structured data for SEO */}
            {isLoaded && (
                <script
                    type="application/ld+json"
                    dangerouslySetInnerHTML={{
                        __html: JSON.stringify({
                            '@context': 'https://schema.org',
                            '@type': 'ImageObject',
                            url: currentSrc || src,
                            width,
                            height,
                            description: alt,
                        }),
                    }}
                />
            )}
        </div>
    );
};

/**
 * Optimized image component for hero sections
 */
export const HeroImage: React.FC<ResponsiveImageProps> = (props) => {
    return (
        <ResponsiveImage
            {...props}
            priority={true}
            loading="eager"
            quality={90}
            className={`hero-image ${props.className || ''}`}
        />
    );
};

/**
 * Gallery image component with aspect ratio support
 */
interface GalleryImageProps extends ResponsiveImageProps {
    aspectRatio?: '1:1' | '4:3' | '16:9' | '3:2' | string;
}

export const GalleryImage: React.FC<GalleryImageProps> = ({
    aspectRatio = '4:3',
    objectFit = 'cover',
    ...props
}) => {
    return (
        <ResponsiveImage
            {...props}
            aspectRatio={aspectRatio}
            objectFit={objectFit}
            className={`gallery-image ${props.className || ''}`}
        />
    );
};

/**
 * Avatar image component
 */
interface AvatarImageProps extends ResponsiveImageProps {
    size?: 'sm' | 'md' | 'lg' | 'xl';
    shape?: 'circle' | 'square' | 'rounded';
}

export const AvatarImage: React.FC<AvatarImageProps> = ({
    size = 'md',
    shape = 'circle',
    objectFit = 'cover',
    ...props
}) => {
    const sizeClasses = {
        sm: 'w-8 h-8',
        md: 'w-12 h-12',
        lg: 'w-16 h-16',
        xl: 'w-24 h-24',
    };

    const shapeClasses = {
        circle: 'rounded-full',
        square: '',
        rounded: 'rounded-lg',
    };

    return (
        <ResponsiveImage
            {...props}
            objectFit={objectFit}
            aspectRatio="1:1"
            className={`avatar-image ${sizeClasses[size]} ${shapeClasses[shape]} ${props.className || ''}`}
        />
    );
};

export default ResponsiveImage;
