'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import {
    scheduleIdleTask,
    scheduleOnFirstInteraction,
    waitForFirstContentfulPaint,
} from '@/lib/analytics/runtime';
import { emitAnalyticsQaEvent } from '@/lib/analytics/qa';
import { startLongTaskObserver } from '@/lib/performance/longTaskObserver';
import { reportEvent } from '@/lib/observability';

type AnalyticsTrackerProps = {
    cspNonce?: string;
    gaMeasurementId?: string;
    routeGroup: 'marketing' | 'booking';
};

declare global {
    interface Window {
        __amcPartytownExperiment?: boolean;
    }
}

const GTAG_LOADED_ATTR = 'data-amc-gtag-loaded';
const GTAG_PROXY_PATH = '/third-party/gtag/js';

const VISITOR_ID_KEY = 'amc:visitor:id';
const SESSION_ID_KEY = 'amc:visit:session-id';
const TRACKED_PAGES_KEY = 'amc:visit:tracked-pages';
const LANDING_PAGE_KEY = 'amc:visit:landing-page';
const ATTRIBUTION_KEY = 'amc:visit:attribution';

type NavigatorConnection = {
    effectiveType?: string;
    rtt?: number;
    downlink?: number;
};

type StoredAttribution = {
    utmSource?: string;
    utmMedium?: string;
    utmCampaign?: string;
    utmTerm?: string | null;
    utmContent?: string | null;
    referrerDomain?: string;
};

function shouldTrackVisit(pathname: string): boolean {
    if (!pathname || !pathname.startsWith('/')) return false;
    if (pathname.startsWith('/api') || pathname.startsWith('/_next')) return false;
    return !/^\/(pl|en|de)?\/?admin(\/|$)/.test(pathname);
}

function isCriticalRoute(pathname: string): boolean {
    const CRITICAL_ROUTE_ALLOWLIST = new Set([
        '/',
        '/pl',
        '/en',
        '/de',
        '/cennik',
        '/pl/cennik',
        '/en/cennik',
        '/de/cennik',
    ]);
    return CRITICAL_ROUTE_ALLOWLIST.has(pathname);
}

function isCennikRoute(pathname: string): boolean {
    return /^\/(pl|en|de)?\/?cennik(\/|$)/.test(pathname);
}

export function AnalyticsTracker({ cspNonce, gaMeasurementId, routeGroup }: AnalyticsTrackerProps) {
    const pathname = usePathname();
    const [hasFirstInteraction, setHasFirstInteraction] = useState(false);
    const [hasFirstContentfulPaint, setHasFirstContentfulPaint] = useState(false);
    const [hasCennikVerifiedInteraction, setHasCennikVerifiedInteraction] = useState(false);

    const stableClientContextRef = useRef<{
        browser: string;
        operatingSystem: string;
        language: string | null;
        timezone: string | null;
        platform: string | null;
        hardwareConcurrency: number | null;
        deviceMemoryGb: number | null;
        countryHint: string | null;
    } | null>(null);

    const pagePath = useMemo(() => pathname, [pathname]);

    const getExecutionMode = () => {
        if (typeof window === 'undefined') {
            return 'main-thread';
        }

        return window.__amcPartytownExperiment ? 'worker-experiment' : 'main-thread';
    };

    const readStoredAttribution = (): StoredAttribution | null => {
        if (typeof window === 'undefined') return null;
        const existingRaw = window.sessionStorage.getItem(ATTRIBUTION_KEY);
        if (!existingRaw) return null;

        try {
            return JSON.parse(existingRaw) as StoredAttribution;
        } catch {
            return null;
        }
    };

    const getOrCreateVisitorId = () => {
        if (typeof window === 'undefined') return 'server';
        const existing = window.localStorage.getItem(VISITOR_ID_KEY);
        if (existing) return existing;
        const generated = `${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
        window.localStorage.setItem(VISITOR_ID_KEY, generated);
        return generated;
    };

    const getOrCreateSessionId = () => {
        if (typeof window === 'undefined') return 'server-session';
        const existing = window.sessionStorage.getItem(SESSION_ID_KEY);
        if (existing) return existing;
        const generated = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
        window.sessionStorage.setItem(SESSION_ID_KEY, generated);
        return generated;
    };

    const classifyTrafficSource = () => {
        if (typeof window === 'undefined') return 'direct';
        const referrer = document.referrer;
        const params = new URLSearchParams(window.location.search);
        const utmMedium = params.get('utm_medium')?.toLowerCase() ?? '';
        const gclid = params.get('gclid');

        if (utmMedium.includes('paid') || utmMedium.includes('cpc') || gclid) {
            return 'paid';
        }

        if (!referrer) return 'direct';

        const source = referrer.toLowerCase();
        if (
            source.includes('google.') ||
            source.includes('bing.') ||
            source.includes('duckduckgo.')
        ) {
            return 'organic';
        }

        if (
            source.includes('facebook.') ||
            source.includes('instagram.') ||
            source.includes('linkedin.') ||
            source.includes('x.com')
        ) {
            return 'social';
        }

        return 'referral';
    };

    const deriveMediumFromSource = (source: string): string => {
        switch (source) {
            case 'organic':
                return 'organic';
            case 'social':
                return 'social';
            case 'referral':
                return 'referral';
            case 'paid':
                return 'cpc';
            default:
                return '(none)';
        }
    };

    const getAttributionParams = () => {
        if (typeof window === 'undefined') {
            return {
                utmSource: 'direct',
                utmMedium: '(none)',
                utmCampaign: '(none)',
                utmTerm: null,
                utmContent: null,
            };
        }

        const params = new URLSearchParams(window.location.search);
        const existing = readStoredAttribution();
        const trafficSource = classifyTrafficSource();

        const resolved = {
            utmSource: params.get('utm_source') || existing?.utmSource || 'direct',
            utmMedium:
                params.get('utm_medium') ||
                existing?.utmMedium ||
                deriveMediumFromSource(trafficSource),
            utmCampaign: params.get('utm_campaign') || existing?.utmCampaign || '(none)',
            utmTerm: params.get('utm_term') || existing?.utmTerm || null,
            utmContent: params.get('utm_content') || existing?.utmContent || null,
        };

        window.sessionStorage.setItem(ATTRIBUTION_KEY, JSON.stringify(resolved));

        return resolved;
    };

    const getReferrerDomain = () => {
        if (typeof document === 'undefined' || !document.referrer) {
            return readStoredAttribution()?.referrerDomain || 'direct';
        }

        try {
            return new URL(document.referrer).hostname || 'direct';
        } catch {
            return readStoredAttribution()?.referrerDomain || 'direct';
        }
    };

    const getOrCreateLandingPath = () => {
        if (typeof window === 'undefined') return '/';
        const existing = window.sessionStorage.getItem(LANDING_PAGE_KEY);
        if (existing) return existing;
        const current = `${window.location.pathname}${window.location.search || ''}`;
        window.sessionStorage.setItem(LANDING_PAGE_KEY, current);
        return current;
    };

    const getDeviceType = () => {
        if (typeof window === 'undefined') return 'desktop';
        const width = window.innerWidth;
        if (width < 768) return 'mobile';
        if (width < 1024) return 'tablet';
        return 'desktop';
    };

    const getBrowser = () => {
        if (typeof navigator === 'undefined') return 'Unknown';
        const userAgent = navigator.userAgent;
        if (userAgent.includes('Edg/')) return 'Edge';
        if (userAgent.includes('Firefox/')) return 'Firefox';
        if (userAgent.includes('Safari/') && !userAgent.includes('Chrome/')) return 'Safari';
        if (userAgent.includes('Chrome/')) return 'Chrome';
        if (userAgent.includes('OPR/')) return 'Opera';
        return 'Other';
    };

    const getOperatingSystem = () => {
        if (typeof navigator === 'undefined') return 'Unknown';
        const userAgent = navigator.userAgent;
        if (userAgent.includes('Windows')) return 'Windows';
        if (userAgent.includes('Mac OS X')) return 'macOS';
        if (userAgent.includes('Android')) return 'Android';
        if (userAgent.includes('iPhone') || userAgent.includes('iPad')) return 'iOS';
        if (userAgent.includes('Linux')) return 'Linux';
        return 'Other';
    };

    const getNetworkDetails = () => {
        if (typeof navigator === 'undefined') {
            return {
                effectiveType: null,
                rttMs: null,
                downlinkKbps: null,
            };
        }

        const nav = navigator as Navigator & { connection?: NavigatorConnection };
        const connection = nav.connection;

        return {
            effectiveType: connection?.effectiveType ?? null,
            rttMs: typeof connection?.rtt === 'number' ? Math.round(connection.rtt) : null,
            downlinkKbps:
                typeof connection?.downlink === 'number'
                    ? Math.round(connection.downlink * 1000)
                    : null,
        };
    };

    const isConversionPath = (path: string) => {
        return /\/kontakt|\/contact|\/konsultacja|\/consultation|\/book|\/booking/i.test(path);
    };

    const getCountryHintFromTimezone = (): string | null => {
        try {
            const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
            if (!tz) return null;
            const tzCountryMap: Record<string, string> = {
                'Europe/Warsaw': 'PL',
                'Europe/Berlin': 'DE',
                'Europe/Vienna': 'AT',
                'Europe/Zurich': 'CH',
                'Europe/London': 'GB',
                'Europe/Paris': 'FR',
                'Europe/Prague': 'CZ',
                'Europe/Amsterdam': 'NL',
                'Europe/Brussels': 'BE',
                'Europe/Rome': 'IT',
                'Europe/Madrid': 'ES',
                'Europe/Stockholm': 'SE',
                'Europe/Oslo': 'NO',
                'Europe/Copenhagen': 'DK',
                'Europe/Helsinki': 'FI',
                'America/New_York': 'US',
                'America/Chicago': 'US',
                'America/Denver': 'US',
                'America/Los_Angeles': 'US',
            };
            return tzCountryMap[tz] ?? null;
        } catch {
            return null;
        }
    };

    const getStableClientContext = () => {
        if (stableClientContextRef.current) {
            return stableClientContextRef.current;
        }

        const context = {
            browser: getBrowser(),
            operatingSystem: getOperatingSystem(),
            language: typeof navigator === 'undefined' ? null : navigator.language || null,
            timezone:
                typeof Intl === 'undefined'
                    ? null
                    : Intl.DateTimeFormat().resolvedOptions().timeZone || null,
            platform: typeof navigator === 'undefined' ? null : navigator.platform || null,
            hardwareConcurrency:
                typeof navigator === 'undefined' ? null : navigator.hardwareConcurrency || null,
            deviceMemoryGb:
                typeof navigator !== 'undefined' &&
                typeof (navigator as Navigator & { deviceMemory?: number }).deviceMemory ===
                    'number'
                    ? Math.round(
                          (navigator as Navigator & { deviceMemory?: number }).deviceMemory || 0
                      )
                    : null,
            countryHint: getCountryHintFromTimezone(),
        };

        stableClientContextRef.current = context;
        return context;
    };

    useEffect(() => {
        return scheduleOnFirstInteraction(() => setHasFirstInteraction(true), {
            requireInteraction: true,
            events: ['pointerdown', 'keydown', 'touchstart', 'click'],
        });
    }, []);

    useEffect(() => {
        if (typeof window === 'undefined' || !pagePath || !isCennikRoute(pagePath)) {
            setHasCennikVerifiedInteraction(false);
            return;
        }

        const verifyInteraction = (event: Event) => {
            const trustedEvent = event as Event & { isTrusted?: boolean };
            if (trustedEvent.isTrusted === false) {
                return;
            }

            setHasCennikVerifiedInteraction(true);
            detachListeners();
        };

        const interactionEvents: Array<keyof WindowEventMap> = [
            'pointerdown',
            'click',
            'keydown',
            'touchstart',
        ];

        const detachListeners = () => {
            for (const eventName of interactionEvents) {
                window.removeEventListener(eventName, verifyInteraction, true);
            }
        };

        for (const eventName of interactionEvents) {
            window.addEventListener(eventName, verifyInteraction, {
                capture: true,
                passive: true,
            });
        }

        return () => {
            detachListeners();
        };
    }, [pagePath, routeGroup]);

    useEffect(() => {
        let cancelled = false;

        void waitForFirstContentfulPaint().then(() => {
            if (!cancelled) {
                setHasFirstContentfulPaint(true);
            }
        });

        return () => {
            cancelled = true;
        };
    }, []);

    // ---------------------------------------------------------------------------
    // Deferred Google Tag Manager loader.
    // ---------------------------------------------------------------------------
    useEffect(() => {
        if (typeof window === 'undefined' || typeof document === 'undefined') {
            return;
        }

        if (!gaMeasurementId || !hasFirstInteraction || !hasFirstContentfulPaint) {
            return;
        }

        const existing = document.querySelector<HTMLScriptElement>(
            `script[${GTAG_LOADED_ATTR}="true"]`
        );
        if (existing) {
            return;
        }

        if (pagePath && isCennikRoute(pagePath) && !hasCennikVerifiedInteraction) {
            return;
        }

        let cancelled = false;
        const cancelIdle = scheduleIdleTask(
            () => {
                if (cancelled) return;
                if (document.querySelector(`script[${GTAG_LOADED_ATTR}="true"]`)) return;

                const workerMode = window.__amcPartytownExperiment === true;
                const script = document.createElement('script');
                script.async = true;
                if (workerMode) {
                    script.type = 'text/partytown';
                }
                if (cspNonce) {
                    script.setAttribute('nonce', cspNonce);
                }
                script.setAttribute(GTAG_LOADED_ATTR, 'true');
                script.setAttribute('data-gtag-id', gaMeasurementId);
                script.src = `${GTAG_PROXY_PATH}?id=${encodeURIComponent(gaMeasurementId)}`;

                script.addEventListener(
                    'load',
                    () => {
                        if (typeof window.gtag !== 'function') return;

                        window.gtag('config', gaMeasurementId, {
                            send_page_view: false,
                            transport_type: 'beacon',
                        });

                        emitAnalyticsQaEvent({
                            routePath: pagePath || '/',
                            routeGroup,
                            stage: 'vendor_init',
                            provider: 'googletagmanager',
                            details: {
                                executionMode: getExecutionMode(),
                                cennikRoute: pagePath ? isCennikRoute(pagePath) : false,
                                loaderSource: 'deferred-consent-gated',
                                proxyOrigin: 'same-origin',
                            },
                        });
                    },
                    { once: true }
                );

                document.head.appendChild(script);
            },
            isCriticalRoute(pagePath || '/') ? 2800 : 2000
        );

        return () => {
            cancelled = true;
            cancelIdle();
        };
    }, [
        cspNonce,
        gaMeasurementId,
        hasFirstInteraction,
        hasFirstContentfulPaint,
        hasCennikVerifiedInteraction,
        pagePath,
        routeGroup,
    ]);

    useEffect(() => {
        if (!pagePath || typeof window === 'undefined') {
            return;
        }

        const fullPath = `${pagePath}${window.location.search || ''}`;

        if (window.gtag && gaMeasurementId) {
            window.gtag('event', 'page_view', {
                page_path: fullPath,
                page_location: window.location.href,
                page_title: document.title,
            });
        }

        if (!shouldTrackVisit(pagePath)) {
            return;
        }

        const trackedPagesRaw = window.sessionStorage.getItem(TRACKED_PAGES_KEY);
        const trackedPages = trackedPagesRaw
            ? new Set(JSON.parse(trackedPagesRaw) as string[])
            : new Set<string>();
        if (trackedPages.has(fullPath)) {
            return;
        }

        trackedPages.add(fullPath);
        window.sessionStorage.setItem(TRACKED_PAGES_KEY, JSON.stringify(Array.from(trackedPages)));

        const cancelIdle = scheduleIdleTask(() => {
            const visitorId = getOrCreateVisitorId();
            const sessionId = getOrCreateSessionId();
            const landingPath = getOrCreateLandingPath();
            const attribution = getAttributionParams();
            const referrerDomain = getReferrerDomain();
            const network = getNetworkDetails();
            const stableContext = getStableClientContext();

            window.sessionStorage.setItem(
                ATTRIBUTION_KEY,
                JSON.stringify({
                    ...(readStoredAttribution() || {}),
                    ...attribution,
                    referrerDomain,
                })
            );

            // Report via unified observability system
            reportEvent('session_start', {
                visitorId,
                sessionId,
                path: pagePath,
                fullPath,
                landingPath,
                referrerDomain,
                source: classifyTrafficSource(),
                utmSource: attribution.utmSource,
                utmMedium: attribution.utmMedium,
                utmCampaign: attribution.utmCampaign,
                utmTerm: attribution.utmTerm || null,
                utmContent: attribution.utmContent || null,
                deviceType: getDeviceType(),
                browser: stableContext.browser,
                os: stableContext.operatingSystem,
                isConversion: isConversionPath(fullPath),
            });
            void fetch('/api/visits', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    path: pagePath,
                    fullPath,
                    queryString: window.location.search || null,
                    pageTitle: document.title || null,
                    eventType: 'page_view',
                    visitorId,
                    sessionId,
                    landingPath,
                    referrer: document.referrer || null,
                    referrerDomain,
                    source: classifyTrafficSource(),
                    utmSource: attribution.utmSource,
                    utmMedium: attribution.utmMedium,
                    utmCampaign: attribution.utmCampaign,
                    utmTerm: attribution.utmTerm,
                    utmContent: attribution.utmContent,
                    browser: stableContext.browser,
                    operatingSystem: stableContext.operatingSystem,
                    language: stableContext.language,
                    timezone: stableContext.timezone,
                    userAgent: navigator.userAgent || null,
                    platform: stableContext.platform,
                    deviceType: getDeviceType(),
                    screenResolution:
                        typeof window !== 'undefined'
                            ? `${window.screen.width}x${window.screen.height}`
                            : undefined,
                    viewportWidth: window.innerWidth,
                    viewportHeight: window.innerHeight,
                    screenWidth: window.screen.width,
                    screenHeight: window.screen.height,
                    colorDepth: window.screen.colorDepth,
                    pixelRatioX100: Math.round((window.devicePixelRatio || 1) * 100),
                    hardwareConcurrency: stableContext.hardwareConcurrency,
                    deviceMemoryGb: stableContext.deviceMemoryGb,
                    connectionEffectiveType: network.effectiveType,
                    networkRttMs: network.rttMs,
                    networkDownlinkKbps: network.downlinkKbps,
                    countryHint: stableContext.countryHint,
                    isConversion: isConversionPath(fullPath),
                }),
                keepalive: true,
            }).catch(() => {
                trackedPages.delete(fullPath);
                window.sessionStorage.setItem(
                    TRACKED_PAGES_KEY,
                    JSON.stringify(Array.from(trackedPages))
                );
            });
        }, 1800);

        return () => {
            cancelIdle();
        };
    }, [gaMeasurementId, pagePath]);

    useEffect(() => {
        if (!pagePath || typeof window === 'undefined') {
            return;
        }

        const stopObserving = startLongTaskObserver({
            flushIntervalMs: 20000,
            onFlush: (summary) => {
                const stableContext = getStableClientContext();

                // Report via unified observability system
                reportEvent('long_task_summary', {
                    count: summary.count,
                    totalDurationMs: Math.round(summary.totalDurationMs),
                    maxDurationMs: Math.round(summary.maxDurationMs),
                    path: pagePath,
                    browser: stableContext.browser,
                    os: stableContext.operatingSystem,
                });

                const payload = {
                    path: pagePath,
                    fullPath: `${pagePath}${window.location.search || ''}`,
                    queryString: `longTaskCount=${summary.count}&longTaskTotalMs=${Math.round(summary.totalDurationMs)}&longTaskMaxMs=${Math.round(summary.maxDurationMs)}`,
                    pageTitle: document.title || null,
                    eventType: 'long_task_summary',
                    visitorId: getOrCreateVisitorId(),
                    sessionId: getOrCreateSessionId(),
                    landingPath: getOrCreateLandingPath(),
                    browser: stableContext.browser,
                    operatingSystem: stableContext.operatingSystem,
                    viewportWidth: window.innerWidth,
                    viewportHeight: window.innerHeight,
                };

                const body = JSON.stringify(payload);
                if (typeof navigator !== 'undefined' && navigator.sendBeacon) {
                    const blob = new Blob([body], { type: 'application/json' });
                    navigator.sendBeacon('/api/visits', blob);
                    return;
                }

                void fetch('/api/visits', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    body,
                    keepalive: true,
                }).catch(() => {
                    // no-op
                });
            },
        });

        return () => {
            stopObserving();
        };
    }, [pagePath]);

    return null;
}
