/**
 * Advanced Service Worker for LCP Optimization
 * Implements strategic caching for critical resources, image optimization,
 * and performance-first request handling
 */

const CACHE_VERSION = 'amc-v2.1.0';
const CRITICAL_CACHE = `${CACHE_VERSION}-critical`;
const IMAGES_CACHE = `${CACHE_VERSION}-images`;
const FONTS_CACHE = `${CACHE_VERSION}-fonts`;
const API_CACHE = `${CACHE_VERSION}-api`;

// Critical resources that must be cached for LCP optimization
const CRITICAL_RESOURCES = [
  '/Kwiatek.png',                     // LCP hero image
  '/Napis.svg',                       // Secondary branding
  '/_next/static/css/',              // Critical CSS (pattern)
  '/_next/static/chunks/webpack',     // Runtime chunks
  '/_next/static/chunks/main',        // Main bundle
  '/_next/static/chunks/pages/_app',  // App shell
];

// Font resources for immediate caching
const FONT_RESOURCES = [
  '/_next/static/media/',             // Next.js optimized fonts
];

// Image optimization settings
const IMAGE_QUALITY_SETTINGS = {
  high: { quality: 85, format: 'webp' },
  medium: { quality: 75, format: 'webp' },
  low: { quality: 60, format: 'webp' }
};

/**
 * Determines cache strategy based on request type and importance
 */
function getCacheStrategy(request) {
  const url = new URL(request.url);
  const pathname = url.pathname;
  
  // Critical resources: Cache First with immediate update
  if (CRITICAL_RESOURCES.some(resource => pathname.includes(resource))) {
    return 'cache-first-update';
  }
  
  // Images: Cache First with smart optimization
  if (pathname.match(/\.(png|jpg|jpeg|webp|avif|svg)$/)) {
    return 'cache-first-optimize';
  }
  
  // Fonts: Cache First (long-term)
  if (pathname.match(/\.(woff2|woff|ttf|otf)$/) || pathname.includes('fonts.')) {
    return 'cache-first-long';
  }
  
  // API routes: Network First with cache fallback
  if (pathname.startsWith('/api/') || pathname.includes('/_next/data/')) {
    return 'network-first';
  }
  
  // Static assets: Stale While Revalidate
  if (pathname.includes('/_next/static/')) {
    return 'stale-while-revalidate';
  }
  
  // HTML pages: Network First
  if (request.mode === 'navigate' || request.headers.get('Accept')?.includes('text/html')) {
    return 'network-first';
  }
  
  return 'network-first';
}

/**
 * Advanced cache-first strategy with background update
 */
async function cacheFirstWithUpdate(request, cacheName) {
  const cache = await caches.open(cacheName);
  let response = await cache.match(request);
  
  if (response) {
    // Serve from cache immediately
    const cachedResponse = response.clone();
    
    // Background update (don't await)
    fetch(request).then(networkResponse => {
      if (networkResponse.ok) {
        cache.put(request, networkResponse.clone());
      }
    }).catch(() => {
      // Network failed, cached response is still valid
    });
    
    return cachedResponse;
  }
  
  // Not in cache, fetch from network
  try {
    response = await fetch(request);
    if (response.ok) {
      cache.put(request, response.clone());
    }
    return response;
  } catch (error) {
    // Network failed and no cache
    return new Response('Network error', { status: 503 });
  }
}

/**
 * Image optimization and caching strategy
 */
async function cacheFirstWithOptimization(request) {
  const cache = await caches.open(IMAGES_CACHE);
  let response = await cache.match(request);
  
  if (response) {
    return response;
  }
  
  // Attempt to fetch optimized version
  try {
    response = await fetch(request);
    
    if (response.ok) {
      // Store original response
      cache.put(request, response.clone());
      
      // For large images, also cache WebP versions
      const url = new URL(request.url);
      if (url.pathname.match(/\.(png|jpg|jpeg)$/) && !url.searchParams.has('w')) {
        // Cache common sizes in WebP format
        const commonSizes = [360, 640, 768, 1024, 1200];
        commonSizes.forEach(width => {
          const optimizedUrl = `/_next/image?url=${encodeURIComponent(url.pathname)}&w=${width}&q=75`;
          fetch(optimizedUrl).then(optimizedResponse => {
            if (optimizedResponse.ok) {
              cache.put(optimizedUrl, optimizedResponse.clone());
            }
          }).catch(() => {});
        });
      }
    }
    
    return response;
  } catch (error) {
    return new Response('Image load failed', { status: 503 });
  }
}

/**
 * Network first with cache fallback
 */
async function networkFirstWithFallback(request, cacheName) {
  const cache = await caches.open(cacheName);
  
  try {
    const response = await fetch(request);
    if (response.ok) {
      cache.put(request, response.clone());
    }
    return response;
  } catch (error) {
    // Network failed, try cache
    const cachedResponse = await cache.match(request);
    if (cachedResponse) {
      return cachedResponse;
    }
    
    // No cache available either
    return new Response('Content unavailable', { status: 503 });
  }
}

/**
 * Stale while revalidate strategy
 */
async function staleWhileRevalidate(request, cacheName) {
  const cache = await caches.open(cacheName);
  const cachedResponse = await cache.match(request);
  
  // Always fetch fresh copy in background
  const fetchPromise = fetch(request).then(response => {
    if (response.ok) {
      cache.put(request, response.clone());
    }
    return response;
  }).catch(() => {
    // Network failed, ignore
  });
  
  // Return cached version immediately if available
  if (cachedResponse) {
    return cachedResponse;
  }
  
  // Wait for network if no cache available
  return fetchPromise;
}

// Install event - cache critical resources
self.addEventListener('install', event => {
  console.log('🔧 Service Worker installing...');
  
  event.waitUntil(
    Promise.all([
      // Preload critical resources
      caches.open(CRITICAL_CACHE).then(cache => {
        return Promise.all(
          CRITICAL_RESOURCES.map(url => {
            return fetch(url).then(response => {
              if (response.ok) {
                return cache.put(url, response);
              }
            }).catch(() => {
              // Resource not available yet, skip
            });
          })
        );
      }),
      
      // Skip waiting to activate immediately
      self.skipWaiting()
    ])
  );
});

// Activate event - clean up old caches
self.addEventListener('activate', event => {
  console.log('✅ Service Worker activated');
  
  event.waitUntil(
    Promise.all([
      // Clean up old caches
      caches.keys().then(cacheNames => {
        return Promise.all(
          cacheNames.map(cacheName => {
            if (cacheName.includes('amc-v') && !cacheName.includes(CACHE_VERSION)) {
              console.log('🗑️ Deleting old cache:', cacheName);
              return caches.delete(cacheName);
            }
          })
        );
      }),
      
      // Take control of all clients immediately
      self.clients.claim()
    ])
  );
});

// Fetch event - apply caching strategies
self.addEventListener('fetch', event => {
  // Only handle same-origin requests
  if (!event.request.url.startsWith(self.location.origin)) {
    return;
  }
  
  // Skip non-GET requests
  if (event.request.method !== 'GET') {
    return;
  }
  
  const strategy = getCacheStrategy(event.request);
  
  event.respondWith(
    (async () => {
      switch (strategy) {
        case 'cache-first-update':
          return cacheFirstWithUpdate(event.request, CRITICAL_CACHE);
          
        case 'cache-first-optimize':
          return cacheFirstWithOptimization(event.request);
          
        case 'cache-first-long':
          return cacheFirstWithUpdate(event.request, FONTS_CACHE);
          
        case 'network-first':
          return networkFirstWithFallback(event.request, API_CACHE);
          
        case 'stale-while-revalidate':
          return staleWhileRevalidate(event.request, CRITICAL_CACHE);
          
        default:
          return fetch(event.request);
      }
    })()
  );
});

// Background sync for performance metrics
self.addEventListener('sync', event => {
  if (event.tag === 'performance-metrics') {
    event.waitUntil(
      // Send queued performance metrics
      sendQueuedMetrics()
    );
  }
});

async function sendQueuedMetrics() {
  // Implementation for sending queued performance data
  // when network becomes available
  try {
    const cache = await caches.open('metrics-queue');
    const requests = await cache.keys();
    
    for (const request of requests) {
      try {
        await fetch('/api/performance-metrics', {
          method: 'POST',
          body: await cache.match(request).then(r => r.json())
        });
        await cache.delete(request);
      } catch (error) {
        // Keep in queue for next sync
        break;
      }
    }
  } catch (error) {
    console.warn('Failed to send queued metrics:', error);
  }
}

// Message handling for cache management
self.addEventListener('message', event => {
  if (event.data && event.data.type) {
    switch (event.data.type) {
      case 'SKIP_WAITING':
        self.skipWaiting();
        break;
        
      case 'CACHE_CRITICAL_IMAGE':
        if (event.data.url) {
          caches.open(IMAGES_CACHE).then(cache => {
            fetch(event.data.url).then(response => {
              if (response.ok) {
                cache.put(event.data.url, response);
              }
            });
          });
        }
        break;
        
      case 'GET_CACHE_STATUS':
        Promise.all([
          caches.open(CRITICAL_CACHE).then(cache => cache.keys()),
          caches.open(IMAGES_CACHE).then(cache => cache.keys()),
          caches.open(FONTS_CACHE).then(cache => cache.keys())
        ]).then(([critical, images, fonts]) => {
          event.ports[0].postMessage({
            critical: critical.length,
            images: images.length,
            fonts: fonts.length
          });
        });
        break;
    }
  }
});

console.log('🚀 AMC Service Worker loaded successfully');