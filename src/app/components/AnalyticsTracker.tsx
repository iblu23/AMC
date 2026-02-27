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
};

type PosthogModule = {
    init: (apiKey: string, options?: Record<string, unknown>) => void;
    capture: (event: string, properties?: Record<string, unknown>) => void;
};

type MixpanelModule = {
    init: (token: string, config?: Record<string, unknown>) => void;
    track: (eventName: string, properties?: Record<string, unknown>) => void;
};

declare global {
    interface Window {
        hj?: (...args: unknown[]) => void;
    }
}

export function AnalyticsTracker({
    gaMeasurementId,
    posthogKey,
    posthogHost,
    hotjarSiteId,
    hotjarSnippetVersion,
    mixpanelToken,
}: AnalyticsTrackerProps) {
    const pathname = usePathname();

    const hasInitializedRef = useRef(false);
    const posthogRef = useRef<PosthogModule | null>(null);
    const mixpanelRef = useRef<MixpanelModule | null>(null);

    const pagePath = useMemo(() => pathname, [pathname]);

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

        if (mixpanelToken) {
            import('mixpanel-browser')
                .then((module) => {
                    const mixpanel = module.default as unknown as MixpanelModule;
                    mixpanel.init(mixpanelToken, {
                        track_pageview: false,
                        persistence: 'localStorage',
                    });
                    mixpanelRef.current = mixpanel;
                })
                .catch(() => {
                    mixpanelRef.current = null;
                });
        }
    }, [mixpanelToken, posthogHost, posthogKey]);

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

        if (mixpanelRef.current) {
            mixpanelRef.current.track('Page Viewed', {
                path: fullPath,
                url: window.location.href,
                title: document.title,
            });
        }

        if (window.hj) {
            window.hj('stateChange', fullPath);
        }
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
        </>
    );
}
