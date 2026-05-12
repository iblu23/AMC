'use client';

import { useEffect, useMemo, useState } from 'react';
import Image, { type ImageProps } from 'next/image';
import { getBlurDataURL } from '@/lib/images/blurPlaceholders';
import {
    loadAssetManifest,
    resolveImageFromManifest,
    type AssetManifest,
} from '@/lib/images/assetManifestResolver';
import { optimizeForLCP, preloadCriticalImage, releasePreloadLink } from '@/lib/images/imageOptimization';

let cachedAssetManifest: AssetManifest | null = null;
let cachedAssetManifestPromise: Promise<AssetManifest | null> | null = null;

type SmartImageSource = ImageProps['src'];

export interface SmartImageProps extends Omit<ImageProps, 'alt' | 'blurDataURL' | 'placeholder'> {
    alt: string;
    aspectRatio?: number | string;
    wrapperClassName?: string;
    wrapperStyle?: React.CSSProperties;
    blurDataURL?: string;
    blurSeed?: string;
    criticalVisual?: boolean;
    decorative?: boolean;
    fallbackSrc?: SmartImageSource;
    assetManifest?: AssetManifest | null;
    manifestProfile?: string;
}

function resolveSourceKey(src: SmartImageSource): string {
    if (typeof src === 'string') {
        return src;
    }

    const normalizedSource = src as { src?: string; default?: { src: string } };
    return normalizedSource.src ?? normalizedSource.default?.src ?? '';
}

function normalizeAspectRatio(value: number | string | undefined): string | undefined {
    if (typeof value === 'number' && Number.isFinite(value) && value > 0) {
        return String(value);
    }

    if (typeof value !== 'string') {
        return undefined;
    }

    return value.includes(':') ? value.replace(':', ' / ') : value;
}

function isVectorAsset(src: string): boolean {
    return src.endsWith('.svg');
}

export function SmartImage({
    src,
    alt,
    aspectRatio,
    wrapperClassName,
    wrapperStyle,
    blurDataURL,
    blurSeed,
    criticalVisual = false,
    decorative = false,
    fallbackSrc,
    assetManifest,
    manifestProfile,
    sizes,
    fill,
    priority,
    fetchPriority,
    className,
    onError,
    ...props
}: SmartImageProps) {
    const [currentSrc, setCurrentSrc] = useState<SmartImageSource>(src as SmartImageSource);
    const [runtimeManifest, setRuntimeManifest] = useState<AssetManifest | null>(
        () => assetManifest ?? cachedAssetManifest
    );

    useEffect(() => {
        setCurrentSrc(src as SmartImageSource);

        if (typeof src !== 'string') return;

        // Only schedule LCP optimization for the active hero image
        if (criticalVisual && props.width && props.height) {
            const cancelLCP = optimizeForLCP(src, { width: props.width as number, height: props.height as number });
            return () => {
                cancelLCP();
                releasePreloadLink(src);
            };
        }

        // Preload only when both criticalVisual AND priority are set
        // (avoids preloading every adjacent slide via SmartImage — useImagePreload handles those)
        if (criticalVisual && priority) {
            preloadCriticalImage(src, {
                width: props.width as number || 800,
                quality: 85,
                priority: 'high'
            });
            return () => { releasePreloadLink(src); };
        }
    }, [src, criticalVisual, priority, props.width, props.height]);

    useEffect(() => {
        if (assetManifest) {
            cachedAssetManifest = assetManifest;
            setRuntimeManifest(assetManifest);
            return;
        }

        if (runtimeManifest || typeof window === 'undefined') {
            return;
        }

        if (!cachedAssetManifestPromise) {
            cachedAssetManifestPromise = loadAssetManifest().then((manifest) => {
                cachedAssetManifest = manifest;
                return manifest;
            });
        }

        void cachedAssetManifestPromise.then((manifest) => {
            setRuntimeManifest(manifest);
        });
    }, [assetManifest, runtimeManifest]);

    const resolvedManifestSource = useMemo(() => {
        const currentSourceValue = resolveSourceKey(currentSrc);
        if (!runtimeManifest || !currentSourceValue || !currentSourceValue.startsWith('/')) {
            return null;
        }

        return resolveImageFromManifest(runtimeManifest, currentSourceValue, {
            profile: manifestProfile,
        });
    }, [runtimeManifest, currentSrc, manifestProfile]);

    const imageSource = resolvedManifestSource ?? currentSrc;
    const sourceKey = resolveSourceKey(imageSource);
    const shouldUseBlur = !criticalVisual && !decorative && !isVectorAsset(sourceKey);
    const resolvedFetchPriority =
        fetchPriority ?? (criticalVisual || priority ? 'high' : undefined);
    const resolvedBlurDataURL = useMemo(() => {
        if (!shouldUseBlur) {
            return undefined;
        }

        return blurDataURL ?? getBlurDataURL(resolveSourceKey(imageSource), blurSeed);
    }, [blurDataURL, blurSeed, imageSource, shouldUseBlur]);

    const resolvedAspectRatio = normalizeAspectRatio(aspectRatio);
    const needsWrapper = Boolean(fill || wrapperClassName || wrapperStyle || resolvedAspectRatio);

    const imageElement = (
        <Image
            {...props}
            src={imageSource}
            alt={decorative ? '' : alt}
            aria-hidden={decorative || undefined}
            className={className}
            fill={fill}
            priority={priority}
            fetchPriority={resolvedFetchPriority}
            sizes={sizes ?? (fill ? '100vw' : undefined)}
            placeholder={resolvedBlurDataURL ? 'blur' : 'empty'}
            blurDataURL={resolvedBlurDataURL}
            onError={(event) => {
                if (fallbackSrc && resolveSourceKey(fallbackSrc) !== sourceKey) {
                    setCurrentSrc(fallbackSrc);
                    return;
                }

                onError?.(event);
            }}
        />
    );

    if (!needsWrapper) {
        return imageElement;
    }

    const wrapperClasses = [
        'relative overflow-hidden',
        fill ? 'h-full w-full' : '',
        wrapperClassName ?? '',
    ]
        .filter(Boolean)
        .join(' ');

    return (
        <div
            className={wrapperClasses}
            style={{
                ...(resolvedAspectRatio ? { aspectRatio: resolvedAspectRatio } : {}),
                ...wrapperStyle,
            }}
        >
            {imageElement}
        </div>
    );
}

export default SmartImage;
