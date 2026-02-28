'use client';

import { useEffect, useMemo, useRef } from 'react';
import Script from 'next/script';
import { usePathname } from 'next/navigation';

type AnalyticsTrackerProps = {
    gaMeasurementId?: string;
    posthogKey?: string;
    posthogHost?: string;
    hotjarSiteId?: string;
    hotjarSnippetVersion?: string;
    mixpanelToken?: string;
    mixpanelApiHost?: string;
    contentsquareScriptSrc?: string;
};

type PosthogModule = {
    init: (apiKey: string, options?: Record<string, unknown>) => void;
    capture: (event: string, properties?: Record<string, unknown>) => void;
};

type MixpanelWindowModule = {
    track: (eventName: string, properties?: Record<string, unknown>) => void;
};

declare global {
    interface Window {
        hj?: (...args: unknown[]) => void;
        mixpanel?: MixpanelWindowModule;
    }
}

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

export function AnalyticsTracker({
    gaMeasurementId,
    posthogKey,
    posthogHost,
    hotjarSiteId,
    hotjarSnippetVersion,
    mixpanelToken,
    mixpanelApiHost,
    contentsquareScriptSrc,
}: AnalyticsTrackerProps) {
    const pathname = usePathname();

    const hasInitializedRef = useRef(false);
    const posthogRef = useRef<PosthogModule | null>(null);

    const pagePath = useMemo(() => pathname, [pathname]);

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

    useEffect(() => {
        if (hasInitializedRef.current) {
            return;
        }

        hasInitializedRef.current = true;

        if (posthogKey) {
            import('posthog-js')
                .then((module) => {
                    const posthog = module.default as unknown as PosthogModule;
                    posthog.init(posthogKey, {
                        api_host: posthogHost || 'https://eu.i.posthog.com',
                        capture_pageview: false,
                    });
                    posthogRef.current = posthog;
                })
                .catch(() => {
                    posthogRef.current = null;
                });
        }
    }, [posthogHost, posthogKey]);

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

        if (posthogRef.current) {
            posthogRef.current.capture('$pageview', {
                $current_url: window.location.href,
                $pathname: fullPath,
            });
        }

        if (window.mixpanel) {
            window.mixpanel.track('Page Viewed', {
                path: fullPath,
                url: window.location.href,
                title: document.title,
            });
        }

        if (window.hj) {
            window.hj('stateChange', fullPath);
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

        const visitorId = getOrCreateVisitorId();
        const sessionId = getOrCreateSessionId();
        const landingPath = getOrCreateLandingPath();
        const attribution = getAttributionParams();
        const referrerDomain = getReferrerDomain();
        const network = getNetworkDetails();

        window.sessionStorage.setItem(
            ATTRIBUTION_KEY,
            JSON.stringify({
                ...(readStoredAttribution() || {}),
                ...attribution,
                referrerDomain,
            })
        );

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
                browser: getBrowser(),
                operatingSystem: getOperatingSystem(),
                language: navigator.language || null,
                timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || null,
                userAgent: navigator.userAgent || null,
                platform: navigator.platform || null,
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
                hardwareConcurrency: navigator.hardwareConcurrency || null,
                deviceMemoryGb:
                    typeof (navigator as Navigator & { deviceMemory?: number }).deviceMemory ===
                    'number'
                        ? Math.round(
                              (navigator as Navigator & { deviceMemory?: number }).deviceMemory || 0
                          )
                        : null,
                connectionEffectiveType: network.effectiveType,
                networkRttMs: network.rttMs,
                networkDownlinkKbps: network.downlinkKbps,
                countryHint: getCountryHintFromTimezone(),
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
    }, [gaMeasurementId, pagePath]);

    return (
        <>
            {gaMeasurementId ? (
                <>
                    <Script
                        src={`https://www.googletagmanager.com/gtag/js?id=${gaMeasurementId}`}
                        strategy="afterInteractive"
                    />
                    <Script id="ga-init" strategy="afterInteractive">
                        {`window.dataLayer = window.dataLayer || []; function gtag(){dataLayer.push(arguments);} window.gtag = window.gtag || gtag; gtag('js', new Date()); gtag('config', '${gaMeasurementId}', { send_page_view: false });`}
                    </Script>
                </>
            ) : null}

            {hotjarSiteId ? (
                <Script id="hotjar-init" strategy="afterInteractive">
                    {`(function(h,o,t,j,a,r){h.hj=h.hj||function(){(h.hj.q=h.hj.q||[]).push(arguments)};h._hjSettings={hjid:${hotjarSiteId},hjsv:${hotjarSnippetVersion || '6'}};a=o.getElementsByTagName('head')[0];r=o.createElement('script');r.async=1;r.src=t+h._hjSettings.hjid+j+h._hjSettings.hjsv;a.appendChild(r);})(window,document,'https://static.hotjar.com/c/hotjar-','.js?sv=');`}
                </Script>
            ) : null}

            {mixpanelToken ? (
                <Script id="mixpanel-init" strategy="afterInteractive">
                    {`(function(e,c){if(!c.__SV){var l,h;window.mixpanel=c;c._i=[];c.init=function(q,r,f){function t(d,a){var g=a.split('.');2==g.length&&(d=d[g[0]],a=g[1]);d[a]=function(){d.push([a].concat(Array.prototype.slice.call(arguments,0)))}}var b=c;'undefined'!==typeof f?b=c[f]=[]:f='mixpanel';b.people=b.people||[];b.toString=function(d){var a='mixpanel';'mixpanel'!==f&&(a+='.'+f);d||(a+=' (stub)');return a};b.people.toString=function(){return b.toString(1)+'.people (stub)'};l='disable time_event track track_pageview track_links track_forms track_with_groups add_group set_group remove_group register register_once alias unregister identify name_tag set_config reset opt_in_tracking opt_out_tracking has_opted_in_tracking has_opted_out_tracking clear_opt_in_out_tracking start_batch_senders start_session_recording stop_session_recording people.set people.set_once people.unset people.increment people.append people.union people.track_charge people.clear_charges people.delete_user people.remove'.split(' ');for(h=0;h<l.length;h++)t(b,l[h]);var n='set set_once union unset remove delete'.split(' ');b.get_group=function(){function d(p){a[p]=function(){b.push([g,[p].concat(Array.prototype.slice.call(arguments,0))])}}for(var a={},g=['get_group'].concat(Array.prototype.slice.call(arguments,0)),m=0;m<n.length;m++)d(n[m]);return a};c._i.push([q,r,f])};c.__SV=1.2;var k=e.createElement('script');k.type='text/javascript';k.async=!0;k.src='undefined'!==typeof MIXPANEL_CUSTOM_LIB_URL?MIXPANEL_CUSTOM_LIB_URL:'https://cdn.mxpnl.com/libs/mixpanel-2-latest.min.js';e=e.getElementsByTagName('script')[0];e.parentNode.insertBefore(k,e)}})(document,window.mixpanel||[]);mixpanel.init('${mixpanelToken}',{autocapture:true,record_sessions_percent:100,api_host:'${mixpanelApiHost || 'https://api-eu.mixpanel.com'}'});`}
                </Script>
            ) : null}

            {contentsquareScriptSrc ? (
                <Script
                    id="contentsquare-uxa"
                    src={contentsquareScriptSrc}
                    strategy="afterInteractive"
                />
            ) : null}
        </>
    );
}
