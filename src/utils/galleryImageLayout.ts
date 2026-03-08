const DEFAULT_ASPECT_RATIO = 4 / 3;
const FEATURED_GALLERY_PORTRAIT_THRESHOLD = 0.9;
const FEATURED_GALLERY_PORTRAIT_ASPECT_RATIO = 0.92;

export interface FeaturedGalleryLayout {
    aspectRatio: number;
    isPortrait: boolean;
    imageFit: 'contain' | 'cover';
}

function isPositiveNumber(value?: number): value is number {
    return typeof value === 'number' && Number.isFinite(value) && value > 0;
}

export function clampNumber(value: number, min: number, max: number): number {
    return Math.min(max, Math.max(min, value));
}

export function resolveImageAspectRatio(
    width?: number,
    height?: number,
    fallback = DEFAULT_ASPECT_RATIO
): number {
    if (!isPositiveNumber(width) || !isPositiveNumber(height)) {
        return fallback;
    }

    return width / height;
}

export function getPreviewAspectRatio(
    width?: number,
    height?: number,
    min = 0.82,
    max = 1.35
): number {
    return clampNumber(resolveImageAspectRatio(width, height, 1), min, max);
}

export function getFeaturedGalleryLayout(width?: number, height?: number): FeaturedGalleryLayout {
    const resolvedAspectRatio = resolveImageAspectRatio(width, height, 1);
    const isPortrait = resolvedAspectRatio < FEATURED_GALLERY_PORTRAIT_THRESHOLD;

    return {
        aspectRatio: isPortrait
            ? FEATURED_GALLERY_PORTRAIT_ASPECT_RATIO
            : getPreviewAspectRatio(width, height, FEATURED_GALLERY_PORTRAIT_ASPECT_RATIO, 1.35),
        isPortrait,
        imageFit: isPortrait ? 'cover' : 'contain',
    };
}

export function getContainedTileWidth({
    width,
    height,
    rowHeight,
    minWidth,
    maxWidth,
}: {
    width?: number;
    height?: number;
    rowHeight: number;
    minWidth: number;
    maxWidth: number;
}): number {
    const aspectRatio = resolveImageAspectRatio(width, height);

    return Math.round(clampNumber(rowHeight * aspectRatio, minWidth, maxWidth));
}
