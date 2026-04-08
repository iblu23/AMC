export const FEATURED_GALLERY_FRAME_ASPECT_RATIO = 16 / 11;

export const FEATURED_GALLERY_IMAGE_SIZES =
    '(max-width: 767px) 100vw, (max-width: 1279px) 92vw, 1320px';

export const FEATURED_GALLERY_IMAGE_WIDTHS = [640, 960, 1280, 1600] as const;

export const FEATURED_GALLERY_TRANSFORM = {
    height: 1100,
    fit: 'cover' as const,
    position: 'attention' as const,
};

export const FEATURED_GALLERY_BACKGROUND_TRANSFORM = {
    height: 640,
    fit: 'cover' as const,
    position: 'attention' as const,
};
