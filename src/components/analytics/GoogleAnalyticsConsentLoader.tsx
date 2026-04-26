'use client';

import Script from 'next/script';
import { useEffect, useState } from 'react';
import { useCookieConsent } from '@/contexts/CookieConsentContext';

type GoogleAnalyticsConsentLoaderProps = {
    measurementId?: string;
    nonce?: string;
};

export function GoogleAnalyticsConsentLoader({
    measurementId,
    nonce,
}: GoogleAnalyticsConsentLoaderProps) {
    const { preferences, hasConsented } = useCookieConsent();
    const [shouldLoad, setShouldLoad] = useState(false);
    const [scriptReady, setScriptReady] = useState(false);
    const analyticsEnabled = Boolean(measurementId && hasConsented && preferences.analytics);

    useEffect(() => {
        if (!analyticsEnabled || shouldLoad) return;

        let settled = false;
        let timerId: ReturnType<typeof setTimeout> | undefined;
        let idleId: number | undefined;

        const reveal = () => {
            if (settled) return;
            settled = true;
            setShouldLoad(true);
            cleanup();
        };

        const cleanup = () => {
            window.removeEventListener('pointerdown', reveal);
            window.removeEventListener('keydown', reveal);
            window.removeEventListener('scroll', reveal);
            window.removeEventListener('focusin', reveal);
            if (timerId) clearTimeout(timerId);
            if (typeof idleId === 'number' && 'cancelIdleCallback' in window) {
                (
                    window as Window & {
                        cancelIdleCallback: (id: number) => void;
                    }
                ).cancelIdleCallback(idleId);
            }
        };

        window.addEventListener('pointerdown', reveal, { once: true, passive: true });
        window.addEventListener('keydown', reveal, { once: true });
        window.addEventListener('scroll', reveal, { once: true, passive: true });
        window.addEventListener('focusin', reveal, { once: true });

        if ('requestIdleCallback' in window) {
            idleId = (
                window as Window & {
                    requestIdleCallback: (cb: () => void, opts?: { timeout: number }) => number;
                }
            ).requestIdleCallback(reveal, { timeout: 15000 });
        } else {
            timerId = setTimeout(reveal, 15000);
        }

        return cleanup;
    }, [analyticsEnabled, shouldLoad]);

    useEffect(() => {
        if (!analyticsEnabled || !shouldLoad || !scriptReady) return;
        if (typeof window === 'undefined') return;

        const globalWindow = window as Window & {
            dataLayer?: unknown[];
            gtag?: (...args: unknown[]) => void;
        };

        globalWindow.dataLayer = globalWindow.dataLayer || [];
        globalWindow.gtag = globalWindow.gtag || function gtag(...args: unknown[]) {
            (globalWindow.dataLayer as unknown[]).push(args);
        };

        globalWindow.gtag('js', new Date());
        globalWindow.gtag('config', measurementId);
    }, [analyticsEnabled, measurementId, scriptReady, shouldLoad]);

    if (!analyticsEnabled || !shouldLoad) {
        return null;
    }

    return (
        <>
            <Script
                nonce={nonce}
                src={`https://www.googletagmanager.com/gtag/js?id=${measurementId}`}
                strategy="lazyOnload"
                onReady={() => setScriptReady(true)}
            />
        </>
    );
}
