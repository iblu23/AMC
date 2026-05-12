'use client';

import { useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';

const LOCALES = ['pl', 'en', 'de'] as const;
const MAX_PREFETCHES = 12;

function normalize(path: string): string {
    const clean = path.split('?')[0].split('#')[0];
    return clean.endsWith('/') && clean.length > 1 ? clean.slice(0, -1) : clean;
}

function getLocale(pathname: string): string {
    const firstPart = pathname.split('/').filter(Boolean)[0] || 'pl';
    return (LOCALES as readonly string[]).includes(firstPart) ? firstPart : 'pl';
}

function isConstrainedNetwork(): boolean {
    const connection = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
    if (!connection) return false;
    return Boolean(connection.saveData) || connection.effectiveType === '2g' || connection.effectiveType === 'slow-2g';
}

function isPrefetchablePath(pathname: string): boolean {
    if (!pathname || pathname === '/') return false;
    if (pathname.startsWith('/api') || pathname.startsWith('/_next') || pathname.startsWith('/_vercel')) return false;
    if (/\.[a-z0-9]+$/i.test(pathname)) return false;
    return true;
}

export function IntentPrefetchManager() {
    const router = useRouter();
    const prefetchedRef = useRef(new Set<string>());

    useEffect(() => {
        if (typeof window === 'undefined') return;
        if (isConstrainedNetwork()) return;

        const prefetched = prefetchedRef.current;

        const addPrefetch = (pathname: string) => {
            if (prefetched.size >= MAX_PREFETCHES) return;

            const normalizedPath = normalize(pathname);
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

    return null;
}
