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
                    {`(function(e,c){if(!c.__SV){var l,h;window.mixpanel=c;c._i=[];c.init=function(q,r,f){function t(d,a){var g=a.split('.');2==g.length&&(d=d[g[0]],a=g[1]);d[a]=function(){d.push([a].concat(Array.prototype.slice.call(arguments,0)))}}var b=c;'undefined'!==typeof f?b=c[f]=[]:f='mixpanel';b.people=b.people||[];b.toString=function(d){var a='mixpanel';'mixpanel'!==f&&(a+='.'+f);d||(a+=' (stub)');return a};b.people.toString=function(){return b.toString(1)+'.people (stub)'};l='disable time_event track track_pageview track_links track_forms track_with_groups add_group set_group remove_group register register_once alias unregister identify name_tag set_config reset opt_in_tracking opt_out_tracking has_opted_in_tracking has_opted_out_tracking clear_opt_in_out_tracking start_batch_senders start_session_recording stop_session_recording people.set people.set_once people.unset people.increment people.append people.union people.track_charge people.clear_charges people.delete_user people.remove'.split(' ');for(h=0;h<l.length;h++)t(b,l[h]);var n='set set_once union unset remove delete'.split(' ');b.get_group=function(){function d(p){a[p]=function(){b.push([g,[p].concat(Array.prototype.slice.call(arguments,0))])}}for(var a={},g=['get_group'].concat(Array.prototype.slice.call(arguments,0)),m=0;m<n.length;m++)d(n[m]);return a};c._i.push([q,r,f])};c.__SV=1.2;var k=e.createElement('script');k.type='text/javascript';k.async=!0;k.src='undefined'!==typeof MIXPANEL_CUSTOM_LIB_URL?MIXPANEL_CUSTOM_LIB_URL:'file:'===e.location.protocol&&'//cdn.mxpnl.com/libs/mixpanel-2-latest.min.js'.match(/^\\/\\/)?'https://cdn.mxpnl.com/libs/mixpanel-2-latest.min.js':'//cdn.mxpnl.com/libs/mixpanel-2-latest.min.js';e=e.getElementsByTagName('script')[0];e.parentNode.insertBefore(k,e)}})(document,window.mixpanel||[]);mixpanel.init('${mixpanelToken}',{autocapture:true,record_sessions_percent:100,api_host:'${mixpanelApiHost || 'https://api-eu.mixpanel.com'}'});`}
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
