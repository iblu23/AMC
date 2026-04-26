'use client';

import dynamic from 'next/dynamic';
import { useSectionBackground } from '../hooks/useSectionBackground';
import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';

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

const SectionIntroBackground = ({ pageKey, initialBackgroundUrl }: SectionIntroBackgroundProps) => {
    const { backgroundUrl } = useSectionBackground(pageKey);
    const resolvedBackgroundUrl = initialBackgroundUrl ?? backgroundUrl;
    const renderCennik3D = pageKey === 'price-list';
    const { containerRef, shouldRenderScene } = useDeferredCennikScene(
        renderCennik3D && Boolean(resolvedBackgroundUrl)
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
                unoptimized
            />
            {renderCennik3D && shouldRenderScene && <CennikIntroScene />}
        </div>
    );
};

export default SectionIntroBackground;
