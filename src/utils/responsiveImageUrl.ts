export type OptimizedImageFormat = 'avif' | 'webp' | 'jpeg';
export type OptimizedImageFit = 'inside' | 'cover';
export type OptimizedImagePosition = 'center' | 'attention' | 'entropy';
export type DeviceMediaClass =
    | 'iphone'
    | 'tablet-retina'
    | 'tablet'
    | 'android-flagship'
    | 'android-mid'
    | 'desktop';

const OPTIMIZE_IMAGE_ROUTE = '/api/optimize-image';

const DEFAULT_QUALITY: Record<OptimizedImageFormat, number> = {
    avif: 60,
    webp: 78,
    jpeg: 86,
};

export type GalleryImageSources = {
    url?: string | null;
    image_url?: string | null;
    original_url?: string | null;
    webp_url?: string | null;
    avif_url?: string | null;
    thumbnail_url?: string | null;
};

type OptimizedImageTransformOptions = {
    height?: number;
    fit?: OptimizedImageFit;
    position?: OptimizedImagePosition;
};

export function normalizeImageSource(source: string): string {
    const value = source.trim();
    if (!value) return '';

    if (value.startsWith('/media-proxy')) {
        try {
            const proxyUrl = new URL(value, 'http://localhost');
            const proxiedSource = proxyUrl.searchParams.get('src');
            if (proxiedSource) {
                return decodeURIComponent(proxiedSource);
            }
        } catch {
            return value;
        }
    }

    if (value.startsWith('http://') || value.startsWith('https://') || value.startsWith('/')) {
        return value;
    }

    return `/${value.replace(/^\/+/, '')}`;
}

function firstNormalizedSource(...sources: Array<string | null | undefined>): string {
    for (const source of sources) {
        if (!source || !source.trim()) {
            continue;
        }

        const normalized = normalizeImageSource(source);
        if (normalized) {
            return normalized;
        }
    }

    return '';
}

export function getGalleryPrimaryImageSource(photo: GalleryImageSources): string {
    return firstNormalizedSource(
        photo.original_url,
        photo.image_url,
        photo.url,
        photo.webp_url,
        photo.avif_url,
        photo.thumbnail_url
    );
}

export function getGalleryDecorativeImageSource(photo: GalleryImageSources): string {
    return firstNormalizedSource(
        photo.thumbnail_url,
        photo.webp_url,
        photo.avif_url,
        photo.image_url,
        photo.url,
        photo.original_url
    );
}

export function buildOptimizedImageUrl(
    source: string,
    width: number,
    format: OptimizedImageFormat = 'webp',
    quality?: number,
    transform?: OptimizedImageTransformOptions
): string {
    const normalizedSource = normalizeImageSource(source);
    if (!normalizedSource) return '';

    const params = new URLSearchParams({
        src: normalizedSource,
        width: String(width),
        quality: String(quality ?? DEFAULT_QUALITY[format]),
        format,
    });

    if (transform?.height && Number.isFinite(transform.height) && transform.height > 0) {
        params.set('height', String(Math.round(transform.height)));
    }

    if (transform?.fit && transform.fit !== 'inside') {
        params.set('fit', transform.fit);
    }

    if (transform?.position && transform.position !== 'center') {
        params.set('position', transform.position);
    }

    return `${OPTIMIZE_IMAGE_ROUTE}?${params.toString()}`;
}

export function buildOptimizedSrcSet(
    source: string,
    widths: number[],
    format: OptimizedImageFormat,
    quality?: number,
    transform?: OptimizedImageTransformOptions
): string {
    const uniqueWidths = Array.from(new Set(widths.filter((width) => width > 0))).sort(
        (a, b) => a - b
    );

    return uniqueWidths
        .map(
            (width) =>
                `${buildOptimizedImageUrl(source, width, format, quality, transform)} ${width}w`
        )
        .join(', ');
}

export function getDeviceMediaProfile(deviceClass: DeviceMediaClass): {
    widths: number[];
    sizes: string;
    quality: Record<OptimizedImageFormat, number>;
} {
    switch (deviceClass) {
        case 'iphone':
            return {
                widths: [360, 390, 430, 640, 750, 828],
                sizes: '(max-width: 640px) 100vw, 640px',
                quality: { avif: 56, webp: 74, jpeg: 82 },
            };
        case 'tablet-retina':
            return {
                widths: [768, 820, 1024, 1180, 1366, 1536, 1920],
                sizes: '(max-width: 1024px) 96vw, (max-width: 1366px) 88vw, 1600px',
                quality: { avif: 62, webp: 80, jpeg: 86 },
            };
        case 'tablet':
            return {
                widths: [640, 750, 828, 1024, 1200, 1366],
                sizes: '(max-width: 1024px) 94vw, 1200px',
                quality: { avif: 60, webp: 78, jpeg: 85 },
            };
        case 'android-flagship':
            return {
                widths: [412, 480, 720, 900, 1080, 1280],
                sizes: '(max-width: 640px) 100vw, (max-width: 1024px) 90vw, 1200px',
                quality: { avif: 60, webp: 79, jpeg: 85 },
            };
        case 'android-mid':
            return {
                widths: [360, 412, 640, 768, 900, 1080],
                sizes: '(max-width: 640px) 100vw, (max-width: 1024px) 88vw, 1080px',
                quality: { avif: 54, webp: 72, jpeg: 80 },
            };
        default:
            return {
                widths: [640, 960, 1280, 1600, 1920, 2560],
                sizes: '(max-width: 768px) 100vw, (max-width: 1440px) 90vw, 1600px',
                quality: { avif: 62, webp: 80, jpeg: 86 },
            };
    }
}

export function buildDeviceVideoSourceSet(
    basePath: string,
    deviceClass: DeviceMediaClass
): Array<{ type: 'video/webm' | 'video/mp4'; src: string; media?: string }> {
    const profile = getDeviceMediaProfile(deviceClass);
    const topWidth = profile.widths[profile.widths.length - 1];

    return [
        {
            type: 'video/webm',
            src: `${basePath}-${topWidth}.webm`,
            media: `(max-width: ${topWidth}px)`,
        },
        {
            type: 'video/mp4',
            src: `${basePath}-${topWidth}.mp4`,
            media: `(max-width: ${topWidth}px)`,
        },
    ];
}
