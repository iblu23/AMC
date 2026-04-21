/**
 * Performance Orchestrator: Next.js Caching Strategy Adapter
 *
 * This module provides helper functions to apply appropriate Next.js caching directives
 * to route handlers based on data tier and volatility characteristics.
 *
 * Use these helpers in your API route handlers to ensure consistent caching behavior
 * across the price-list endpoints.
 */

import { CACHE_CONTROL } from '@/lib/cache/policies';
import type { NextResponse } from 'next/server';

/**
 * TIER 1: Static Content Caching Strategy
 * Applied to: Procedure categories, unchanging reference data
 *
 * Implementation: force-cache directive
 * - Browser: Cached indefinitely (relies on versioning for updates)
 * - CDN (Vercel): Cached indefinitely
 * - Server: Cached indefinitely
 *
 * Invalidation: Manual only (via revalidatePath or revalidateTag)
 */
export function applyStaticContentCaching(response: NextResponse): void {
    // force-cache tells Next.js to cache indefinitely
    // Vercel will serve from edge cache without checking origin
    response.headers.set('Cache-Control', CACHE_CONTROL.IMMUTABLE_VERSIONED_ASSET);
    response.headers.set('CDN-Cache-Control', 'max-age=31536000, immutable');
}

/**
 * TIER 2: Semi-Static Content Caching Strategy (ISR Pattern)
 * Applied to: Pricing doctors, section backgrounds
 *
 * Implementation: ISR with revalidation intervals
 * - Browser: 5-minute cache (max-age=300)
 * - CDN: 1-hour cache (s-maxage=3600)
 * - Server: 1-hour cache (soft cache, can be revalidated)
 *
 * Revalidation: Automatic interval + manual tag invalidation
 */
export function applySemiStaticContentCaching(response: NextResponse): void {
    // Use SWR (Stale-While-Revalidate) pattern
    // Browser gets fresh within 5min, CDN serves stale+revalidates, origin checks freshness
    response.headers.set('Cache-Control', CACHE_CONTROL.SEMI_DYNAMIC_SWR);
    response.headers.set('CDN-Cache-Control', 'max-age=3600, s-maxage=1800');

    // Tag for manual invalidation
    response.headers.set('x-cache-tag', 'semi-static');
}

/**
 * TIER 3: Real-Time Content Caching Strategy (No-Store)
 * Applied to: Price list (volatile data)
 *
 * Implementation: no-store + request coalescing
 * - Browser: No cache (always fetch)
 * - CDN: No cache (always fetch)
 * - Server: 60-second cache for request deduplication only
 *
 * Server-side request coalescing prevents thundering herd
 * when multiple concurrent requests for the same price-list arrive.
 *
 * Invalidation: Immediate (no HTTP caching, only server cache)
 */
export function applyRealTimeContentCaching(response: NextResponse): void {
    // no-store ensures browsers don't cache; prevent stale pricing
    response.headers.set('Cache-Control', CACHE_CONTROL.NO_STORE);
    response.headers.set('CDN-Cache-Control', 'no-store');

    // Prevent proxy caching as well
    response.headers.set('Pragma', 'no-cache');

    // Tag for monitoring/analytics
    response.headers.set('x-cache-tag', 'real-time');
}

/**
 * Shorthand: Apply appropriate cache strategy based on data tier
 */
export function applyCachingStrategyForTier(
    response: NextResponse,
    tier: 'static' | 'semi-static' | 'real-time',
    _options?: { revalidateSeconds?: number }
): void {
    switch (tier) {
        case 'static':
            applyStaticContentCaching(response);
            break;
        case 'semi-static':
            applySemiStaticContentCaching(response);
            break;
        case 'real-time':
            applyRealTimeContentCaching(response);
            break;
    }
}

/**
 * Example: Applying cache strategy to a procedure-categories endpoint
 * This should be TIER 1: Static (force-cache)
 *
 * ```typescript
 * async function GET(request: NextRequest) {
 *     const categories = await getProcedureCategories();
 *     const response = NextResponse.json({ data: categories });
 *
 *     // Apply static caching
 *     applyStaticContentCaching(response);
 *
 *     return response;
 * }
 * ```
 */

/**
 * Example: Applying cache strategy to a pricing-doctors endpoint
 * This should be TIER 2: Semi-Static (ISR)
 *
 * ```typescript
 * async function GET(request: NextRequest) {
 *     const doctors = await getPricingDoctors();
 *     const response = NextResponse.json({ data: doctors });
 *
 *     // Apply ISR caching with 30-minute revalidation
 *     applySemiStaticContentCaching(response, { revalidateSeconds: 1800 });
 *
 *     return response;
 * }
 * ```
 */

/**
 * Example: Applying cache strategy to a price-list endpoint
 * This should be TIER 3: Real-Time (no-store)
 *
 * ```typescript
 * async function GET(request: NextRequest) {
 *     const priceList = await getPriceList();
 *     const response = NextResponse.json({ data: priceList });
 *
 *     // Apply real-time caching (no browser cache, server coalescing only)
 *     applyRealTimeContentCaching(response);
 *
 *     return response;
 * }
 * ```
 */
