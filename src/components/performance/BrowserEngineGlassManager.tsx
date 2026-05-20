'use client';

import { useEffect, useRef } from 'react';
import { detectBrowserEngine, getGlassEffectCaps } from '@/utils/browserDetection';
import { startLongTaskObserver, type LongTaskSummary } from '@/lib/performance/longTaskObserver';
import { InteractionMonitor, type INPSnapshot } from '@/lib/performance/interactionMonitor';

// Degradation state management
let isDegraded = false;
let longTaskCount = 0;

function applyDegradation(level: 'light' | 'medium' | 'severe') {
    if (typeof document === 'undefined') return;

    const root = document.documentElement;
    isDegraded = true;

    switch (level) {
        case 'light':
            root.style.setProperty('--amc-glass-blur-intensity', '6px');
            root.classList.add('performance-degraded-light');
            break;
        case 'medium':
            root.style.setProperty('--amc-glass-blur-intensity', '4px');
            root.style.setProperty('--amc-glass-saturation', '0.8');
            root.classList.remove('performance-degraded-light');
            root.classList.add('performance-degraded');
            break;
        case 'severe':
            root.style.setProperty('--amc-glass-blur-intensity', '2px');
            root.style.setProperty('--amc-glass-saturation', '0.5');
            root.style.setProperty('--amc-animations-enabled', '0');
            root.classList.remove('performance-degraded-light');
            root.classList.add('performance-degraded', 'performance-degraded-severe');
            break;
    }
}

function removeDegradation() {
    if (typeof document === 'undefined' || !isDegraded) return;

    const root = document.documentElement;
    root.style.removeProperty('--amc-glass-blur-intensity');
    root.style.removeProperty('--amc-glass-saturation');
    root.style.removeProperty('--amc-animations-enabled');
    root.classList.remove(
        'performance-degraded',
        'performance-degraded-light',
        'performance-degraded-severe'
    );
    isDegraded = false;
    longTaskCount = 0;
}

export function BrowserEngineGlassManager() {
    const inpMonitorRef = useRef<InteractionMonitor | null>(null);
    const longTaskCleanupRef = useRef<(() => void) | null>(null);

    useEffect(() => {
        const root = document.documentElement;
        const caps = getGlassEffectCaps();
        const engine = detectBrowserEngine();

        // Set browser-specific caps
        root.dataset.browserEngine = engine;
        root.style.setProperty('--amc-glass-max-blur', `${caps.maxBackdropBlurPx}px`);
        root.style.setProperty('--amc-glass-max-layers', `${caps.maxNestedBackdropLayers}`);
        root.style.setProperty(
            '--amc-glass-pseudo-fallback',
            caps.usePseudoLayerFallback ? '1' : '0'
        );

        // Initialize INP monitoring with auto-degradation
        const inpMonitor = new InteractionMonitor({
            thresholdNeedsImprovementMs: 150, // AMC target
            thresholdPoorMs: 300,
            onDegradationChange: (snapshot: INPSnapshot) => {
                if (snapshot.rating === 'poor') {
                    applyDegradation('severe');
                } else if (snapshot.rating === 'needs-improvement') {
                    const severity = snapshot.inpMs / 300;
                    if (severity > 0.8) {
                        applyDegradation('medium');
                    } else if (severity > 0.6) {
                        applyDegradation('light');
                    }
                } else if (snapshot.rating === 'good' && isDegraded) {
                    // Consider restoring if performance sustained
                    if (longTaskCount === 0) {
                        removeDegradation();
                    }
                }

                // Log in development
                if (process.env.NODE_ENV === 'development') {
                    // eslint-disable-next-line no-console
                    console.log('[BrowserEngineGlassManager] INP:', snapshot.rating, snapshot.inpMs + 'ms');
                }
            },
        });
        inpMonitor.start();
        inpMonitorRef.current = inpMonitor;

        // Initialize long task monitoring
        longTaskCleanupRef.current = startLongTaskObserver({
            flushIntervalMs: 5000,
            onFlush: (summary: LongTaskSummary) => {
                longTaskCount = summary.count;

                if (summary.maxDurationMs > 200) {
                    applyDegradation('medium');
                }
                if (summary.maxDurationMs > 400) {
                    applyDegradation('severe');
                }

                // Log critical long tasks
                if (summary.maxDurationMs > 150 && process.env.NODE_ENV === 'development') {
                    // eslint-disable-next-line no-console
                    console.warn('[BrowserEngineGlassManager] Long task:', summary);
                }
            },
        });

        return () => {
            inpMonitor.dispose();
            longTaskCleanupRef.current?.();
        };
    }, []);

    return null;
}
