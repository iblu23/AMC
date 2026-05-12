'use client';

import { useEffect, useRef } from 'react';
import { usePathname, useRouter } from 'next/navigation';

const LOCALES = ['pl', 'en', 'de'] as const;
/** Raised from 12 to accommodate idle nav prefetches (9) + intent prefetches */
const MAX_PREFETCHES = 24;

/**
 * Primary nav paths — kept in sync with LandingHeaderServer.tsx NAV_ITEM_HREFS
 * and the CTA href. Prefetched eagerly during idle time so navigation feels
 * near-instantaneous regardless of where the user enters the site.
 */
const PRIMARY_NAV_PATHS = [
    '/nasze-centrum',
    '/zespol',
    '/zabiegi',
    '/dla-pacjentow',
    '/cennik',
    '/aktualnosci',
    '/galeria',
    '/kontakt',
    '/konsultacje',
] as const;

/**
 * Idle prefetch delay: intentionally after the 2.5 s LCP budget window so
 * hero / above-fold resources are not displaced from bandwidth.
 */
const IDLE_PREFETCH_DELAY_MS = 2800;

function normalize(path: string): string {
    const clean = path.split('?')[0].split('#')[0];
    return clean.endsWith('/') && clean.length > 1 ? clean.slice(0, -1) : clean;
}

function getLocale(pathname: string): string {
    const firstPart = pathname.split('/').filter(Boolean)[0] || 'pl';
    return (LOCALES as readonly string[]).includes(firstPart) ? firstPart : 'pl';
}

function isConstrainedNetwork(): boolean {
    const connection = (
        navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }
    ).connection;
    if (!connection) return false;
    return (
        Boolean(connection.saveData) ||
        connection.effectiveType === '2g' ||
        connection.effectiveType === 'slow-2g'
    );
}

function isPrefetchablePath(pathname: string): boolean {
    if (!pathname || pathname === '/') return false;
    if (
        pathname.startsWith('/api') ||
        pathname.startsWith('/_next') ||
        pathname.startsWith('/_vercel')
    )
        return false;
    if (/\.[a-z0-9]+$/i.test(pathname)) return false;
    return true;
}

export function IntentPrefetchManager() {
    const router = useRouter();
    const pathname = usePathname();
    const prefetchedRef = useRef(new Set<string>());

    /** Intent-driven prefetch (hover / focus / touch) */
    useEffect(() => {
        if (typeof window === 'undefined') return;
        if (isConstrainedNetwork()) return;

        const prefetched = prefetchedRef.current;

        const addPrefetch = (rawPathname: string) => {
            if (prefetched.size >= MAX_PREFETCHES) return;

            const normalizedPath = normalize(rawPathname);
            if (!isPrefetchablePath(normalizedPath)) return;
            if (prefetched.has(normalizedPath)) return;

            prefetched.add(normalizedPath);
            try {
                router.prefetch(normalizedPath);
            } catch {
                /* best-effort */
            }
        };

        const onIntent = (event: Event) => {
            const target = event.target;
            if (!(target instanceof Element)) return;

            const anchor = target.closest('a[href]') as HTMLAnchorElement | null;
            if (!anchor) return;

            try {
                const url = new URL(anchor.href, window.location.origin);
                if (url.origin !== window.location.origin) return;

                const locale = getLocale(window.location.pathname);
                const targetPath = normalize(url.pathname);
                const localizedPrefix = '/' + locale + '/';
                if (!targetPath.startsWith(localizedPrefix) && targetPath !== '/' + locale) return;

                addPrefetch(targetPath);
            } catch {
                /* Ignore malformed URL values from third-party injected links. */
            }
        };

        document.addEventListener('pointerenter', onIntent, true);
        document.addEventListener('focusin', onIntent, true);
        document.addEventListener('touchstart', onIntent, { passive: true, capture: true });

        return () => {
            document.removeEventListener('pointerenter', onIntent, true);
            document.removeEventListener('focusin', onIntent, true);
            document.removeEventListener('touchstart', onIntent, true);
        };
    }, [router]);

    /**
     * Idle-time prefetch of all 9 primary nav routes.
     *
     * Fires after IDLE_PREFETCH_DELAY_MS via requestIdleCallback (with a
     * setTimeout fallback), ensuring LCP resources are never displaced.
     * This makes every primary nav destination available from the RSC payload
     * cache before the user ever hovers a link.
     */
    useEffect(() => {
        if (typeof window === 'undefined') return;
        if (isConstrainedNetwork()) return;

        const prefetched = prefetchedRef.current;
        const locale = getLocale(pathname ?? '/');

        const scheduleNavPrefetch = () => {
            for (const navPath of PRIMARY_NAV_PATHS) {
                if (prefetched.size >= MAX_PREFETCHES) break;
                const localizedPath = `/${locale}${navPath}`;
                if (prefetched.has(localizedPath)) continue;
                prefetched.add(localizedPath);
                try {
                    router.prefetch(localizedPath);
                } catch {
                    /* best-effort */
                }
            }
        };

        type RIC = typeof globalThis extends { requestIdleCallback: infer F } ? F : never;
        const ric = (
            typeof requestIdleCallback !== 'undefined' ? requestIdleCallback : null
        ) as RIC | null;

        if (ric) {
            const idleId = (ric as (cb: () => void, opts: { timeout: number }) => number)(
                scheduleNavPrefetch,
                { timeout: IDLE_PREFETCH_DELAY_MS + 2000 }
            );
            const guardId = setTimeout(scheduleNavPrefetch, IDLE_PREFETCH_DELAY_MS);
            return () => {
                cancelIdleCallback(idleId);
                clearTimeout(guardId);
            };
        }

        const fallbackId = setTimeout(scheduleNavPrefetch, IDLE_PREFETCH_DELAY_MS);
        return () => clearTimeout(fallbackId);
    }, [pathname, router]);

    return null;
}
