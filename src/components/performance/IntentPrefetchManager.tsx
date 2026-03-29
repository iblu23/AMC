'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

const TARGET_PATHS = ['/konsultacja', '/services', '/contact'];

type PrefetchProfile = 'constrained' | 'standard' | 'aggressive';

function normalizePath(pathname: string): string {
    const clean = pathname.split('?')[0].split('#')[0];
    return clean.endsWith('/') && clean.length > 1 ? clean.slice(0, -1) : clean;
}

function getLocaleFromPath(pathname: string): string {
    const parts = pathname.split('/').filter(Boolean);
    const candidate = parts[0] ?? 'pl';
    return ['pl', 'en', 'de'].includes(candidate) ? candidate : 'pl';
}

function resolveClientProfile(): PrefetchProfile {
    if (typeof window === 'undefined' || typeof navigator === 'undefined') return 'standard';

    const nav = navigator as Navigator & {
        connection?: {
            saveData?: boolean;
            effectiveType?: string;
            downlink?: number;
        };
    };

    const connection = nav.connection;
    const saveData = Boolean(connection?.saveData);
    const effectiveType = connection?.effectiveType ?? '';
    const downlink = connection?.downlink ?? 0;

    if (saveData || effectiveType === '2g' || effectiveType === 'slow-2g') return 'constrained';
    if (effectiveType === '4g' && downlink >= 8) return 'aggressive';
    return 'standard';
}

function toLocalizedPath(pathname: string, locale: string): string {
    return `/${locale}${pathname}`;
}

export function IntentPrefetchManager() {
    const router = useRouter();

    useEffect(() => {
        if (typeof window === 'undefined') return;

        const profile = resolveClientProfile();
        const locale = getLocaleFromPath(window.location.pathname);
        const localizedTargets = TARGET_PATHS.map((path) => toLocalizedPath(path, locale));

        // Always warm booking route in premium contexts after idle.
        if (profile !== 'constrained') {
            const kickoff = () => {
                for (const target of localizedTargets) {
                    router.prefetch(target);
                }
            };

            if ('requestIdleCallback' in window) {
                window.requestIdleCallback(kickoff, { timeout: 2500 });
            } else {
                globalThis.setTimeout(kickoff, 1200);
            }
        }

        const prefetchPath = (href: string) => {
            const normalized = normalizePath(href);
            const shouldPrefetch = localizedTargets.some(
                (target) => normalizePath(target) === normalized
            );
            if (shouldPrefetch) {
                router.prefetch(normalized);
            }
        };

        const onIntent = (event: Event) => {
            const target = event.target as HTMLElement | null;
            if (!target) return;

            const link = target.closest('a[href]') as HTMLAnchorElement | null;
            if (!link) return;

            try {
                const url = new URL(link.href, window.location.origin);
                if (url.origin !== window.location.origin) return;
                prefetchPath(url.pathname);
            } catch {
                // Ignore malformed link href values.
            }
        };

        const onTouch = (event: TouchEvent) => {
            if (profile === 'constrained') return;
            onIntent(event);
        };

        document.addEventListener('pointerenter', onIntent, true);
        document.addEventListener('focusin', onIntent, true);
        document.addEventListener('touchstart', onTouch, { passive: true, capture: true });

        return () => {
            document.removeEventListener('pointerenter', onIntent, true);
            document.removeEventListener('focusin', onIntent, true);
            document.removeEventListener('touchstart', onTouch, true);
        };
    }, [router]);

    return null;
}
