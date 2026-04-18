'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { getBrowserInfo, detectBrowserEngine, BREAKPOINTS } from '@/utils/browserDetection';
import { LuxuryRumMonitor } from '@/lib/performance/luxuryRum';

type TrackFn = (event: string, properties?: Record<string, string | number | boolean>) => void;

function getDeviceSegment(): 'iphone' | 'tablet' | 'android-flagship' | 'android-mid' | 'desktop' {
    if (typeof window === 'undefined') return 'desktop';

    const browser = getBrowserInfo();
    const width = window.innerWidth;
    const dpr = window.devicePixelRatio || 1;

    if (browser.isIOS && width <= BREAKPOINTS.MD) return 'iphone';
    if (
        browser.isTablet ||
        browser.isIPad ||
        (width >= BREAKPOINTS.MD && width <= BREAKPOINTS.LG)
    ) {
        return 'tablet';
    }
    if (browser.isAndroid && dpr >= 2 && width >= BREAKPOINTS.MD) return 'android-flagship';
    if (browser.isAndroid) return 'android-mid';

    return 'desktop';
}

function getRouteSegment(pathname: string): string {
    if (!pathname || pathname === '/') return 'home';

    if (pathname.includes('/konsultacja') || pathname.includes('/consultation')) return 'booking';
    if (pathname.includes('/services') || pathname.includes('/zabiegi')) return 'services';
    if (pathname.includes('/contact') || pathname.includes('/kontakt')) return 'contact';
    return 'other';
}

export function VercelSegmentedPerf() {
    const pathname = usePathname() || '/';

    useEffect(() => {
        let disposed = false;
        let reportCounter = 0;
        let lastRumEmitAt = 0;
        const rum = new LuxuryRumMonitor();
        let unsubscribeRum: (() => void) | null = null;

        const emit = async () => {
            try {
                const analytics = await import('@vercel/analytics');
                const track = (analytics as { track?: TrackFn }).track;
                if (!track || disposed) return;

                const browser = getBrowserInfo();
                track('amc_perf_segment', {
                    route: pathname,
                    routeSegment: getRouteSegment(pathname),
                    browserEngine: detectBrowserEngine(),
                    browserName: browser.isChrome
                        ? 'chrome'
                        : browser.isSafari
                          ? 'safari'
                          : browser.isFirefox
                            ? 'firefox'
                            : browser.isEdge
                              ? 'edge'
                              : browser.isBrave
                                ? 'brave'
                                : browser.isOpera
                                  ? 'opera'
                                  : 'unknown',
                    deviceSegment: getDeviceSegment(),
                });

                unsubscribeRum = rum.subscribe((snapshot) => {
                    if (disposed) return;
                    reportCounter += 1;
                    const now = Date.now();
                    const minIntervalMs = snapshot.thermalDownshift ? 1200 : 3000;
                    const sampledFrame = reportCounter % 180 === 0;

                    if (!sampledFrame && !snapshot.thermalDownshift) {
                        return;
                    }

                    if (now - lastRumEmitAt < minIntervalMs) {
                        return;
                    }

                    lastRumEmitAt = now;

                    track('amc_luxury_rum', {
                        route: pathname,
                        routeSegment: getRouteSegment(pathname),
                        browserEngine: detectBrowserEngine(),
                        deviceSegment: getDeviceSegment(),
                        fps: snapshot.fps,
                        scrollFps: snapshot.scrollFps,
                        thermalDownshift: snapshot.thermalDownshift,
                        interactionsInWindow: snapshot.interactionsInWindow,
                        luxuryScore: snapshot.luxuryScore,
                    });
                });

                rum.start();
            } catch {
                // Analytics package may be blocked by consent or ad blockers.
            }
        };

        void emit();

        return () => {
            disposed = true;
            if (unsubscribeRum) {
                unsubscribeRum();
            }
            rum.stop();
        };
    }, [pathname]);

    return null;
}
