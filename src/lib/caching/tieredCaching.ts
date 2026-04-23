import { NextResponse } from 'next/server';

/**
 * Tiered caching strategy based on data volatility
 * mirroring the Performance Orchestrator approach
 */
export type CacheTier = 'static' | 'semi-static' | 'real-time';

export interface CacheConfig {
    tier: CacheTier;
    revalidateSeconds?: number;
    browserMaxAgeSeconds?: number;
    staleWhileRevalidateSeconds?: number;
}

const CACHE_CONFIGS: Record<CacheTier, CacheConfig> = {
    'static': {
        tier: 'static',
        revalidateSeconds: 86400, // 24 hours
        browserMaxAgeSeconds: 3600, // 1 hour
        staleWhileRevalidateSeconds: 86400, // 24 hours
    },
    'semi-static': {
        tier: 'semi-static',
        revalidateSeconds: 1800, // 30 minutes
        browserMaxAgeSeconds: 300, // 5 minutes
        staleWhileRevalidateSeconds: 600, // 10 minutes
    },
    'real-time': {
        tier: 'real-time',
        revalidateSeconds: 60, // 1 minute
        browserMaxAgeSeconds: 60, // 1 minute
        staleWhileRevalidateSeconds: 120, // 2 minutes
    },
};

/**
 * Apply tiered caching headers to a NextResponse
 * based on the Performance Orchestrator's caching strategy
 */
export function applyTieredCaching(
    response: NextResponse,
    config: CacheConfig
): NextResponse {
    const cacheConfig = CACHE_CONFIGS[config.tier];
    
    // Set Cache-Control header with CDN directives
    const cacheControl = [
        'public',
        `max-age=${config.browserMaxAgeSeconds || cacheConfig.browserMaxAgeSeconds}`,
        `stale-while-revalidate=${config.staleWhileRevalidateSeconds || cacheConfig.staleWhileRevalidateSeconds}`,
        'must-revalidate',
    ].join(', ');
    
    response.headers.set('Cache-Control', cacheControl);
    
    // Set CDN cache headers for Vercel Edge
    response.headers.set('CDN-Cache-Control', cacheControl);
    
    // Set Vercel-specific cache headers
    response.headers.set('Vercel-CDN-Cache-Control', cacheControl);
    
    return response;
}

/**
 * Apply semi-static content caching (TIER 2)
 * for gallery photos and team data
 */
export function applySemiStaticContentCaching(
    response: NextResponse,
    options?: {
        revalidateSeconds?: number;
        browserMaxAgeSeconds?: number;
        staleWhileRevalidateSeconds?: number;
    }
): NextResponse {
    return applyTieredCaching(response, {
        tier: 'semi-static',
        ...options,
    });
}

/**
 * Apply static content caching (TIER 1)
 * for rarely changing gallery sections
 */
export function applyStaticContentCaching(
    response: NextResponse,
    options?: {
        revalidateSeconds?: number;
        browserMaxAgeSeconds?: number;
        staleWhileRevalidateSeconds?: number;
    }
): NextResponse {
    return applyTieredCaching(response, {
        tier: 'static',
        ...options,
    });
}

/**
 * Apply real-time caching (TIER 3)
 * for dynamic content that needs frequent updates
 */
export function applyRealTimeCaching(
    response: NextResponse,
    options?: {
        revalidateSeconds?: number;
        browserMaxAgeSeconds?: number;
        staleWhileRevalidateSeconds?: number;
    }
): NextResponse {
    return applyTieredCaching(response, {
        tier: 'real-time',
        ...options,
    });
}

/**
 * Determine cache tier based on content type and section key
 */
export function determineGalleryCacheTier(sectionKey: string): CacheTier {
    // Team photos change occasionally (new hires, profile updates)
    if (sectionKey.includes('team') || sectionKey.includes('staff')) {
        return 'semi-static';
    }
    
    // Featured gallery content changes more frequently
    if (sectionKey.includes('featured') || sectionKey.includes('home')) {
        return 'semi-static';
    }
    
    // Clinic/center photos change rarely
    if (sectionKey.includes('center') || sectionKey.includes('clinic')) {
        return 'static';
    }
    
    // Default to semi-static for most gallery content
    return 'semi-static';
}
