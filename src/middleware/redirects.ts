/**
 * Redirect Middleware Handler
 *
 * Checks incoming requests against the redirects table and returns
 * appropriate redirect responses. Uses an in-memory cache to avoid
 * database queries on every request.
 *
 * Cache strategy: Refreshes every 60 seconds or on manual invalidation.
 * This balances performance (edge caching) with flexibility (changes
 * reflected within a minute).
 */

import { NextRequest, NextResponse } from 'next/server';
import { getAllActiveRedirects, getRedirectStatusCode, type Redirect } from '@/server/repositories/redirects.repository';
import { log } from '@/lib/logger';

// In-memory cache for redirects
interface RedirectCache {
    redirects: Map<string, Redirect>;
    loadedAt: number;
    lastLoadErrorAt: number;
    refreshPromise: Promise<void> | null;
}

const CACHE_TTL_MS = 60_000; // 60 seconds
const ERROR_RETRY_COOLDOWN_MS = 30_000; // avoid retry storm on DB failures
const globalForCache = globalThis as unknown as { _redirectCache?: RedirectCache };

function getCache(): RedirectCache {
    if (!globalForCache._redirectCache) {
        globalForCache._redirectCache = {
            redirects: new Map(),
            loadedAt: 0,
            lastLoadErrorAt: 0,
            refreshPromise: null,
        };
    }
    return globalForCache._redirectCache;
}

function isCacheValid(): boolean {
    const cache = getCache();
    return Date.now() - cache.loadedAt < CACHE_TTL_MS && cache.redirects.size > 0;
}

function canRetryAfterFailure(cache: RedirectCache): boolean {
    if (cache.lastLoadErrorAt === 0) return true;
    return Date.now() - cache.lastLoadErrorAt >= ERROR_RETRY_COOLDOWN_MS;
}

function shouldRefreshCache(cache: RedirectCache): boolean {
    if (cache.refreshPromise) return false;
    if (isCacheValid()) return false;
    return canRetryAfterFailure(cache);
}

async function loadRedirectsIntoCache(): Promise<void> {
    const cache = getCache();
    if (cache.refreshPromise) {
        await cache.refreshPromise;
        return;
    }

    cache.refreshPromise = (async () => {
    try {
        const redirects = await getAllActiveRedirects();
        cache.redirects.clear();

        for (const redirect of redirects) {
            // Store normalized source path as key
            const normalizedSource = normalizePath(redirect.sourcePath);
            cache.redirects.set(normalizedSource, redirect);
        }

        cache.loadedAt = Date.now();
        cache.lastLoadErrorAt = 0;

        log.info('Redirect cache refreshed', {
            route: 'middleware/redirects',
            count: redirects.length,
        });
    } catch (error) {
        cache.lastLoadErrorAt = Date.now();
        log.error('Failed to load redirects into cache', {
            route: 'middleware/redirects',
            error: (error as Error).message,
        });
    } finally {
        cache.refreshPromise = null;
    }
    })();

    await cache.refreshPromise;
}

function normalizePath(path: string): string {
    // Remove query strings and hashes
    return path.split('?')[0].split('#')[0].toLowerCase();
}

/**
 * Check if a request should be redirected.
 * Returns null if no redirect matches, or a NextResponse with appropriate redirect.
 */
export async function checkRedirect(request: NextRequest): Promise<NextResponse | null> {
    const pathname = request.nextUrl.pathname;

    // Skip API routes, static files, and special paths
    if (
        pathname.startsWith('/api') ||
        pathname.startsWith('/_next') ||
        pathname.startsWith('/_vercel') ||
        pathname === '/favicon.ico' ||
        pathname === '/favicon.png' ||
        pathname === '/robots.txt' ||
        pathname.startsWith('/sitemap') ||
        pathname === '/manifest.json' ||
        pathname === '/sw.js'
    ) {
        return null;
    }

    // Refresh cache only when needed, with failure cooldown and single-flight.
    // If we already have stale entries, refresh in background to keep navigation fast.
    const cache = getCache();
    if (!isCacheValid() && shouldRefreshCache(cache)) {
        if (cache.redirects.size === 0) {
            await loadRedirectsIntoCache();
        } else {
            void loadRedirectsIntoCache();
        }
    }

    const normalizedPath = normalizePath(pathname);

    // Check for exact match
    let redirect = cache.redirects.get(normalizedPath);

    // If no exact match, try without locale prefix for i18n paths
    if (!redirect) {
        const localePrefixes = ['/pl', '/en', '/de'];
        for (const prefix of localePrefixes) {
            if (normalizedPath.startsWith(prefix + '/')) {
                const withoutLocale = normalizedPath.slice(prefix.length);
                redirect = cache.redirects.get(withoutLocale);
                if (redirect) {
                    // Found a match without locale - add current locale to destination
                    const redirectUrl = request.nextUrl.clone();
                    const destinationWithLocale = prefix + redirect.destinationPath;
                    redirectUrl.pathname = destinationWithLocale;

                    const statusCode = getRedirectStatusCode(redirect.type);
                    return NextResponse.redirect(redirectUrl, statusCode);
                }
                break;
            }
        }
    }

    if (!redirect) {
        return null;
    }

    // Build redirect URL - preserve locale if present
    const redirectUrl = request.nextUrl.clone();

    // Check if original path had a locale prefix
    const localePrefixes = ['/pl', '/en', '/de'];
    let hasLocalePrefix = false;
    for (const prefix of localePrefixes) {
        if (pathname.startsWith(prefix + '/') || pathname === prefix) {
            hasLocalePrefix = true;
            // Prepend locale to destination
            redirectUrl.pathname = prefix + redirect.destinationPath;
            break;
        }
    }

    if (!hasLocalePrefix) {
        redirectUrl.pathname = redirect.destinationPath;
    }

    // Preserve query string
    const statusCode = getRedirectStatusCode(redirect.type);

    log.info('Redirect executed', {
        route: 'middleware/redirects',
        source: pathname,
        destination: redirectUrl.pathname,
        type: redirect.type,
        statusCode,
    });

    return NextResponse.redirect(redirectUrl, statusCode);
}

/**
 * Manually invalidate the redirect cache.
 * Call this after creating/updating/deleting redirects via admin API.
 */
export async function invalidateRedirectCache(): Promise<void> {
    const cache = getCache();
    cache.loadedAt = 0;
    await loadRedirectsIntoCache();

    log.info('Redirect cache manually invalidated', {
        route: 'middleware/redirects',
    });
}

/**
 * Get cache statistics for monitoring.
 */
export function getRedirectCacheStats(): {
    size: number;
    loadedAt: number | null;
    isValid: boolean;
    ageMs: number;
} {
    const cache = getCache();
    return {
        size: cache.redirects.size,
        loadedAt: cache.loadedAt || null,
        isValid: isCacheValid(),
        ageMs: Date.now() - cache.loadedAt,
    };
}
