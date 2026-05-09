'use client';

import { useLayoutEffect } from 'react';
import { detectBrowserEngine, getGlassEffectCaps } from '@/utils/browserDetection';

export function BrowserEngineGlassManager() {
    useLayoutEffect(() => {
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
    }, []);

    return null;
}
