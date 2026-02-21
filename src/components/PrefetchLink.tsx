/** NEXT.JS PREP: [Status: REPLACE]
 * Replace with next/link which auto-prefetches on viewport entry.
 * ACTION: Replace all <PrefetchLink to="..."> with <Link href="..."> from next/link.
 */
import { memo, useCallback, useRef, type ReactNode } from 'react';
import { Link, type LinkProps } from 'react-router-dom';

/**
 * Intent-based prefetching link component.
 * Triggers dynamic import of route chunks when user hovers or focuses,
 * making subsequent navigation feel instantaneous.
 *
 * Uses native requestIdleCallback with fallback.
 */

// Map route paths to their lazy import functions
const routeImportMap: Record<string, () => Promise<unknown>> = {
    '/': () => import('../pages/Home'),
    '/nasze-centrum': () => import('../pages/OurCenter'),
    '/zespol': () => import('../pages/Staff'),
    '/zabiegi': () => import('../pages/Procedures'),
    '/dla-pacjentow': () => import('../pages/ForPatients'),
    '/cennik': () => import('../pages/PriceList'),
    '/aktualnosci': () => import('../pages/NewsPage'),
    '/galeria': () => import('../pages/Gallery'),
    '/kontakt': () => import('../pages/Contact'),
    '/rezerwacja': () => import('../pages/Booking'),
    '/konsultacja': () => import('../pages/Consultation'),
    '/konsultacje': () => import('../pages/Consultation'),
    '/admin': () => import('../pages/admin/AdminDashboard'),
    '/admin/login': () => import('../pages/admin/AdminLogin'),
};

// Track which routes have already been prefetched
const prefetchedRoutes = new Set<string>();

const prefetchRoute = (to: string) => {
    const path = typeof to === 'string' ? to : '';
    if (prefetchedRoutes.has(path)) return;

    const importer = routeImportMap[path];
    if (!importer) return;

    prefetchedRoutes.add(path);

    // Use requestIdleCallback to avoid blocking interaction
    const idle =
        (window as unknown as { requestIdleCallback?: (cb: () => void) => void })
            .requestIdleCallback || ((cb: () => void) => setTimeout(cb, 100));
    idle(() => {
        importer().catch(() => {
            // Remove from set so it can retry later
            prefetchedRoutes.delete(path);
        });
    });
};

interface PrefetchLinkProps extends LinkProps {
    children: ReactNode;
    prefetchDelay?: number;
}

const PrefetchLink = memo<PrefetchLinkProps>(({ to, children, prefetchDelay = 65, ...rest }) => {
    const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    const handleMouseEnter = useCallback(() => {
        timerRef.current = setTimeout(() => {
            prefetchRoute(typeof to === 'string' ? to : '');
        }, prefetchDelay);
    }, [to, prefetchDelay]);

    const handleMouseLeave = useCallback(() => {
        if (timerRef.current) {
            clearTimeout(timerRef.current);
            timerRef.current = null;
        }
    }, []);

    const handleFocus = useCallback(() => {
        prefetchRoute(typeof to === 'string' ? to : '');
    }, [to]);

    return (
        <Link
            to={to}
            onMouseEnter={handleMouseEnter}
            onMouseLeave={handleMouseLeave}
            onFocus={handleFocus}
            {...rest}
        >
            {children}
        </Link>
    );
});

PrefetchLink.displayName = 'PrefetchLink';

export default PrefetchLink;
