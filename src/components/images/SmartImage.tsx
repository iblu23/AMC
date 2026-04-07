'use client';

import { useEffect, useMemo, useState } from 'react';
import Image, { type ImageProps } from 'next/image';
import { getBlurDataURL } from '@/lib/images/blurPlaceholders';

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
    sizes,
    fill,
    priority,
    className,
    onError,
    ...props
}: SmartImageProps) {
    const [currentSrc, setCurrentSrc] = useState<SmartImageSource>(src as SmartImageSource);

    useEffect(() => {
        setCurrentSrc(src as SmartImageSource);
    }, [src]);

    const sourceKey = resolveSourceKey(currentSrc);
    const shouldUseBlur = !criticalVisual && !decorative && !isVectorAsset(sourceKey);
    const resolvedBlurDataURL = useMemo(() => {
        if (!shouldUseBlur) {
            return undefined;
        }

        return blurDataURL ?? getBlurDataURL(resolveSourceKey(currentSrc), blurSeed);
    }, [blurDataURL, blurSeed, currentSrc, shouldUseBlur]);

    const resolvedAspectRatio = normalizeAspectRatio(aspectRatio);
    const needsWrapper = Boolean(fill || wrapperClassName || wrapperStyle || resolvedAspectRatio);

    const imageElement = (
        <Image
            {...props}
            src={currentSrc}
            alt={decorative ? '' : alt}
            aria-hidden={decorative || undefined}
            className={className}
            fill={fill}
            priority={priority}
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

    return (
        <div
            className={`relative overflow-hidden ${wrapperClassName ?? ''}`.trim()}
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
