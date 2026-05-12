export const CACHE_CONTROL = {
    IMMUTABLE_VERSIONED_ASSET: 'public, max-age=31536000, immutable',
    PUBLIC_ASSET_SWR_LONG: 'public, max-age=86400, s-maxage=604800, stale-while-revalidate=2592000',
    SEMI_DYNAMIC_SWR: 'public, max-age=60, s-maxage=300, stale-while-revalidate=600',
    PRIVATE_SHORT_LIVED: 'private, max-age=30, stale-while-revalidate=120',
    NO_STORE: 'no-store, no-cache, must-revalidate',
    /**
     * FX exchange-rate endpoint: CDN may cache for 15 min; clients get ETag-based
     * conditional requests so 304 Not Modified is served without re-transferring the body.
     * stale-if-error keeps serving stale rates for 24 h if the origin is unreachable.
     */
    PUBLIC_SWR_FX:
        'public, max-age=0, s-maxage=900, stale-while-revalidate=3600, stale-if-error=86400',
    /**
     * Precomputed price-list snapshots: stable until next FX refresh (cron invalidates via
     * revalidatePath). CDN may cache for 5 min; swr window covers the rebuild latency.
     * stale-if-error keeps serving the last good payload for 24 h on origin failure.
     */
    PRECOMPUTED_PRICE_LIST:
        'public, max-age=0, s-maxage=300, stale-while-revalidate=3600, stale-if-error=86400',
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
