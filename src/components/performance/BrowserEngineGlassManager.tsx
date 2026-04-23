'use client';

import { useEffect } from 'react';
import { detectBrowserEngine, getGlassEffectCaps } from '@/utils/browserDetection';

export function BrowserEngineGlassManager() {
    useEffect(() => {
        const apply = () => {
            const root = document.documentElement;
            const caps = getGlassEffectCaps();
            const engine = detectBrowserEngine();

            root.dataset.browserEngine = engine;
            root.style.setProperty('--amc-glass-max-blur', `${caps.maxBackdropBlurPx}px`);
            root.style.setProperty('--amc-glass-max-layers', `${caps.maxNestedBackdropLayers}`);
            root.style.setProperty(
                '--amc-glass-pseudo-fallback',
                caps.usePseudoLayerFallback ? '1' : '0'
            );
        };

        const win = window as Window & {
            requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
            cancelIdleCallback?: (id: number) => void;
        };

        if (typeof win.requestIdleCallback === 'function') {
            const id = win.requestIdleCallback(apply, { timeout: 500 });
            return () => win.cancelIdleCallback?.(id);
        }

        const id = window.setTimeout(apply, 200);
        return () => window.clearTimeout(id);
    }, []);

    return null;
}
