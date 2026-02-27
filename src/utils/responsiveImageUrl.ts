export type OptimizedImageFormat = 'avif' | 'webp' | 'jpeg';

const OPTIMIZE_IMAGE_ROUTE = '/api/optimize-image';

const DEFAULT_QUALITY: Record<OptimizedImageFormat, number> = {
    avif: 60,
    webp: 78,
    jpeg: 86,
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

export function buildOptimizedImageUrl(
    source: string,
    width: number,
    format: OptimizedImageFormat = 'webp',
    quality?: number
): string {
    const normalizedSource = normalizeImageSource(source);
    if (!normalizedSource) return '';

    const params = new URLSearchParams({
        src: normalizedSource,
        width: String(width),
        quality: String(quality ?? DEFAULT_QUALITY[format]),
        format,
    });

    return `${OPTIMIZE_IMAGE_ROUTE}?${params.toString()}`;
}

export function buildOptimizedSrcSet(
    source: string,
    widths: number[],
    format: OptimizedImageFormat,
    quality?: number
): string {
    const uniqueWidths = Array.from(new Set(widths.filter((width) => width > 0))).sort(
        (a, b) => a - b
    );

    return uniqueWidths
        .map((width) => `${buildOptimizedImageUrl(source, width, format, quality)} ${width}w`)
        .join(', ');
}
