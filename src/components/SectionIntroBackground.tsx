'use client';

import dynamic from 'next/dynamic';
import { useSectionBackground } from '../hooks/useSectionBackground';
import Image from 'next/image';
import { useEffect, useMemo, useRef, useState } from 'react';

interface SectionIntroBackgroundProps {
    pageKey: string;
    initialBackgroundUrl?: string | null;
}

const CennikIntroScene = dynamic(
    () => import('@/features/three-d/components/CennikIntroScene'),
    { ssr: false, loading: () => null }
);

type WindowWithIdleCallback = Window & {
    requestIdleCallback?: (callback: () => void, options?: { timeout: number }) => number;
    cancelIdleCallback?: (id: number) => void;
};

function useDeferredCennikScene(enabled: boolean) {
    const containerRef = useRef<HTMLDivElement>(null);
    const [shouldRenderScene, setShouldRenderScene] = useState(false);

    useEffect(() => {
        if (!enabled || shouldRenderScene) return;

        const container = containerRef.current;
        if (!container || typeof window === 'undefined') return;

        let idleId: number | undefined;
        let timeoutId: ReturnType<typeof globalThis.setTimeout> | undefined;
        const win = window as WindowWithIdleCallback;

        const renderWhenIdle = () => {
            if (win.requestIdleCallback) {
                idleId = win.requestIdleCallback(() => setShouldRenderScene(true), {
                    timeout: 1800,
                });
                return;
            }

            timeoutId = globalThis.setTimeout(() => setShouldRenderScene(true), 150);
        };

        const observer = new IntersectionObserver(
            ([entry]) => {
                if (!entry?.isIntersecting) return;
                observer.disconnect();
                renderWhenIdle();
            },
            {
                rootMargin: '360px 0px',
                threshold: 0.01,
            }
        );

        observer.observe(container);

        return () => {
            observer.disconnect();
            if (typeof idleId === 'number' && win.cancelIdleCallback) {
                win.cancelIdleCallback(idleId);
            }
            if (timeoutId) {
                globalThis.clearTimeout(timeoutId);
            }
        };
    }, [enabled, shouldRenderScene]);

    return { containerRef, shouldRenderScene };
}

/**
 * Hosts whose responses are eligible for `/_next/image` optimization,
 * mirroring the production allowlist in `next.config.ts` (`images.remotePatterns`
 * and `images.localPatterns`). Only when the resolved background URL points at
 * one of these hosts can we safely drop `unoptimized` — otherwise we keep the
 * raw passthrough so admin-uploaded backgrounds on a non-allowlisted host
 * still render instead of throwing a 400 from the optimizer.
 *
 * Order: more-specific patterns first.
 */
const OPTIMIZABLE_REMOTE_HOST_SUFFIXES = [
    '.r2.dev',
    '.r2.cloudflarestorage.com',
    '.public.blob.vercel-storage.com',
    'artmedicalcenter.com',
    '.artmedicalcenter.com',
    'cdn.artmedicalcenter.com',
];

function canOptimizeBackgroundUrl(url: string): boolean {
    // Same-origin / relative URLs map to the project's `localPatterns`
    // (`/uploads/**`, `/images/**`, `/media/**`, `/Gallery/**`, top-level
    // image extensions) — all of those are optimizable through `/_next/image`.
    if (!/^https?:\/\//i.test(url)) return true;

    try {
        const { hostname } = new URL(url);
        return OPTIMIZABLE_REMOTE_HOST_SUFFIXES.some(
            (suffix) => hostname === suffix || hostname.endsWith(suffix)
        );
    } catch {
        return false;
    }
}

const SectionIntroBackground = ({ pageKey, initialBackgroundUrl }: SectionIntroBackgroundProps) => {
    // Pass the SSR-resolved URL into the hook so it short-circuits its own
    // client `fetch` when the server already provided the background.
    const { backgroundUrl } = useSectionBackground(pageKey, { initialBackgroundUrl });
    const resolvedBackgroundUrl = backgroundUrl;
    const renderCennik3D = pageKey === 'price-list';
    const { containerRef, shouldRenderScene } = useDeferredCennikScene(
        renderCennik3D && Boolean(resolvedBackgroundUrl)
    );

    // Decide image optimization at render time so admin-uploaded backgrounds
    // on hosts outside the configured allowlist still render via passthrough.
    // For all configured CDN hosts we let `next/image` emit AVIF/WebP via
    // `/_next/image`, which materially cuts bytes for the LCP hero.
    const shouldOptimize = useMemo(
        () => (resolvedBackgroundUrl ? canOptimizeBackgroundUrl(resolvedBackgroundUrl) : false),
        [resolvedBackgroundUrl]
    );

    if (!resolvedBackgroundUrl) return null;

    return (
        <div
            ref={containerRef}
            className="absolute top-0 left-0 w-full h-full rounded-[1.25rem] overflow-hidden opacity-95"
        >
            <Image
                src={resolvedBackgroundUrl}
                alt=""
                className="w-full h-full object-cover object-center"
                fill
                sizes="100vw"
                quality={75}
                unoptimized={!shouldOptimize}
            />
            {renderCennik3D && shouldRenderScene && <CennikIntroScene />}
        </div>
    );
};

export default SectionIntroBackground;
