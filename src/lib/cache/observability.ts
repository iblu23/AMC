/**
 * Cache Observability Utilities — Phase 6
 *
 * Enhanced ETag handling, cache hit tracking, and CDN-friendly headers.
 * Designed for global low latency and high cache hit ratios.
 *
 * Features:
 * • Strong ETag generation with SHA-256
 * • Conditional GET (304 Not Modified) support
 * • Cache hit/miss tracking with request correlation
 * • CDN-optimized headers (Cache-Control, CDN-Cache-Control, Vary)
 * • Stale-while-revalidate strategy for graceful degradation
 */

import { createHash } from 'node:crypto';
import { NextResponse, type NextRequest } from 'next/server';
import { log } from '@/lib/logger';
import {
    recordCacheHit,
    recordCacheMiss,
    recordStaleServed,
    recordRequestStart,
} from '@/server/services/fxMetricsService';

// ----------------------------------------------------------------------------
// Types
// ----------------------------------------------------------------------------

export interface CacheObservabilityConfig {
    /** Browser cache duration in seconds */
    browserMaxAgeSeconds: number;
    /** CDN/edge cache duration in seconds */
    cdnMaxAgeSeconds: number;
    /** Stale-while-revalidate duration in seconds */
    staleWhileRevalidateSeconds: number;
    /** Stale-if-error duration in seconds (serve stale on origin error) */
    staleIfErrorSeconds: number;
    /** Cache tag for targeted invalidation */
    cacheTag?: string;
    /** Vary header values */
    vary?: string[];
}

export interface ETagResult {
    etag: string;
    isMatching: boolean;
}

export interface CacheDecision {
    shouldServeCache: boolean;
    isConditionalGet: boolean;
    isStale: boolean;
    etag: string;
}

// ----------------------------------------------------------------------------
// ETag Generation
// ----------------------------------------------------------------------------

/**
 * Generate a strong ETag from content using SHA-256.
 * Returns first 16 hex chars for reasonable collision resistance
 * while keeping header size minimal.
 */
export function generateETag(content: string | Buffer | object): string {
    const str = typeof content === 'string'
        ? content
        : Buffer.isBuffer(content)
            ? content.toString('utf-8')
            : JSON.stringify(content);

    const hash = createHash('sha256').update(str).digest('hex');
    return `"${hash.substring(0, 16)}"`;
}

/**
 * Generate a weak ETag (indicates semantically equivalent content).
 * Used when content may vary slightly but is functionally equivalent.
 */
export function generateWeakETag(content: string | Buffer | object): string {
    return `W/${generateETag(content)}`;
}

/**
 * Check if client If-None-Match header matches our ETag.
 * Supports weak comparison (W/ prefix ignored).
 */
export function isMatchingETag(ifNoneMatch: string | null, etag: string): boolean {
    if (!ifNoneMatch) return false;

    // Handle wildcard
    if (ifNoneMatch === '*') return true;

    // Normalize both for comparison (remove W/ prefix and quotes)
    const normalize = (e: string): string =>
        e.replace(/^W\//, '').replace(/^"(.+)"$/, '$1');

    const clientETags = ifNoneMatch.split(',').map(e => normalize(e.trim()));
    const ourETag = normalize(etag);

    return clientETags.includes(ourETag);
}

// ----------------------------------------------------------------------------
// Cache Header Construction
// ----------------------------------------------------------------------------

/**
 * Build Cache-Control header with CDN-friendly directives.
 */
export function buildCacheControl(config: CacheObservabilityConfig): string {
    const directives: string[] = ['public'];

    // Browser cache
    if (config.browserMaxAgeSeconds > 0) {
        directives.push(`max-age=${config.browserMaxAgeSeconds}`);
    }

    // CDN cache (s-maxage)
    if (config.cdnMaxAgeSeconds > 0) {
        directives.push(`s-maxage=${config.cdnMaxAgeSeconds}`);
    }

    // Stale-while-revalidate
    if (config.staleWhileRevalidateSeconds > 0) {
        directives.push(`stale-while-revalidate=${config.staleWhileRevalidateSeconds}`);
    }

    // Stale-if-error (graceful degradation on origin failure)
    if (config.staleIfErrorSeconds > 0) {
        directives.push(`stale-if-error=${config.staleIfErrorSeconds}`);
    }

    return directives.join(', ');
}

/**
 * Build CDN-specific Cache-Control header.
 * Vercel Edge and other CDNs use this for their caching layer.
 */
export function buildCdnCacheControl(config: CacheObservabilityConfig): string {
    const directives: string[] = [];

    if (config.cdnMaxAgeSeconds > 0) {
        directives.push(`max-age=${config.cdnMaxAgeSeconds}`);
    }

    if (config.staleWhileRevalidateSeconds > 0) {
        directives.push(`stale-while-revalidate=${config.staleWhileRevalidateSeconds}`);
    }

    if (config.staleIfErrorSeconds > 0) {
        directives.push(`stale-if-error=${config.staleIfErrorSeconds}`);
    }

    return directives.join(', ');
}

// ----------------------------------------------------------------------------
// Response Enhancement
// ----------------------------------------------------------------------------

export interface EnhancedResponseOptions {
    etag: string;
    config: CacheObservabilityConfig;
    requestId: string;
    /** Whether content was served from cache (for metrics) */
    servedFromCache: boolean;
    /** Whether content is stale but served anyway (SWR) */
    isStale?: boolean;
}

/**
 * Apply Phase 6 cache headers and observability to a response.
 */
export function applyCacheObservability(
    response: NextResponse,
    options: EnhancedResponseOptions
): NextResponse {
    const { etag, config, requestId, servedFromCache, isStale = false } = options;

    // Set ETag
    response.headers.set('ETag', etag);

    // Set cache headers
    response.headers.set('Cache-Control', buildCacheControl(config));
    response.headers.set('CDN-Cache-Control', buildCdnCacheControl(config));
    response.headers.set('Vercel-CDN-Cache-Control', buildCdnCacheControl(config));

    // Set Vary header
    const varyValues = config.vary ?? ['Accept-Encoding'];
    response.headers.set('Vary', varyValues.join(', '));

    // Set cache tag for targeted invalidation
    if (config.cacheTag) {
        response.headers.set('Cache-Tag', config.cacheTag);
    }

    // Record metrics
    if (servedFromCache) {
        if (isStale) {
            recordStaleServed(requestId);
            response.headers.set('X-Cache-Status', 'stale');
        } else {
            recordCacheHit(requestId);
            response.headers.set('X-Cache-Status', 'hit');
        }
    } else {
        recordCacheMiss(requestId);
        response.headers.set('X-Cache-Status', 'miss');
    }

    // Add observability headers (non-identifying)
    response.headers.set('X-Cache-Config', `${config.browserMaxAgeSeconds}/${config.cdnMaxAgeSeconds}/${config.staleWhileRevalidateSeconds}`);

    return response;
}

// ----------------------------------------------------------------------------
// Conditional GET Handling
// ----------------------------------------------------------------------------

export interface ConditionalGetResult {
    /** 304 Not Modified response if matched, null if should serve full content */
    notModifiedResponse: NextResponse | null;
    /** The ETag that was computed/used */
    etag: string;
}

/**
 * Handle conditional GET (If-None-Match) with proper 304 response.
 */
export function handleConditionalGet(
    request: NextRequest,
    contentETag: string
): ConditionalGetResult {
    const ifNoneMatch = request.headers.get('if-none-match');

    if (isMatchingETag(ifNoneMatch, contentETag)) {
        // Return 304 Not Modified
        const response = new NextResponse(null, {
            status: 304,
            headers: {
                'ETag': contentETag,
                'Cache-Control': 'public, max-age=0, must-revalidate',
            },
        });

        return { notModifiedResponse: response, etag: contentETag };
    }

    return { notModifiedResponse: null, etag: contentETag };
}

// ----------------------------------------------------------------------------
// Request Tracking
// ----------------------------------------------------------------------------

const requestMetadata = new Map<string, {
    startTime: number;
    etag?: string;
    cacheDecision?: string;
}>();

export function startTrackedRequest(requestId: string, request: NextRequest): void {
    requestMetadata.set(requestId, {
        startTime: Date.now(),
    });
    recordRequestStart(requestId);

    // Log request start with relevant headers
    const ifNoneMatch = request.headers.get('if-none-match');
    const cacheControl = request.headers.get('cache-control');

    if (ifNoneMatch || cacheControl) {
        log.debug('cache_observability:conditional_request', {
            requestId,
            ifNoneMatch: ifNoneMatch ?? undefined,
            cacheControl: cacheControl ?? undefined,
        });
    }
}

export function finalizeTrackedRequest(
    requestId: string,
    response: NextResponse
): NextResponse {
    const metadata = requestMetadata.get(requestId);
    if (!metadata) return response;

    const duration = Date.now() - metadata.startTime;
    requestMetadata.delete(requestId);

    // Add timing header
    response.headers.set('X-Response-Time-Ms', String(duration));

    return response;
}

// ----------------------------------------------------------------------------
// Preset Cache Configurations
// ----------------------------------------------------------------------------

export const FX_CACHE_CONFIG: CacheObservabilityConfig = {
    // Browser: Don't cache (always get fresh from CDN/edge)
    browserMaxAgeSeconds: 0,
    // CDN: Cache for 15 minutes, serve stale while revalidating for 1 hour
    cdnMaxAgeSeconds: 900,
    staleWhileRevalidateSeconds: 3600,
    // Serve stale for 24 hours if NBP is down
    staleIfErrorSeconds: 86400,
    cacheTag: 'fx-rates',
    vary: ['Accept-Encoding'],
};

export const PRICE_LIST_CACHE_CONFIG: CacheObservabilityConfig = {
    // Browser: 5 minute cache
    browserMaxAgeSeconds: 300,
    // CDN: 30 minutes with SWR
    cdnMaxAgeSeconds: 1800,
    staleWhileRevalidateSeconds: 3600,
    // Serve stale for 24 hours if origin is down
    staleIfErrorSeconds: 86400,
    cacheTag: 'price-list',
    vary: ['Accept-Encoding', 'Accept-Language'],
};

export const STATIC_FX_CACHE_CONFIG: CacheObservabilityConfig = {
    // Long-lived static content (procedure categories, etc.)
    browserMaxAgeSeconds: 3600,
    cdnMaxAgeSeconds: 86400,
    staleWhileRevalidateSeconds: 86400,
    staleIfErrorSeconds: 604800, // 7 days
    cacheTag: 'fx-static',
    vary: ['Accept-Encoding'],
};

// ----------------------------------------------------------------------------
// Cache Hit Ratio Reporting
// ----------------------------------------------------------------------------

interface CacheRatioSnapshot {
    timestamp: string;
    hitRatio: number;
    hits: number;
    misses: number;
    windowSize: number;
}

const hitRatioWindow: { hits: number; misses: number; timestamp: number }[] = [];
const HIT_RATIO_WINDOW_MS = 5 * 60 * 1000; // 5 minutes

export function recordHitRatioSample(hits: number, misses: number): void {
    hitRatioWindow.push({
        hits,
        misses,
        timestamp: Date.now(),
    });

    // Prune old entries
    const cutoff = Date.now() - HIT_RATIO_WINDOW_MS;
    while (hitRatioWindow.length > 0 && hitRatioWindow[0].timestamp < cutoff) {
        hitRatioWindow.shift();
    }
}

export function getCacheRatioSnapshot(): CacheRatioSnapshot {
    const totalHits = hitRatioWindow.reduce((sum, e) => sum + e.hits, 0);
    const totalMisses = hitRatioWindow.reduce((sum, e) => sum + e.misses, 0);
    const total = totalHits + totalMisses;

    return {
        timestamp: new Date().toISOString(),
        hitRatio: total > 0 ? totalHits / total : 0,
        hits: totalHits,
        misses: totalMisses,
        windowSize: hitRatioWindow.length,
    };
}

// ----------------------------------------------------------------------------
// Structured Cache Logging
// ----------------------------------------------------------------------------

export interface CacheLogEntry {
    eventType: 'hit' | 'miss' | 'stale' | 'revalidate' | 'error';
    requestId: string;
    etag?: string;
    durationMs?: number;
    cacheTag?: string;
    metadata?: Record<string, unknown>;
}

export function logCacheEvent(entry: CacheLogEntry): void {
    const logData: Record<string, unknown> = {
        event: 'cache_observability',
        eventType: entry.eventType,
        requestId: entry.requestId,
    };

    if (entry.etag) logData.etag = entry.etag;
    if (entry.durationMs !== undefined) logData.durationMs = entry.durationMs;
    if (entry.cacheTag) logData.cacheTag = entry.cacheTag;
    if (entry.metadata) logData.metadata = entry.metadata;

    switch (entry.eventType) {
        case 'hit':
            log.debug('cache:hit', logData);
            break;
        case 'miss':
            log.info('cache:miss', logData);
            break;
        case 'stale':
            log.warn('cache:stale_served', logData);
            break;
        case 'revalidate':
            log.info('cache:revalidate', logData);
            break;
        case 'error':
            log.error('cache:error', logData);
            break;
    }
}
