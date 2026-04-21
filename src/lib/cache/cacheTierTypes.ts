/**
 * Cache Tier Type Definitions
 *
 * Provides strict type safety for categorizing data by volatility tier
 * and ensures consistent caching application across endpoints.
 */

/**
 * Cache tier enumeration
 * Defines the three tiers of data volatility
 */
export enum CacheTier {
    /**
     * STATIC: Immutable or rarely changing data
     * Examples: procedure categories, taxonomy
     *
     * Caching: force-cache (24+ hours)
     * Invalidation: Manual only
     * TTL: 86400 seconds (24 hours)
     * ISR: 3600 seconds (1 hour)
     */
    STATIC = 'static',

    /**
     * SEMI_STATIC: Periodic updates, soft real-time
     * Examples: doctor profiles, section backgrounds
     *
     * Caching: ISR with SWR (1 hour server, 30 min CDN)
     * Invalidation: Automatic + manual
     * TTL: 3600 seconds (1 hour)
     * ISR: 1800 seconds (30 minutes)
     */
    SEMI_STATIC = 'semi-static',

    /**
     * REAL_TIME: Highly volatile, user-specific
     * Examples: price list with currency conversion
     *
     * Caching: no-store (60s server cache for deduplication only)
     * Invalidation: Immediate + time-based expiry
     * TTL: 60 seconds
     * ISR: None (always fresh)
     */
    REAL_TIME = 'real-time',
}

/**
 * Cache configuration for each tier
 */
export interface CacheTierConfig {
    tier: CacheTier;
    ttlSeconds: number;
    revalidateSeconds?: number;
    cacheControl: string;
    cdnCacheControl?: string;
    description: string;
    examples: string[];
}

/**
 * Predefined cache configurations for each tier
 */
export const CACHE_TIER_CONFIGS: Record<CacheTier, CacheTierConfig> = {
    [CacheTier.STATIC]: {
        tier: CacheTier.STATIC,
        ttlSeconds: 86400, // 24 hours
        revalidateSeconds: 3600, // 1 hour
        cacheControl: 'public, max-age=31536000, immutable',
        cdnCacheControl: 'max-age=31536000, immutable',
        description: 'Immutable or rarely changing data',
        examples: [
            'Procedure categories',
            'Service taxonomy',
            'Staff credentials',
            'Location reference data',
        ],
    },

    [CacheTier.SEMI_STATIC]: {
        tier: CacheTier.SEMI_STATIC,
        ttlSeconds: 3600, // 1 hour
        revalidateSeconds: 1800, // 30 minutes
        cacheControl: 'public, max-age=300, s-maxage=3600, stale-while-revalidate=600',
        cdnCacheControl: 'max-age=3600, s-maxage=1800',
        description: 'Periodic updates, soft real-time',
        examples: ['Doctor profiles', 'Section backgrounds', 'Feature flags', 'Marketing copy'],
    },

    [CacheTier.REAL_TIME]: {
        tier: CacheTier.REAL_TIME,
        ttlSeconds: 60, // 60 seconds for coalescing
        // No revalidate for real-time data
        cacheControl: 'no-store, no-cache, must-revalidate',
        cdnCacheControl: 'no-store',
        description: 'Highly volatile, user-specific data',
        examples: ['Price list', 'Currency conversion', 'User-specific personalization'],
    },
};

/**
 * Type-safe data models for each tier
 */

/**
 * TIER 1: Static data models
 */
export interface StaticData {
    categories: 'procedure-categories' | 'service-taxonomy';
    credentials: 'staff-credentials' | 'certifications';
    reference: 'location-data' | 'clinic-hours';
}

/**
 * TIER 2: Semi-static data models
 */
export interface SemiStaticData {
    profiles: 'doctor-profiles' | 'staff-profiles';
    marketing: 'section-backgrounds' | 'feature-flags' | 'marketing-copy';
    computed: 'popular-procedures' | 'trending-locations';
}

/**
 * TIER 3: Real-time data models
 */
export interface RealTimeData {
    pricing: 'price-list' | 'currency-rates' | 'doctor-overrides';
    userSpecific: 'consultation-preference' | 'bookmarks' | 'saved-searches';
    volatile: 'realtime-availability' | 'live-inventory';
}

/**
 * Helper to validate cache tier for data type
 */
export function validateCacheTierForDataType(
    dataType: string,
    tier: CacheTier
): { isValid: boolean; message: string } {
    // Define valid tiers for common data types
    const tierMap: Record<string, CacheTier[]> = {
        'procedure-categories': [CacheTier.STATIC],
        'doctor-profiles': [CacheTier.SEMI_STATIC],
        'section-backgrounds': [CacheTier.SEMI_STATIC],
        'price-list': [CacheTier.REAL_TIME],
        'currency-rates': [CacheTier.REAL_TIME],
        'staff-credentials': [CacheTier.STATIC],
        'feature-flags': [CacheTier.SEMI_STATIC],
    };

    const validTiers = tierMap[dataType] ?? [];

    if (!validTiers.includes(tier)) {
        return {
            isValid: false,
            message: `"${dataType}" should use tier: ${validTiers.join(', ')}, got: ${tier}`,
        };
    }

    return { isValid: true, message: 'OK' };
}

/**
 * Helper to get cache configuration
 */
export function getCacheTierConfig(tier: CacheTier): CacheTierConfig {
    return CACHE_TIER_CONFIGS[tier];
}

/**
 * Helper to format cache control headers for tier
 */
export function formatCacheControlHeader(tier: CacheTier): string {
    return CACHE_TIER_CONFIGS[tier].cacheControl;
}

/**
 * Helper to determine appropriate tier for refresh frequency
 */
export function determineAppropriateTier(refreshFrequencySeconds: number): CacheTier | null {
    if (refreshFrequencySeconds > 3600) {
        // Changes infrequently (> 1 hour)
        return CacheTier.STATIC;
    }

    if (refreshFrequencySeconds > 60) {
        // Changes periodically (1 min - 1 hour)
        return CacheTier.SEMI_STATIC;
    }

    if (refreshFrequencySeconds <= 60) {
        // Changes frequently (< 1 min)
        return CacheTier.REAL_TIME;
    }

    return null;
}
