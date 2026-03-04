export const CACHE_CONTROL = {
    IMMUTABLE_VERSIONED_ASSET: 'public, max-age=31536000, immutable',
    PUBLIC_ASSET_SWR_LONG: 'public, max-age=86400, s-maxage=604800, stale-while-revalidate=2592000',
    SEMI_DYNAMIC_SWR: 'public, max-age=300, s-maxage=3600, stale-while-revalidate=86400',
    PRIVATE_SHORT_LIVED: 'private, max-age=30, stale-while-revalidate=120',
    NO_STORE: 'no-store, no-cache, must-revalidate',
} as const;

export function applyCacheControl(
    headers: Headers,
    cacheControl: (typeof CACHE_CONTROL)[keyof typeof CACHE_CONTROL],
    vary?: string
): void {
    headers.set('Cache-Control', cacheControl);
    if (vary) {
        headers.set('Vary', vary);
    }
}
