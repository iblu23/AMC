/* eslint-disable @next/next/no-img-element */
import { useState, useEffect, useRef, ImgHTMLAttributes, CSSProperties } from 'react';
import { extractDominantColor } from '../../utils/imageOptimization';
import { gpuLayer } from '../../utils/hardwareAcceleration';

interface ProgressiveImageProps extends Omit<
    ImgHTMLAttributes<HTMLImageElement>,
    'src' | 'placeholder'
> {
    src: string;
    alt: string;
    placeholder?: string;
    blurDataURL?: string;
    priority?: boolean;
    onLoad?: () => void;
    aspectRatio?: string;
    objectFit?: 'cover' | 'contain' | 'fill' | 'none' | 'scale-down';
}

/**
 * Progressive image component with blur-up effect
 * Loads a tiny placeholder first, then transitions to full image
 * Optimized for perceived performance and smooth loading
 */
export function ProgressiveImage({
    src,
    alt,
    placeholder,
    blurDataURL,
    priority = false,
    onLoad,
    className = '',
    aspectRatio,
    objectFit = 'cover',
    style,
    width,
    height,
    ...props
}: ProgressiveImageProps) {
    const DEFAULT_WIDTH = 1600;
    const DEFAULT_HEIGHT = 900;
    const [isLoaded, setIsLoaded] = useState(false);
    const [isInView, setIsInView] = useState(priority);
    const [placeholderColor, setPlaceholderColor] = useState<string>('#f3f4f6');
    const imgRef = useRef<HTMLImageElement>(null);
    const observerRef = useRef<IntersectionObserver | null>(null);

    // Extract dominant color for better placeholder
    useEffect(() => {
        if (blurDataURL || placeholder) {
            extractDominantColor(blurDataURL || placeholder || src).then(setPlaceholderColor);
        }
    }, [blurDataURL, placeholder, src]);

    // Intersection Observer for lazy loading
    useEffect(() => {
        if (priority || !imgRef.current) return;

        observerRef.current = new IntersectionObserver(
            (entries) => {
                entries.forEach((entry) => {
                    if (entry.isIntersecting) {
                        setIsInView(true);
                        observerRef.current?.disconnect();
                    }
                });
            },
            {
                rootMargin: '200px', // Start loading 200px before entering viewport
                threshold: 0.01,
            }
        );

        observerRef.current.observe(imgRef.current);

        return () => {
            observerRef.current?.disconnect();
        };
    }, [priority]);

    const handleLoad = () => {
        setIsLoaded(true);
        onLoad?.();
    };

    const resolvedWidth =
        typeof width === 'number' && width > 0 ? width : DEFAULT_WIDTH;
    const resolvedHeight =
        typeof height === 'number' && height > 0 ? height : DEFAULT_HEIGHT;

    const containerStyle: CSSProperties = {
        position: 'relative',
        overflow: 'hidden',
        backgroundColor: placeholderColor,
        ...(aspectRatio
            ? { aspectRatio }
            : { aspectRatio: `${resolvedWidth} / ${resolvedHeight}` }),
        ...style,
    };

    const imageStyle: CSSProperties = {
        width: '100%',
        height: '100%',
        objectFit,
        transition: 'opacity 0.4s cubic-bezier(0.4, 0, 0.2, 1)',
        opacity: isLoaded ? 1 : 0,
        ...gpuLayer,
    };

    const placeholderStyle: CSSProperties = {
        position: 'absolute',
        inset: 0,
        width: '100%',
        height: '100%',
        objectFit,
        filter: 'blur(20px)',
        transform: 'scale(1.1)', // Prevent blur edge artifacts
        transition: 'opacity 0.4s cubic-bezier(0.4, 0, 0.2, 1)',
        opacity: isLoaded ? 0 : 1,
        ...gpuLayer,
    };

    return (
        <div ref={imgRef} className={className} style={containerStyle}>
            {/* Blur placeholder */}
            {(blurDataURL || placeholder) && (
                <img
                    src={blurDataURL || placeholder}
                    alt=""
                    aria-hidden="true"
                    style={placeholderStyle}
                    loading="eager"
                    width={resolvedWidth}
                    height={resolvedHeight}
                />
            )}

            {/* Main image - only load when in view */}
            {isInView && (
                <img
                    src={src}
                    alt={alt}
                    style={imageStyle}
                    onLoad={handleLoad}
                    loading={priority ? 'eager' : 'lazy'}
                    decoding="async"
                    fetchPriority={priority ? 'high' : 'auto'}
                    width={resolvedWidth}
                    height={resolvedHeight}
                    {...props}
                />
            )}

            {/* Loading shimmer effect */}
            {!isLoaded && (
                <div
                    style={{
                        position: 'absolute',
                        inset: 0,
                        background:
                            'linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.3) 50%, transparent 100%)',
                        animation: 'shimmer 2s infinite',
                        ...gpuLayer,
                    }}
                />
            )}
        </div>
    );
}

export default ProgressiveImage;
