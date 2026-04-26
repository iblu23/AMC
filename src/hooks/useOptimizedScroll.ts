import { useEffect, useState } from 'react';

/**
 * Optimized scroll hook with requestAnimationFrame throttling
 * for better performance across all browsers
 */
export const useOptimizedScroll = (threshold = 20) => {
    const [scrolled, setScrolled] = useState(false);

    useEffect(() => {
        const win = window as Window & {
            requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
            cancelIdleCallback?: (id: number) => void;
        };

        let ticking = false;
        let idleId: number | undefined;
        let timeoutId: number | undefined;
        let listening = false;
        let lastValue = false;

        const handleScroll = () => {
            if (!ticking) {
                window.requestAnimationFrame(() => {
                    const nextValue = window.scrollY > threshold;
                    if (nextValue !== lastValue) {
                        lastValue = nextValue;
                        setScrolled(nextValue);
                    }
                    ticking = false;
                });
                ticking = true;
            }
        };

        const mountListener = () => {
            if (listening) return;
            listening = true;
            lastValue = window.scrollY > threshold;
            if (lastValue) setScrolled(true);
            // Add passive listener for better scroll performance
            window.addEventListener('scroll', handleScroll, { passive: true });
        };

        if (typeof win.requestIdleCallback === 'function') {
            idleId = win.requestIdleCallback(mountListener, { timeout: 1800 });
        } else {
            timeoutId = window.setTimeout(mountListener, 1200);
        }

        return () => {
            if (typeof idleId === 'number' && typeof win.cancelIdleCallback === 'function') {
                win.cancelIdleCallback(idleId);
            }
            if (typeof timeoutId === 'number') {
                window.clearTimeout(timeoutId);
            }
            if (listening) {
                window.removeEventListener('scroll', handleScroll);
            }
        };
    }, [threshold]);

    return scrolled;
};
