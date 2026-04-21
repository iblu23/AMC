/**
 * Performance Orchestrator: Next.js Caching Strategy Adapter
 *
 * Helpers that apply the correct Cache-Control / CDN-Cache-Control / Vary
 * directives on an outgoing response based on its data tier.
 *
 * Supported response shapes:
 *   - `NextResponse` (framework response wrapper)
 *   - `Response` (spec response, e.g. `Response.json(...)`)
 *
 * Both expose a mutable `Headers` via `.headers.set(...)`, so the helpers are
 * type-safe for either.
 */

import { CACHE_CONTROL } from '@/lib/cache/policies';
import type { NextResponse } from 'next/server';

/**
 * Minimal structural type so route handlers can pass either a `NextResponse`
 * or a plain `Response` (e.g. one produced by the `success()` / `error()`
 * helpers in `@/db/drizzle`).
 */
export type CacheableResponse = Pick<NextResponse, 'headers'> | Response;

/**
 * TIER 1 options
 */
export interface StaticCacheOptions {
    /**
     * Vary header to attach. Defaults to `Accept-Encoding` to keep gzip/br
     * responses separated at the CDN without creating per-user fragments.
     */
    vary?: string;
    /**
     * Optional single invalidation tag (e.g. `price-list:procedure-categories`).
     * Attached as `x-cache-tag` for downstream observability.
     */
    tag?: string;
}

/**
 * TIER 2 options
 */
export interface SemiStaticCacheOptions {
    /**
     * ISR revalidate window at the CDN layer (s-maxage). Defaults to 1800s
     * (30 min) per the Performance Orchestrator contract for `/cennik`.
     */
    revalidateSeconds?: number;
    /**
     * Browser max-age (short, so admin edits surface within minutes).
     * Defaults to 300s (5 min).
     */
    browserMaxAgeSeconds?: number;
    /**
     * SWR window (stale-while-revalidate) in seconds. Defaults to 600s.
     */
    staleWhileRevalidateSeconds?: number;
    /**
     * Vary header. Defaults to `Accept-Language, Accept-Encoding` because
     * semi-static data (doctors, backgrounds) is often locale-aware.
     */
    vary?: string;
    /**
     * Optional single invalidation tag for observability.
     */
    tag?: string;
}

/**
 * TIER 3 options
 */
export interface RealTimeCacheOptions {
    /**
     * Vary header. Defaults to `Accept-Language, Accept-Encoding`.
     */
    vary?: string;
    /**
     * Optional invalidation tag for observability.
     */
    tag?: string;
}

function setHeader(response: CacheableResponse, name: string, value: string): void {
    // Both Response and NextResponse expose mutable headers; NextResponse just
    // forwards to the underlying Headers.
    (response as { headers: Headers }).headers.set(name, value);
}

/**
 * TIER 1: Static Content — force-cache / immutable.
 *
 * Applied to endpoints whose payloads change rarely (procedure categories,
 * taxonomy, reference data). The orchestrator-level `invalidateTag` /
 * `invalidateProceduresContent` pipeline handles cross-tier busting.
 *
 * Headers:
 *   Cache-Control:      public, max-age=31536000, immutable
 *   CDN-Cache-Control:  max-age=31536000, immutable
 *   Vary:               Accept-Encoding (or caller-supplied)
 */
export function applyStaticContentCaching(
    response: CacheableResponse,
    options: StaticCacheOptions = {}
): void {
    setHeader(response, 'Cache-Control', CACHE_CONTROL.IMMUTABLE_VERSIONED_ASSET);
    setHeader(response, 'CDN-Cache-Control', 'max-age=31536000, immutable');
    setHeader(response, 'Vary', options.vary ?? 'Accept-Encoding');

    if (options.tag) {
        setHeader(response, 'x-cache-tag', options.tag);
    }
}

/**
 * TIER 2: Semi-Static Content — ISR with stale-while-revalidate.
 *
 * Applied to doctors, section backgrounds, and other data that updates
 * periodically but not per-request. Browsers get a short cache; the CDN
 * holds the canonical cached copy with SWR revalidation.
 *
 * Headers (defaults):
 *   Cache-Control:      public, max-age=300, s-maxage=1800, stale-while-revalidate=600
 *   CDN-Cache-Control:  max-age=1800, stale-while-revalidate=600
 *   Vary:               Accept-Language, Accept-Encoding
 */
export function applySemiStaticContentCaching(
    response: CacheableResponse,
    options: SemiStaticCacheOptions = {}
): void {
    const revalidateSeconds = Math.max(1, Math.floor(options.revalidateSeconds ?? 1800));
    const browserMaxAgeSeconds = Math.max(0, Math.floor(options.browserMaxAgeSeconds ?? 300));
    const swrSeconds = Math.max(0, Math.floor(options.staleWhileRevalidateSeconds ?? 600));

    const cacheControl = `public, max-age=${browserMaxAgeSeconds}, s-maxage=${revalidateSeconds}, stale-while-revalidate=${swrSeconds}`;
    const cdnCacheControl = `max-age=${revalidateSeconds}, stale-while-revalidate=${swrSeconds}`;

    setHeader(response, 'Cache-Control', cacheControl);
    setHeader(response, 'CDN-Cache-Control', cdnCacheControl);
    setHeader(response, 'Vary', options.vary ?? 'Accept-Language, Accept-Encoding');
    setHeader(response, 'x-cache-tag', options.tag ?? 'semi-static');
}

/**
 * TIER 3: Real-Time Content — no-store.
 *
 * Applied to volatile data (price list). Server-side request coalescing at
 * the route handler still reduces load; the HTTP layer simply refuses to
 * cache so admin mutations are visible immediately.
 *
 * Headers:
 *   Cache-Control:      no-store, no-cache, must-revalidate
 *   CDN-Cache-Control:  no-store
 *   Pragma:             no-cache
 *   Vary:               Accept-Language, Accept-Encoding
 */
export function applyRealTimeContentCaching(
    response: CacheableResponse,
    options: RealTimeCacheOptions = {}
): void {
    setHeader(response, 'Cache-Control', CACHE_CONTROL.NO_STORE);
    setHeader(response, 'CDN-Cache-Control', 'no-store');
    setHeader(response, 'Pragma', 'no-cache');
    setHeader(response, 'Vary', options.vary ?? 'Accept-Language, Accept-Encoding');
    setHeader(response, 'x-cache-tag', options.tag ?? 'real-time');
}

/**
 * Shorthand: apply the correct strategy for a tier label.
 *
 * Useful for routes that decide the tier dynamically (e.g. based on a
 * query parameter) instead of at module load time.
 */
export function applyCachingStrategyForTier(
    response: CacheableResponse,
    tier: 'static' | 'semi-static' | 'real-time',
    options?: StaticCacheOptions & SemiStaticCacheOptions & RealTimeCacheOptions
): void {
    switch (tier) {
        case 'static':
            applyStaticContentCaching(response, options);
            break;
        case 'semi-static':
            applySemiStaticContentCaching(response, options);
            break;
        case 'real-time':
            applyRealTimeContentCaching(response, options);
            break;
    }
}
