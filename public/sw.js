/**
 * Enhanced Service Worker for AMC Website Vision
 * Implements modern PWA features with advanced caching strategies
 */

// ── Silent logger: suppress all SW console output in production ──
// Service Workers run in their own scope and are not processed by
// the SWC removeConsole compiler option. We override console methods
// to prevent any SW messages from reaching the browser console.
const _swLog = {
    log: () => {},
    warn: () => {},
    error: () => {},
    info: () => {},
};
/* eslint-disable no-global-assign */
const console = _swLog;

const CACHE_VERSION = 'amc-v4.0.2';
const STATIC_CACHE = `amc-static-${CACHE_VERSION}`;
const DYNAMIC_CACHE = `amc-dynamic-${CACHE_VERSION}`;
const RUNTIME_CACHE = `amc-runtime-${CACHE_VERSION}`;
const IMAGE_CACHE = `amc-images-${CACHE_VERSION}`;
const API_CACHE = `amc-api-${CACHE_VERSION}`;

// Cache durations (in milliseconds)
const CACHE_DURATIONS = {
    static: 7 * 24 * 60 * 60 * 1000, // 7 days
    dynamic: 24 * 60 * 60 * 1000, // 1 day
    images: 30 * 24 * 60 * 60 * 1000, // 30 days
    api: 5 * 60 * 1000, // 5 minutes
    fonts: 365 * 24 * 60 * 60 * 1000, // 1 year
};

// Core static assets to cache (only essential files that definitely exist)
const STATIC_ASSETS = ['/', '/manifest.json', '/offline.html'];

// Runtime cache strategies
const CACHE_STRATEGIES = {
    static: 'cache-first',
    images: 'cache-first',
    fonts: 'cache-first',
    api: 'network-first',
    pages: 'stale-while-revalidate',
    default: 'network-first',
};

// Network timeout settings
const TIMEOUTS = {
    network: 3000,
    cache: 1000,
};

/**
 * Install event - cache static assets
 */
self.addEventListener('install', (event) => {
    console.log('SW: Installing service worker...');

    event.waitUntil(
        Promise.all([
            caches.open(STATIC_CACHE).then(async (cache) => {
                // Cache assets individually to prevent installation failure if one is missing
                for (const url of STATIC_ASSETS) {
                    try {
                        await cache.add(url);
                        console.log(`SW: Cached ${url}`);
                    } catch (error) {
                        console.warn(`SW: Failed to cache ${url}:`, error.message);
                    }
                }
            }),
            // Skip waiting to activate immediately
            self.skipWaiting(),
        ])
    );
});

/**
 * Activate event - clean up old caches
 */
self.addEventListener('activate', (event) => {
    console.log('SW: Activating service worker...');

    event.waitUntil(
        Promise.all([
            // Clean up old caches
            caches.keys().then((cacheNames) => {
                return Promise.all(
                    cacheNames
                        .filter((name) => name.startsWith('amc-') && !name.includes(CACHE_VERSION))
                        .map((name) => {
                            console.log('SW: Deleting old cache:', name);
                            return caches.delete(name);
                        })
                );
            }),
            // Take control of all clients
            self.clients.claim(),
        ])
    );
});

/**
 * Fetch event - handle requests with appropriate caching strategy
 */
self.addEventListener('fetch', (event) => {
    // Only handle GET requests
    if (event.request.method !== 'GET') return;

    const url = new URL(event.request.url);

    // Never cache admin routes - admin UI must always be fresh
    if (isAdminPath(url.pathname)) return;

    // Skip chrome-extension requests
    if (url.protocol === 'chrome-extension:') return;

    // Keep most API calls uncached, but allow price-list endpoints for faster repeat renders.
    if (url.pathname.startsWith('/api/') && !isCacheableApiRequest(url.pathname)) return;

    event.respondWith(handleFetch(event.request, event));
});

/**
 * Handle fetch requests with appropriate caching strategy
 */
async function handleFetch(request, event) {
    const url = new URL(request.url);
    const path = url.pathname;

    try {
        // Never cache Next.js build/runtime assets to avoid stale chunk references
        // after deploys (ChunkLoadError when old HTML points to removed chunks).
        if (isNextAsset(path)) {
            return await fetchWithTimeout(request);
        }

        // Use navigation preload response if available (avoids 'preloadResponse settled' warning)
        if (event && event.preloadResponse) {
            const preloadResponse = await event.preloadResponse;
            if (preloadResponse) {
                return preloadResponse;
            }
        }
        // Hashed chunks are immutable — aggressive cache-first with no revalidation
        if (isHashedChunk(path)) {
            return await immutableCacheFirst(request, STATIC_CACHE);
        }

        // Determine cache strategy based on request type
        if (isStaticAsset(path)) {
            return await cacheFirst(request, STATIC_CACHE);
        }

        if (isImage(path)) {
            return await cacheFirst(request, IMAGE_CACHE);
        }

        if (isFont(path)) {
            return await cacheFirst(request, STATIC_CACHE);
        }

        if (isAPI(url)) {
            return await networkFirst(request, API_CACHE);
        }

        if (isPage(path)) {
            // Prefer fresh HTML to keep chunk references aligned with current deploy.
            return await networkFirst(request, DYNAMIC_CACHE);
        }

        // Default strategy
        return await networkFirst(request, RUNTIME_CACHE);
    } catch (error) {
        console.warn('SW: Fetch error:', error);
        return handleFetchError(request, error);
    }
}

/**
 * Immutable cache-first — for content-hashed assets that never change
 */
async function immutableCacheFirst(request, cacheName) {
    const cache = await caches.open(cacheName);
    const cached = await cache.match(request);
    if (cached) return cached;

    const response = await fetch(request);
    if (response.ok) {
        await cache.put(request, response.clone());
    }
    return response;
}

/**
 * Cache-first strategy
 */
async function cacheFirst(request, cacheName) {
    const cache = await caches.open(cacheName);
    const cached = await cache.match(request);

    if (cached) {
        // Check if cached response is still valid
        if (isCacheValid(cached, cacheName)) {
            return cached;
        }
    }

    try {
        const response = await fetchWithTimeout(request);

        if (response.ok) {
            await cache.put(request, response.clone());
        }

        return response;
    } catch (error) {
        if (cached) {
            console.log('SW: Serving stale cache due to network error');
            return cached;
        }
        throw error;
    }
}

/**
 * Network-first strategy
 */
async function networkFirst(request, cacheName) {
    try {
        const response = await fetchWithTimeout(request);

        if (response.ok) {
            const cache = await caches.open(cacheName);
            await cache.put(request, response.clone());
        }

        return response;
    } catch (error) {
        const cache = await caches.open(cacheName);
        const cached = await cache.match(request);

        if (cached) {
            console.log('SW: Serving from cache due to network error');
            return cached;
        }

        throw error;
    }
}

/**
 * Stale-while-revalidate strategy
 */
async function staleWhileRevalidate(request, cacheName) {
    const cache = await caches.open(cacheName);
    const cached = await cache.match(request);

    // Always try to fetch and update cache in background
    const fetchPromise = fetchWithTimeout(request)
        .then((response) => {
            if (response.ok) {
                cache.put(request, response.clone());
            }
            return response;
        })
        .catch((error) => {
            console.warn('SW: Background fetch failed:', error);
            return null;
        });

    // Return cached version if available, otherwise wait for network
    if (cached && isCacheValid(cached, cacheName)) {
        // Update in background
        fetchPromise;
        return cached;
    }

    return (await fetchPromise) || cached || handleOfflineRequest(request);
}

/**
 * Fetch with timeout
 */
async function fetchWithTimeout(request) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), TIMEOUTS.network);

    try {
        const response = await fetch(request, {
            signal: controller.signal,
        });
        clearTimeout(timeoutId);
        return response;
    } catch (error) {
        clearTimeout(timeoutId);
        throw error;
    }
}

/**
 * Check if cached response is still valid
 */
function isCacheValid(response, cacheName) {
    const cacheDate = response.headers.get('sw-cache-date');
    if (!cacheDate) return true; // If no date, assume valid

    const age = Date.now() - new Date(cacheDate).getTime();
    const maxAge = getCacheMaxAge(cacheName);

    return age < maxAge;
}

/**
 * Get cache max age based on cache name
 */
function getCacheMaxAge(cacheName) {
    if (cacheName.includes('static') || cacheName.includes('fonts')) {
        return CACHE_DURATIONS.static;
    }
    if (cacheName.includes('images')) {
        return CACHE_DURATIONS.images;
    }
    if (cacheName.includes('api')) {
        return CACHE_DURATIONS.api;
    }
    return CACHE_DURATIONS.dynamic;
}

/**
 * Handle fetch errors and offline scenarios
 */
async function handleFetchError(request, error) {
    const url = new URL(request.url);

    // For pages, return offline page
    if (isPage(url.pathname)) {
        const cache = await caches.open(STATIC_CACHE);
        const offlinePage = await cache.match('/offline.html');
        if (offlinePage) {
            return offlinePage;
        }
    }

    // For images, return placeholder
    if (isImage(url.pathname)) {
        return new Response(
            '<svg width="200" height="200" xmlns="http://www.w3.org/2000/svg"><rect width="100%" height="100%" fill="#f0f0f0"/><text x="50%" y="50%" text-anchor="middle" dy=".35em" font-family="Arial" font-size="14" fill="#999">Image Offline</text></svg>',
            { headers: { 'Content-Type': 'image/svg+xml' } }
        );
    }

    // For API requests, return empty response
    if (isAPI(url)) {
        return new Response('{"offline": true}', {
            headers: { 'Content-Type': 'application/json' },
            status: 503,
        });
    }

    throw error;
}

/**
 * Handle offline page requests
 */
async function handleOfflineRequest(request) {
    const cache = await caches.open(STATIC_CACHE);

    if (isPage(new URL(request.url).pathname)) {
        return (await cache.match('/offline.html')) || createOfflineResponse();
    }

    return createOfflineResponse();
}

/**
 * Create basic offline response
 */
function createOfflineResponse() {
    return new Response(
        '<!DOCTYPE html><html><head><title>Offline</title></head><body><h1>You are offline</h1><p>Please check your internet connection.</p></body></html>',
        {
            headers: { 'Content-Type': 'text/html' },
            status: 503,
        }
    );
}

/**
 * Type detection helpers
 */
function isHashedChunk(path) {
    // Vite hashed chunks: filename-[hash].js/css — immutable, cache forever
    return /\/assets\/(js|css)\/[^/]+-[A-Za-z0-9_-]{8,}\.(js|css)$/i.test(path);
}

function isNextAsset(path) {
    return path.startsWith('/_next/');
}

function isStaticAsset(path) {
    return /\.(js|css|html|json)$/i.test(path) || path === '/' || path === '';
}

function isImage(path) {
    return /\.(png|jpg|jpeg|webp|avif|gif|svg|ico)$/i.test(path);
}

function isFont(path) {
    return /\.(woff|woff2|eot|ttf|otf)$/i.test(path);
}

function isAPI(url) {
    return (
        url.pathname.startsWith('/api/') ||
        url.hostname !== self.location.hostname ||
        url.pathname.includes('/api')
    );
}

function isCacheableApiRequest(pathname) {
    return (
        pathname.startsWith('/api/procedures/price-list') ||
        pathname.startsWith('/api/procedures/price-list/search')
    );
}

function isPage(path) {
    return !path.includes('.') || path.endsWith('.html');
}

function isAdminPath(path) {
    return /^\/(pl|en|de)\/admin(\/|$)/.test(path) || /^\/admin(\/|$)/.test(path);
}

/**
 * Background sync for offline actions
 */
self.addEventListener('sync', (event) => {
    console.log('SW: Background sync triggered:', event.tag);

    if (event.tag === 'contact-form') {
        event.waitUntil(syncContactForm());
    }

    if (event.tag === 'newsletter-signup') {
        event.waitUntil(syncNewsletterSignup());
    }
});

/**
 * Sync contact form submissions
 */
async function syncContactForm() {
    try {
        // Get pending contact forms from IndexedDB
        const pendingForms = await getPendingContactForms();

        for (const form of pendingForms) {
            try {
                const response = await fetch('/api/contact', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify(form),
                });

                if (response.ok) {
                    await removePendingContactForm(form.id);
                    console.log('SW: Contact form synced successfully');
                }
            } catch (error) {
                console.warn('SW: Failed to sync contact form:', error);
            }
        }
    } catch (error) {
        console.error('SW: Contact form sync failed:', error);
    }
}

/**
 * Sync newsletter signups
 */
async function syncNewsletterSignup() {
    // Similar implementation for newsletter signups
    console.log('SW: Newsletter signup sync not implemented yet');
}

/**
 * Push notification handling
 */
self.addEventListener('push', (event) => {
    if (!event.data) return;

    try {
        const data = event.data.json();

        const options = {
            body: data.body || 'New message from AMC',
            icon: '/images/logo/logo-small.png',
            badge: '/images/logo/logo-small.png',
            tag: data.tag || 'general',
            requireInteraction: data.requireInteraction || false,
            actions: data.actions || [],
            data: data.data || {},
        };

        event.waitUntil(
            self.registration.showNotification(data.title || 'AMC Medical Center', options)
        );
    } catch (error) {
        console.error('SW: Push notification error:', error);
    }
});

/**
 * Notification click handling
 */
self.addEventListener('notificationclick', (event) => {
    event.notification.close();

    const action = event.action;
    const data = event.notification.data || {};

    let url = '/';

    if (action) {
        // Handle specific actions
        switch (action) {
            case 'view':
                url = data.url || '/';
                break;
            case 'contact':
                url = '/contact';
                break;
            default:
                url = '/';
        }
    } else if (data.url) {
        url = data.url;
    }

    event.waitUntil(
        clients.matchAll({ type: 'window' }).then((clientList) => {
            // Focus existing window if available
            for (const client of clientList) {
                if (client.url.includes(url) && 'focus' in client) {
                    return client.focus();
                }
            }

            // Open new window
            if (clients.openWindow) {
                return clients.openWindow(url);
            }
        })
    );
});

/**
 * Message handling for communication with main thread
 */
self.addEventListener('message', (event) => {
    const { type, payload } = event.data || {};

    switch (type) {
        case 'SKIP_WAITING':
            self.skipWaiting();
            break;

        case 'CACHE_URLS':
            event.waitUntil(cacheUrls(payload.urls));
            break;

        case 'CLEAR_CACHE':
            event.waitUntil(clearCache(payload.cacheName));
            break;

        case 'PREFETCH_CHUNKS':
            event.waitUntil(prefetchChunks(payload.urls));
            break;

        case 'GET_CACHE_SIZE':
            event.waitUntil(
                getCacheSize().then((size) => {
                    event.ports[0].postMessage({ type: 'CACHE_SIZE', size });
                })
            );
            break;

        default:
            console.warn('SW: Unknown message type:', type);
    }
});

/**
 * Cache specific URLs
 */
async function cacheUrls(urls) {
    const cache = await caches.open(RUNTIME_CACHE);

    for (const url of urls) {
        try {
            const response = await fetch(url);
            if (response.ok) {
                await cache.put(url, response);
            }
        } catch (error) {
            console.warn(`SW: Failed to cache ${url}:`, error);
        }
    }
}

/**
 * Clear specific cache
 */
async function clearCache(cacheName) {
    if (cacheName) {
        await caches.delete(cacheName);
    } else {
        const cacheNames = await caches.keys();
        await Promise.all(
            cacheNames.filter((name) => name.startsWith('amc-')).map((name) => caches.delete(name))
        );
    }
}

/**
 * Get total cache size
 */
async function getCacheSize() {
    const cacheNames = await caches.keys();
    let totalSize = 0;

    for (const cacheName of cacheNames) {
        if (cacheName.startsWith('amc-')) {
            const cache = await caches.open(cacheName);
            const responses = await cache.keys();

            for (const request of responses) {
                const response = await cache.match(request);
                if (response) {
                    const blob = await response.blob();
                    totalSize += blob.size;
                }
            }
        }
    }

    return totalSize;
}

/**
 * Placeholder functions for IndexedDB operations
 * (These would need to be implemented with IndexedDB API)
 */
async function getPendingContactForms() {
    // Implementation would use IndexedDB
    return [];
}

async function removePendingContactForm(id) {
    // Implementation would use IndexedDB
    console.log('Remove pending contact form:', id);
}

/**
 * Prefetch JS/CSS chunks during idle time
 */
async function prefetchChunks(urls) {
    const cache = await caches.open(STATIC_CACHE);
    for (const url of urls) {
        try {
            const existing = await cache.match(url);
            if (!existing) {
                const response = await fetch(url, { priority: 'low' });
                if (response.ok) {
                    await cache.put(url, response);
                }
            }
        } catch (_e) {
            // Silently skip failed prefetches
        }
    }
}

// Enable navigation preload if supported
self.addEventListener('activate', (event) => {
    event.waitUntil(
        (async () => {
            if (self.registration.navigationPreload) {
                await self.registration.navigationPreload.enable();
            }
        })()
    );
});

// Performance monitoring
console.log('SW: Service Worker loaded successfully');
