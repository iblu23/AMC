/**
 * Advanced lazy loading optimizer with intelligent preloading
 * and resource prioritization for fast page loads
 */

interface LazyLoadConfig {
    rootMargin?: string;
    threshold?: number | number[];
    enablePreload?: boolean;
    preloadDistance?: string;
}

interface ResourcePriority {
    critical: string[];
    high: string[];
    medium: string[];
    low: string[];
}

/**
 * Create an optimized intersection observer for lazy loading
 */
export function createLazyLoadObserver(
    callback: (entry: IntersectionObserverEntry) => void,
    config: LazyLoadConfig = {}
): IntersectionObserver {
    const { rootMargin = '50px', threshold = 0.01 } = config;

    return new IntersectionObserver(
        (entries) => {
            entries.forEach((entry) => {
                if (entry.isIntersecting) {
                    callback(entry);
                }
            });
        },
        {
            rootMargin,
            threshold,
        }
    );
}

/**
 * Preload observer - loads resources before they enter viewport
 */
export function createPreloadObserver(
    callback: (entry: IntersectionObserverEntry) => void,
    distance: string = '200px'
): IntersectionObserver {
    return new IntersectionObserver(
        (entries) => {
            entries.forEach((entry) => {
                if (entry.isIntersecting) {
                    callback(entry);
                }
            });
        },
        {
            rootMargin: distance,
            threshold: 0,
        }
    );
}

/**
 * Lazy load images with intelligent preloading
 */
export function lazyLoadImages(
    selector: string = 'img[data-src]',
    config: LazyLoadConfig = {}
): () => void {
    const images = document.querySelectorAll<HTMLImageElement>(selector);

    const observer = createLazyLoadObserver((entry) => {
        const img = entry.target as HTMLImageElement;
        const src = img.dataset.src;
        const srcset = img.dataset.srcset;

        if (src) {
            img.src = src;
            img.removeAttribute('data-src');
        }

        if (srcset) {
            img.srcset = srcset;
            img.removeAttribute('data-srcset');
        }

        observer.unobserve(img);
    }, config);

    images.forEach((img) => observer.observe(img));

    // Cleanup function
    return () => observer.disconnect();
}

/**
 * Lazy load background images
 */
export function lazyLoadBackgrounds(
    selector: string = '[data-bg]',
    config: LazyLoadConfig = {}
): () => void {
    const elements = document.querySelectorAll<HTMLElement>(selector);

    const observer = createLazyLoadObserver((entry) => {
        const element = entry.target as HTMLElement;
        const bg = element.dataset.bg;

        if (bg) {
            element.style.backgroundImage = `url(${bg})`;
            element.removeAttribute('data-bg');
        }

        observer.unobserve(element);
    }, config);

    elements.forEach((el) => observer.observe(el));

    return () => observer.disconnect();
}

/**
 * Prioritize resource loading based on viewport position
 */
export function prioritizeResources(priorities: ResourcePriority): void {
    const { critical, high, medium, low } = priorities;

    // Preload critical resources immediately
    critical.forEach((url) => {
        const link = document.createElement('link');
        link.rel = 'preload';
        link.as = getResourceType(url);
        link.href = url;
        link.crossOrigin = 'anonymous';
        document.head.appendChild(link);
    });

    // Prefetch high priority resources
    high.forEach((url) => {
        const link = document.createElement('link');
        link.rel = 'prefetch';
        link.href = url;
        link.crossOrigin = 'anonymous';
        document.head.appendChild(link);
    });

    // Defer medium and low priority resources
    if ('requestIdleCallback' in window) {
        requestIdleCallback(() => {
            medium.forEach((url) => prefetchResource(url));
        });

        requestIdleCallback(
            () => {
                low.forEach((url) => prefetchResource(url));
            },
            { timeout: 2000 }
        );
    } else {
        setTimeout(() => {
            medium.forEach((url) => prefetchResource(url));
            low.forEach((url) => prefetchResource(url));
        }, 1000);
    }
}

/**
 * Prefetch a resource
 */
function prefetchResource(url: string): void {
    const link = document.createElement('link');
    link.rel = 'prefetch';
    link.href = url;
    link.crossOrigin = 'anonymous';
    document.head.appendChild(link);
}

/**
 * Determine resource type from URL
 */
function getResourceType(url: string): string {
    const ext = url.split('.').pop()?.toLowerCase();

    if (['jpg', 'jpeg', 'png', 'gif', 'webp', 'avif', 'svg'].includes(ext || '')) {
        return 'image';
    }
    if (['woff', 'woff2', 'ttf', 'otf'].includes(ext || '')) {
        return 'font';
    }
    if (['css'].includes(ext || '')) {
        return 'style';
    }
    if (['js', 'mjs'].includes(ext || '')) {
        return 'script';
    }

    return 'fetch';
}

/**
 * Intelligent image preloading based on scroll direction and speed
 */
export class SmartImagePreloader {
    private lastScrollY = 0;
    private scrollDirection: 'up' | 'down' = 'down';
    private scrollSpeed = 0;
    private observer: IntersectionObserver | null = null;
    private preloadDistance = 300;

    constructor(preloadDistance: number = 300) {
        this.preloadDistance = preloadDistance;
        this.setupScrollTracking();
    }

    private setupScrollTracking(): void {
        let lastTime = Date.now();

        window.addEventListener(
            'scroll',
            () => {
                const currentScrollY = window.scrollY;
                const currentTime = Date.now();
                const timeDiff = currentTime - lastTime;

                // Calculate scroll speed
                this.scrollSpeed = Math.abs(currentScrollY - this.lastScrollY) / timeDiff;

                // Determine scroll direction
                this.scrollDirection = currentScrollY > this.lastScrollY ? 'down' : 'up';

                this.lastScrollY = currentScrollY;
                lastTime = currentTime;

                // Adjust preload distance based on scroll speed
                this.adjustPreloadDistance();
            },
            { passive: true }
        );
    }

    private adjustPreloadDistance(): void {
        // Increase preload distance for fast scrolling
        if (this.scrollSpeed > 2) {
            this.preloadDistance = 600;
        } else if (this.scrollSpeed > 1) {
            this.preloadDistance = 400;
        } else {
            this.preloadDistance = 300;
        }
    }

    public observe(elements: HTMLElement[]): void {
        const rootMargin =
            this.scrollDirection === 'down'
                ? `0px 0px ${this.preloadDistance}px 0px`
                : `${this.preloadDistance}px 0px 0px 0px`;

        this.observer = new IntersectionObserver(
            (entries) => {
                entries.forEach((entry) => {
                    if (entry.isIntersecting) {
                        const img = entry.target as HTMLImageElement;
                        const src = img.dataset.src;

                        if (src) {
                            img.src = src;
                            img.removeAttribute('data-src');
                        }

                        this.observer?.unobserve(img);
                    }
                });
            },
            {
                rootMargin,
                threshold: 0,
            }
        );

        elements.forEach((el) => this.observer?.observe(el));
    }

    public disconnect(): void {
        this.observer?.disconnect();
    }
}

/**
 * Batch load images to prevent network congestion
 */
export async function batchLoadImages(
    urls: string[],
    batchSize: number = 3,
    delayBetweenBatches: number = 100
): Promise<void> {
    for (let i = 0; i < urls.length; i += batchSize) {
        const batch = urls.slice(i, i + batchSize);

        await Promise.all(
            batch.map((url) => {
                return new Promise<void>((resolve) => {
                    const img = new Image();
                    img.onload = () => resolve();
                    img.onerror = () => resolve(); // Continue even on error
                    img.src = url;
                });
            })
        );

        // Small delay between batches
        if (i + batchSize < urls.length) {
            await new Promise((resolve) => setTimeout(resolve, delayBetweenBatches));
        }
    }
}

/**
 * Preload images for next route
 */
export function preloadRouteImages(routePath: string, images: string[]): void {
    // Only preload if user is likely to navigate (hovering over link, etc.)
    const preloadKey = `preloaded_${routePath}`;

    if (sessionStorage.getItem(preloadKey)) {
        return; // Already preloaded
    }

    images.forEach((src) => {
        const link = document.createElement('link');
        link.rel = 'prefetch';
        link.as = 'image';
        link.href = src;
        link.crossOrigin = 'anonymous';
        document.head.appendChild(link);
    });

    sessionStorage.setItem(preloadKey, 'true');
}

/**
 * Clear preload cache
 */
export function clearPreloadCache(): void {
    const keys = Object.keys(sessionStorage);
    keys.forEach((key) => {
        if (key.startsWith('preloaded_')) {
            sessionStorage.removeItem(key);
        }
    });
}

export default {
    createLazyLoadObserver,
    createPreloadObserver,
    lazyLoadImages,
    lazyLoadBackgrounds,
    prioritizeResources,
    SmartImagePreloader,
    batchLoadImages,
    preloadRouteImages,
    clearPreloadCache,
};
