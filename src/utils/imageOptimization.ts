/**
 * Image optimization utilities for modern web formats and performance
 * Supports AVIF, WebP, and progressive JPEG with intelligent fallbacks
 */

import { BREAKPOINTS } from './browserDetection';

export interface ImageOptimizationOptions {
    width?: number;
    height?: number;
    quality?: number;
    format?: 'auto' | 'avif' | 'webp' | 'jpeg' | 'png';
    fit?: 'cover' | 'contain' | 'fill' | 'inside' | 'outside';
    progressive?: boolean;
    blur?: number;
    sharpen?: boolean;
    grayscale?: boolean;
    brightness?: number;
    contrast?: number;
    saturation?: number;
}

export interface ResponsiveImageBreakpoint {
    width: number;
    quality?: number;
    format?: 'auto' | 'avif' | 'webp' | 'jpeg' | 'png';
}

export interface ImageFormats {
    avif?: string;
    webp?: string;
    jpeg?: string;
    png?: string;
    original: string;
}

/**
 * Check browser support for modern image formats
 */
export const checkImageFormatSupport = (): Promise<{
    avif: boolean;
    webp: boolean;
    jpeg2000: boolean;
    jpegXR: boolean;
}> => {
    return new Promise((resolve) => {
        const results = {
            avif: false,
            webp: false,
            jpeg2000: false,
            jpegXR: false,
        };

        let testsCompleted = 0;
        const totalTests = 4;

        const checkComplete = () => {
            testsCompleted++;
            if (testsCompleted === totalTests) {
                resolve(results);
            }
        };

        // Test AVIF support
        const avifImg = new Image();
        avifImg.onload = () => {
            results.avif = true;
            checkComplete();
        };
        avifImg.onerror = checkComplete;
        avifImg.src =
            'data:image/avif;base64,AAAAIGZ0eXBhdmlmAAAAAGF2aWZtaWYxbWlhZk1BMUIAAADybWV0YQAAAAAAAAAoaGRscgAAAAAAAAAAcGljdAAAAAAAAAAAAAAAAGxpYmF2aWYAAAAADnBpdG0AAAAAAAEAAAAeaWxvYwAAAABEAAABAAEAAAABAAABGgAAAB0AAAAoaWluZgAAAAAAAQAAABppbmZlAgAAAAABAABhdjAxQ29sb3IAAAAAamlwcnAAAABLaXBjbwAAABRpc3BlAAAAAAAAAAIAAAACAAAAEHBpeGkAAAAAAwgICAAAAAxhdjFDgQ0MAAAAABNjb2xybmNseAACAAIAAYAAAAAXaXBtYQAAAAAAAAABAAEEAQKDBAAAACVtZGF0EgAKCBgABogQEAwgMg8f8D///8WfhwB8+ErK42A=';

        // Test WebP support
        const webpImg = new Image();
        webpImg.onload = () => {
            results.webp = true;
            checkComplete();
        };
        webpImg.onerror = checkComplete;
        webpImg.src =
            'data:image/webp;base64,UklGRjoAAABXRUJQVlA4IC4AAACyAgCdASoCAAIALmk0mk0iIiIiIgBoSygABc6WWgAA/veff/0PP8bA//LwYAAA';

        // Test JPEG 2000 support
        const jp2Img = new Image();
        jp2Img.onload = () => {
            results.jpeg2000 = true;
            checkComplete();
        };
        jp2Img.onerror = checkComplete;
        jp2Img.src =
            'data:image/jp2;base64,/0//UQAyAAAAAAABAAAAAgAAAAAAAAAAAAAABAAAAAQAAAAAAAAAAAAEBwEBBwEBBwEBBwEB/1IADAAAAAEAAAQEAAH/2AMQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAH/2AMQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAH/2AMQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAH/2AMQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAH/2AMQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAH/2AMQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAH/2AMQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAH/2AMQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAH/2AMQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAH/2AMQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAH/2AMQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAEQAAE=';

        // Test JPEG XR support
        const jpxrImg = new Image();
        jpxrImg.onload = () => {
            results.jpegXR = true;
            checkComplete();
        };
        jpxrImg.onerror = checkComplete;
        jpxrImg.src =
            'data:image/vnd.ms-photo;base64,SUm8AQgAAAAFAAG8AQAQAAAASgAAAIC8BAABAAAAAQAAAIG8BAABAAAAAQAAAAG8BAABAAAASgAAAAK8BAABAAAADQAAAAe8BAABAAAAUgAAAAq8BAABAAAAUgAAACK8BAABAAAACgAAAAAAAABBU0NJSQAAAFhNUF9EQVRBOkdBUyBHQU0AAAA=';

        // Fallback timeout
        setTimeout(() => {
            while (testsCompleted < totalTests) {
                checkComplete();
            }
        }, 1000);
    });
};

/**
 * Get the best supported image format for the browser
 */
export const getBestImageFormat = async (): Promise<string> => {
    const support = await checkImageFormatSupport();

    if (support.avif) return 'avif';
    if (support.webp) return 'webp';
    return 'jpeg';
};

/**
 * Generate optimized image URL with query parameters
 */
export const generateOptimizedImageUrl = (
    baseUrl: string,
    options: ImageOptimizationOptions = {}
): string => {
    const url = new URL(baseUrl, window.location.origin);

    // Add optimization parameters
    if (options.width) url.searchParams.set('w', String(options.width));
    if (options.height) url.searchParams.set('h', String(options.height));
    if (options.quality) url.searchParams.set('q', String(options.quality));
    if (options.format && options.format !== 'auto') {
        url.searchParams.set('f', options.format);
    }
    if (options.fit) url.searchParams.set('fit', options.fit);
    if (options.progressive) url.searchParams.set('progressive', 'true');
    if (options.blur) url.searchParams.set('blur', String(options.blur));
    if (options.sharpen) url.searchParams.set('sharpen', 'true');
    if (options.grayscale) url.searchParams.set('grayscale', 'true');
    if (options.brightness) url.searchParams.set('brightness', String(options.brightness));
    if (options.contrast) url.searchParams.set('contrast', String(options.contrast));
    if (options.saturation) url.searchParams.set('saturation', String(options.saturation));

    return url.toString();
};

/**
 * Generate srcSet for responsive images
 */
export const generateSrcSet = (
    baseUrl: string,
    breakpoints: ResponsiveImageBreakpoint[],
    baseOptions: ImageOptimizationOptions = {}
): string => {
    return breakpoints
        .map((breakpoint) => {
            const options: ImageOptimizationOptions = {
                ...baseOptions,
                width: breakpoint.width,
                quality: breakpoint.quality || baseOptions.quality,
                format: breakpoint.format || baseOptions.format,
            };

            const url = generateOptimizedImageUrl(baseUrl, options);
            return `${url} ${breakpoint.width}w`;
        })
        .join(', ');
};

/**
 * Generate multiple image formats for picture element
 */
export const generateImageFormats = async (
    baseUrl: string,
    options: ImageOptimizationOptions = {}
): Promise<ImageFormats> => {
    const support = await checkImageFormatSupport();
    const formats: ImageFormats = {
        original: baseUrl,
    };

    // Generate AVIF version if supported
    if (support.avif) {
        formats.avif = generateOptimizedImageUrl(baseUrl, {
            ...options,
            format: 'avif',
        });
    }

    // Generate WebP version if supported
    if (support.webp) {
        formats.webp = generateOptimizedImageUrl(baseUrl, {
            ...options,
            format: 'webp',
        });
    }

    // Generate optimized JPEG version
    formats.jpeg = generateOptimizedImageUrl(baseUrl, {
        ...options,
        format: 'jpeg',
    });

    // Generate PNG version if original is PNG
    if (baseUrl.toLowerCase().includes('.png')) {
        formats.png = generateOptimizedImageUrl(baseUrl, {
            ...options,
            format: 'png',
        });
    }

    return formats;
};

/**
 * Default responsive breakpoints for images
 */
export const defaultBreakpoints: ResponsiveImageBreakpoint[] = [
    { width: 320, quality: 75 },
    { width: 640, quality: 80 },
    { width: 768, quality: 80 },
    { width: 1024, quality: 85 },
    { width: 1280, quality: 85 },
    { width: 1600, quality: 90 },
    { width: 1920, quality: 90 },
];

/**
 * Generate responsive sizes attribute
 */
export const generateSizes = (breakpoints: { maxWidth: string; size: string }[]): string => {
    return breakpoints
        .map((bp, index) => {
            if (index === breakpoints.length - 1) {
                return bp.size; // Last breakpoint doesn't need media query
            }
            return `(max-width: ${bp.maxWidth}) ${bp.size}`;
        })
        .join(', ');
};

/**
 * Common responsive sizes configurations
 */
export const commonSizes = {
    full: '100vw',
    half: `(max-width: ${BREAKPOINTS.MD}px) 100vw, 50vw`,
    third: `(max-width: ${BREAKPOINTS.MD}px) 100vw, 33vw`,
    quarter: `(max-width: ${BREAKPOINTS.MD}px) 100vw, 25vw`,
    hero: '100vw',
    thumbnail: '(max-width: 480px) 100px, 150px',
    avatar: '(max-width: 480px) 40px, 60px',
    gallery: `(max-width: 480px) 100vw, (max-width: ${BREAKPOINTS.MD}px) 50vw, 25vw`,
};

/**
 * Calculate optimal image dimensions based on container and device pixel ratio
 */
export const calculateOptimalDimensions = (
    containerWidth: number,
    containerHeight: number,
    aspectRatio?: number,
    maxDPR: number = 3
): { width: number; height: number } => {
    const dpr = Math.min(window.devicePixelRatio || 1, maxDPR);

    let width = Math.round(containerWidth * dpr);
    let height = containerHeight ? Math.round(containerHeight * dpr) : width;

    // Apply aspect ratio if provided
    if (aspectRatio && !containerHeight) {
        height = Math.round(width / aspectRatio);
    } else if (aspectRatio && containerHeight) {
        // Adjust to fit aspect ratio while respecting container constraints
        const containerAspectRatio = containerWidth / containerHeight;
        if (containerAspectRatio > aspectRatio) {
            width = Math.round(height * aspectRatio);
        } else {
            height = Math.round(width / aspectRatio);
        }
    }

    return { width, height };
};

/**
 * Create a low-quality image placeholder (LQIP)
 */
export const generateLQIP = (
    baseUrl: string,
    options: { width?: number; blur?: number; quality?: number } = {}
): string => {
    const lqipOptions: ImageOptimizationOptions = {
        width: options.width || 40,
        quality: options.quality || 20,
        blur: options.blur || 5,
        format: 'jpeg',
    };

    return generateOptimizedImageUrl(baseUrl, lqipOptions);
};

/**
 * Preload critical images for better performance
 */
export const preloadCriticalImages = (
    images: Array<{ src: string; options?: ImageOptimizationOptions }>
): void => {
    images.forEach(({ src, options = {} }) => {
        const link = document.createElement('link');
        link.rel = 'preload';
        link.as = 'image';
        link.href = generateOptimizedImageUrl(src, options);
        link.crossOrigin = 'anonymous';
        document.head.appendChild(link);
    });
};

/**
 * Image loading priority helper
 */
export const getImageLoadingStrategy = (
    position: 'above-fold' | 'below-fold' | 'critical'
): {
    loading: 'eager' | 'lazy';
    fetchPriority: 'high' | 'low' | 'auto';
    decoding: 'sync' | 'async';
} => {
    switch (position) {
        case 'critical':
        case 'above-fold':
            return {
                loading: 'eager',
                fetchPriority: 'high',
                decoding: 'sync',
            };
        case 'below-fold':
            return {
                loading: 'lazy',
                fetchPriority: 'auto',
                decoding: 'async',
            };
        default:
            return {
                loading: 'lazy',
                fetchPriority: 'auto',
                decoding: 'async',
            };
    }
};

/**
 * Monitor image loading performance
 */
export const monitorImagePerformance = (imageUrl: string): void => {
    if ('PerformanceObserver' in window) {
        const observer = new PerformanceObserver((list) => {
            const entries = list.getEntries();
            entries.forEach((entry) => {
                if (entry.name.includes(imageUrl)) {
                    const resourceEntry = entry as PerformanceResourceTiming;
                    console.log('Image Performance:', {
                        url: entry.name,
                        loadTime: resourceEntry.responseEnd - entry.startTime,
                        size: resourceEntry.transferSize,
                        cached: resourceEntry.transferSize === 0,
                    });
                }
            });
        });

        observer.observe({ entryTypes: ['resource'] });

        // Clean up after 10 seconds
        setTimeout(() => observer.disconnect(), 10000);
    }
};

/**
 * Image error handling and fallbacks
 */
export const createImageWithFallback = (
    primarySrc: string,
    fallbackSrc: string,
    onLoad?: () => void,
    onError?: () => void
): HTMLImageElement => {
    const img = new Image();
    let hasFailed = false;

    img.onload = () => {
        if (!hasFailed) {
            onLoad?.();
        }
    };

    img.onerror = () => {
        if (!hasFailed && fallbackSrc !== primarySrc) {
            hasFailed = true;
            img.src = fallbackSrc;
        } else {
            onError?.();
        }
    };

    img.src = primarySrc;
    return img;
};

/**
 * Extract dominant colors from an image for placeholder generation
 */
export const extractDominantColor = async (imageUrl: string): Promise<string> => {
    return new Promise((resolve) => {
        const img = new Image();
        img.crossOrigin = 'anonymous';

        img.onload = () => {
            try {
                const canvas = document.createElement('canvas');
                const ctx = canvas.getContext('2d');

                if (!ctx) {
                    resolve('#f3f4f6'); // Default gray
                    return;
                }

                // Scale down for performance
                const size = 10;
                canvas.width = size;
                canvas.height = size;

                ctx.drawImage(img, 0, 0, size, size);
                const imageData = ctx.getImageData(0, 0, size, size).data;

                // Simple dominant color extraction
                let r = 0,
                    g = 0,
                    b = 0;
                const pixelCount = size * size;

                for (let i = 0; i < imageData.length; i += 4) {
                    r += imageData[i];
                    g += imageData[i + 1];
                    b += imageData[i + 2];
                }

                r = Math.round(r / pixelCount);
                g = Math.round(g / pixelCount);
                b = Math.round(b / pixelCount);

                resolve(`rgb(${r}, ${g}, ${b})`);
            } catch (error) {
                resolve('#f3f4f6'); // Default gray on error
            }
        };

        img.onerror = () => resolve('#f3f4f6');
        img.src = imageUrl;
    });
};
