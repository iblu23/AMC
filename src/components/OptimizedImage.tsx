import { useState, useEffect, useRef, ImgHTMLAttributes, forwardRef } from 'react';

interface OptimizedImageProps extends Omit<ImgHTMLAttributes<HTMLImageElement>, 'src' | 'alt'> {
    src: string;
    alt: string;
    priority?: boolean;
    className?: string;
    sizes?: string;
    aspectRatio?: string;
}

/**
 * Optimized image component with lazy loading and modern format support
 * Automatically generates WebP and AVIF sources when available
 * Includes responsive sizing and blur placeholder
 */
export const OptimizedImage = forwardRef<HTMLImageElement, OptimizedImageProps>(
    (
        {
            src,
            alt,
            priority = false,
            className = '',
            sizes = '100vw',
            aspectRatio,
            width,
            height,
            ...props
        },
        ref
    ) => {
        const DEFAULT_WIDTH = 1600;
        const DEFAULT_HEIGHT = 900;
        const [loaded, setLoaded] = useState(false);
        const [error, setError] = useState(false);
        const [imageSrc, setImageSrc] = useState(src);
        const loadedRef = useRef(false);

        useEffect(() => {
            // Reset loaded state when src changes
            if (src !== imageSrc) {
                setLoaded(false);
                setError(false);
                setImageSrc(src);
                loadedRef.current = false;
            }
        }, [src, imageSrc]);

        useEffect(() => {
            // Preload priority images
            if (priority) {
                const img = new Image();
                img.src = src;
                img.onload = () => {
                    setLoaded(true);
                    loadedRef.current = true;
                };
            }
        }, [src, priority]);

        // Check if it's an external URL (don't generate modern formats for external images)
        const isExternalUrl = src.startsWith('http://') || src.startsWith('https://');

        // Generate modern format URLs only for local images
        const webpSrc = isExternalUrl ? null : src.replace(/\.(jpg|jpeg|png)$/i, '.webp');
        const avifSrc = isExternalUrl ? null : src.replace(/\.(jpg|jpeg|png)$/i, '.avif');

        const handleLoad = () => {
            if (!loadedRef.current) {
                setLoaded(true);
                loadedRef.current = true;
            }
        };

        const handleError = () => {
            setError(true);
            // Fallback to original if modern formats fail
            setImageSrc(src);
        };

        const parsedWidth = Number(width);
        const parsedHeight = Number(height);
        const resolvedWidth =
            Number.isFinite(parsedWidth) && parsedWidth > 0 ? parsedWidth : DEFAULT_WIDTH;
        const resolvedHeight =
            Number.isFinite(parsedHeight) && parsedHeight > 0 ? parsedHeight : DEFAULT_HEIGHT;
        const resolvedAspectRatio =
            aspectRatio ||
            `${resolvedWidth} / ${resolvedHeight}`;

        return (
            <div
                className={`relative overflow-hidden ${aspectRatio ? '' : ''}`}
                style={resolvedAspectRatio ? { aspectRatio: resolvedAspectRatio } : {}}
            >
                <picture>
                    {/* AVIF format - best compression (only for local images) */}
                    {avifSrc && <source srcSet={avifSrc} type="image/avif" />}

                    {/* WebP format - good compression, wide support (only for local images) */}
                    {webpSrc && <source srcSet={webpSrc} type="image/webp" />}

                    {/* Fallback to original format */}
                    <img
                        ref={ref}
                        src={imageSrc}
                        alt={alt}
                        className={`${className} transition-opacity duration-300 ease-in-out`}
                        style={{ opacity: loaded || loadedRef.current ? 1 : 0 }}
                        loading={priority ? 'eager' : 'lazy'}
                        decoding="async"
                        fetchPriority={priority ? 'high' : 'auto'}
                        sizes={sizes}
                        width={resolvedWidth}
                        height={resolvedHeight}
                        onLoad={handleLoad}
                        onError={handleError}
                        {...props}
                    />
                </picture>

                {/* Loading placeholder with blur effect */}
                {!loaded && !error && (
                    <div
                        className={
                            'absolute inset-0 bg-gradient-to-br from-slate-200 to-slate-300 dark:from-slate-700 dark:to-slate-800 animate-pulse'
                        }
                    >
                        <div className="absolute inset-0 backdrop-blur-sm" />
                    </div>
                )}

                {/* Error state */}
                {error && (
                    <div className="absolute inset-0 flex items-center justify-center bg-slate-100 dark:bg-slate-800">
                        <svg
                            className="w-12 h-12 text-slate-400"
                            fill="none"
                            viewBox="0 0 24 24"
                            stroke="currentColor"
                        >
                            <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                            />
                        </svg>
                    </div>
                )}
            </div>
        );
    }
);

OptimizedImage.displayName = 'OptimizedImage';
