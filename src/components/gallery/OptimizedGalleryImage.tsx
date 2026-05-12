'use client';

import { forwardRef } from 'react';
import SmartImage from '@/components/images/SmartImage';
import { useGalleryImageOptimization } from '@/hooks/useGalleryPerformance';
import { normalizeImageSource } from '@/utils/responsiveImageUrl';

interface OptimizedGalleryImageProps {
    src: string;
    alt: string;
    width?: number;
    height?: number;
    aspectRatio?: string;
    priority?: boolean;
    decorative?: boolean;
    fallbackSrc?: string;
    className?: string;
    sizes?: string;
    loading?: 'eager' | 'lazy';
    style?: React.CSSProperties;
    index?: number; // For determining preload priority
}

/**
 * Performance-optimized gallery image component that integrates
 * with the Performance Orchestrator to deliver adaptive quality
 * based on device capabilities and network conditions.
 */
const OptimizedGalleryImage = forwardRef<HTMLDivElement, OptimizedGalleryImageProps>(
    (
        {
            src,
            alt,
            width: _width,
            height: _height,
            aspectRatio = '4/3',
            priority = false,
            decorative = false,
            fallbackSrc,
            className,
            sizes,
            loading,
            style,
            index = 0,
        },
        ref
    ) => {
        const imageOptimization = useGalleryImageOptimization();
        
        // Determine loading strategy based on performance config and props
        const loadingMode = loading ?? imageOptimization.getLoadingMode();
        
        // Determine if this image should be preloaded
        const shouldPreload = priority || imageOptimization.shouldPreload(index);
        
        // Calculate quality based on performance configuration
        const _imageQuality = imageOptimization.getQuality(85);
        
        // Generate blur placeholder if enabled
        const shouldUseBlur = imageOptimization.shouldUseBlurPlaceholder && !decorative;
        
        // Build optimized image source
        const optimizedSrc = normalizeImageSource(src);
        const optimizedFallback = fallbackSrc ? normalizeImageSource(fallbackSrc) : undefined;
        
        // Responsive sizes based on typical gallery layouts
        const responsiveSizes = sizes || (
            '(max-width: 768px) 100vw, ' +
            '(max-width: 1024px) 50vw, ' +
            '(max-width: 1440px) 33vw, ' +
            '25vw'
        );
        
        return (
            <div
                ref={ref}
                className={className}
                style={{
                    aspectRatio,
                    ...style,
                }}
            >
                <SmartImage
                    src={optimizedSrc}
                    alt={alt}
                    aspectRatio={aspectRatio}
                    priority={shouldPreload}
                    decorative={decorative}
                    fallbackSrc={optimizedFallback}
                    sizes={responsiveSizes}
                    loading={loadingMode}
                    blurSeed={shouldUseBlur ? optimizedSrc : undefined}
                    criticalVisual={priority}
                    className="w-full h-full object-cover"
                    style={{
                        transition: 'opacity 0.3s ease-in-out',
                    }}
                />
            </div>
        );
    }
);

OptimizedGalleryImage.displayName = 'OptimizedGalleryImage';

export default OptimizedGalleryImage;
