/**
 * Route-based code splitting and intelligent preloading
 * Preloads route chunks when user hovers over links
 */

interface RoutePreloadConfig {
    routes: Record<string, () => Promise<any>>;
    preloadDelay?: number;
    enableHoverPreload?: boolean;
    enableVisiblePreload?: boolean;
}

class RoutePreloader {
    private preloadedRoutes = new Set<string>();
    private preloadPromises = new Map<string, Promise<any>>();
    private hoverTimeout: number | null = null;
    private config: RoutePreloadConfig;

    constructor(config: RoutePreloadConfig) {
        this.config = {
            preloadDelay: 50,
            enableHoverPreload: true,
            enableVisiblePreload: true,
            ...config,
        };

        if (this.config.enableHoverPreload) {
            this.setupHoverPreload();
        }

        if (this.config.enableVisiblePreload) {
            this.setupVisiblePreload();
        }
    }

    /**
     * Preload a specific route
     */
    public async preload(routePath: string): Promise<void> {
        if (this.preloadedRoutes.has(routePath)) {
            return;
        }

        const loader = this.config.routes[routePath];
        if (!loader) {
            return;
        }

        if (this.preloadPromises.has(routePath)) {
            return this.preloadPromises.get(routePath);
        }

        const promise = loader().then(() => {
            this.preloadedRoutes.add(routePath);
            this.preloadPromises.delete(routePath);
        });

        this.preloadPromises.set(routePath, promise);
        return promise;
    }

    /**
     * Setup hover-based preloading
     */
    private setupHoverPreload(): void {
        document.addEventListener(
            'mouseover',
            (e) => {
                const target = e.target as HTMLElement;
                const link = target.closest('a[href]') as HTMLAnchorElement;

                if (!link || !link.href) return;

                const url = new URL(link.href);
                if (url.origin !== window.location.origin) return;

                const routePath = url.pathname;

                if (this.hoverTimeout) {
                    clearTimeout(this.hoverTimeout);
                }

                this.hoverTimeout = window.setTimeout(() => {
                    this.preload(routePath);
                }, this.config.preloadDelay);
            },
            { passive: true }
        );

        document.addEventListener(
            'mouseout',
            () => {
                if (this.hoverTimeout) {
                    clearTimeout(this.hoverTimeout);
                    this.hoverTimeout = null;
                }
            },
            { passive: true }
        );
    }

    /**
     * Setup intersection observer for visible links
     */
    private setupVisiblePreload(): void {
        const observer = new IntersectionObserver(
            (entries) => {
                entries.forEach((entry) => {
                    if (entry.isIntersecting) {
                        const link = entry.target as HTMLAnchorElement;
                        const url = new URL(link.href);

                        if (url.origin === window.location.origin) {
                            // Delay preload to prioritize visible content
                            setTimeout(() => {
                                this.preload(url.pathname);
                            }, 1000);
                        }

                        observer.unobserve(link);
                    }
                });
            },
            {
                rootMargin: '100px',
                threshold: 0.01,
            }
        );

        // Observe all internal links
        const observeLinks = () => {
            document.querySelectorAll('a[href]').forEach((link) => {
                const href = (link as HTMLAnchorElement).href;
                if (href && new URL(href).origin === window.location.origin) {
                    observer.observe(link);
                }
            });
        };

        // Initial observation
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', observeLinks);
        } else {
            observeLinks();
        }

        // Re-observe on route changes
        const originalPushState = history.pushState;
        history.pushState = function (...args) {
            originalPushState.apply(history, args);
            setTimeout(observeLinks, 100);
        };
    }

    /**
     * Preload critical routes immediately
     */
    public preloadCritical(routes: string[]): void {
        routes.forEach((route) => this.preload(route));
    }

    /**
     * Clear preload cache
     */
    public clear(): void {
        this.preloadedRoutes.clear();
        this.preloadPromises.clear();
    }
}

/**
 * Create route preloader instance
 */
export function createRoutePreloader(config: RoutePreloadConfig): RoutePreloader {
    return new RoutePreloader(config);
}

/**
 * Preload component chunks
 */
export function preloadComponent(importFn: () => Promise<any>): Promise<any> {
    return importFn();
}

/**
 * Batch preload multiple routes
 */
export async function batchPreloadRoutes(
    routes: string[],
    loader: (route: string) => Promise<any>,
    batchSize: number = 2
): Promise<void> {
    for (let i = 0; i < routes.length; i += batchSize) {
        const batch = routes.slice(i, i + batchSize);
        await Promise.all(batch.map(loader));

        // Small delay between batches
        if (i + batchSize < routes.length) {
            await new Promise((resolve) => setTimeout(resolve, 100));
        }
    }
}

export default RoutePreloader;
