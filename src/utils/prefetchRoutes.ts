/**
 * Viewport-based route prefetching
 * 
 * After initial page load, prefetch likely next routes during idle time.
 * This makes navigation feel instant without blocking initial render.
 */

// Routes to prefetch based on current page (most likely next navigations)
const ADJACENCY_MAP: Record<string, string[]> = {
    '/': ['/nasze-centrum', '/zabiegi', '/galeria', '/kontakt'],
    '/nasze-centrum': ['/', '/zespol', '/zabiegi'],
    '/zespol': ['/nasze-centrum', '/zabiegi'],
    '/zabiegi': ['/cennik', '/rezerwacja', '/konsultacja'],
    '/dla-pacjentow': ['/zabiegi', '/cennik', '/rezerwacja'],
    '/cennik': ['/zabiegi', '/rezerwacja'],
    '/aktualnosci': ['/', '/nasze-centrum'],
    '/galeria': ['/', '/nasze-centrum'],
    '/kontakt': ['/', '/rezerwacja'],
    '/rezerwacja': ['/zabiegi', '/cennik'],
    '/konsultacja': ['/zabiegi', '/rezerwacja'],
};

// Route → lazy import mapping
const ROUTE_IMPORTS: Record<string, () => Promise<unknown>> = {
    '/': () => import('../app/[locale]/(marketing)/page'),
    '/nasze-centrum': () => import('../app/[locale]/(marketing)/nasze-centrum/page'),
    '/zespol': () => import('../app/[locale]/(marketing)/zespol/page'),
    '/zabiegi': () => import('../app/[locale]/(marketing)/zabiegi/page'),
    '/dla-pacjentow': () => import('../app/[locale]/(marketing)/dla-pacjentow/page'),
    '/cennik': () => import('../app/[locale]/(marketing)/cennik/page'),
    '/aktualnosci': () => import('../app/[locale]/(marketing)/aktualnosci/page'),
    '/galeria': () => import('../app/[locale]/(marketing)/galeria/page'),
    '/kontakt': () => import('../app/[locale]/(marketing)/kontakt/page'),
    '/rezerwacja': () => import('../app/[locale]/(marketing)/rezerwacja/page'),
    '/konsultacja': () => import('../app/[locale]/(marketing)/konsultacja/page'),
};

const prefetched = new Set<string>();

/**
 * Prefetch adjacent routes for the given current path.
 * Uses requestIdleCallback to avoid blocking the main thread.
 * 
 * @example
 * // Call after page load
 * useEffect(() => {
 *   prefetchAdjacentRoutes(location.pathname);
 * }, [location.pathname]);
 */
export function prefetchAdjacentRoutes(currentPath: string): void {
    const adjacent = ADJACENCY_MAP[currentPath];
    if (!adjacent) return;

    const idle = (window as any).requestIdleCallback || ((cb: () => void) => setTimeout(cb, 200));

    // Stagger prefetches to avoid network congestion
    adjacent.forEach((route, index) => {
        if (prefetched.has(route)) return;

        idle(() => {
            setTimeout(() => {
                const importer = ROUTE_IMPORTS[route];
                if (importer) {
                    prefetched.add(route);
                    importer().catch(() => {
                        prefetched.delete(route);
                    });
                }
            }, index * 500); // 500ms stagger between each prefetch
        });
    });
}

/**
 * Prefetch all public routes during idle time.
 * Call this after the app has fully loaded and is idle.
 * 
 * @example
 * // Call once after initial load completes
 * setTimeout(() => prefetchAllRoutes(), 5000);
 */
export function prefetchAllRoutes(): void {
    const idle = (window as any).requestIdleCallback || ((cb: () => void) => setTimeout(cb, 300));

    Object.entries(ROUTE_IMPORTS).forEach(([route, importer], index) => {
        if (prefetched.has(route)) return;

        idle(() => {
            setTimeout(() => {
                prefetched.add(route);
                importer().catch(() => {
                    prefetched.delete(route);
                });
            }, index * 300);
        });
    });
}
