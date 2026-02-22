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
    '/konsultacje': () => import('../app/[locale]/(marketing)/konsultacje/page'),
    '/admin': () => import('./admin/AdminDashboard'),
    '/admin/login': () => import('./admin/AdminLogin'),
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
