const nodeEnv = process.env.NODE_ENV || 'development';

export const isProd = nodeEnv === 'production';
export const isDev = !isProd;

/* On the server, fetch() requires an absolute URL — derive one from PORT or
   NEXTAUTH_URL so SSR calls to /api/* don't throw "Failed to parse URL". */
const _isServer = typeof window === 'undefined';

function normalizeExplicitApiUrl(explicit: string): string {
    const trimmed = explicit.trim();
    if (!trimmed) return '/api';

    const withoutTrailingSlash = trimmed.replace(/\/+$/, '');
    if (withoutTrailingSlash === '') return '/api';

    // Common misconfiguration: origin-only URL (e.g. http://localhost:3000).
    // Our client endpoints are relative to /api, so enforce that base path.
    if (/^https?:\/\//i.test(withoutTrailingSlash)) {
        try {
            const parsed = new URL(withoutTrailingSlash);
            if (parsed.pathname === '' || parsed.pathname === '/') {
                return `${withoutTrailingSlash}/api`;
            }
        } catch {
            return withoutTrailingSlash;
        }
    }

    if (withoutTrailingSlash === '/') {
        return '/api';
    }

    return withoutTrailingSlash;
}

function resolveApiUrl(): string {
    const explicit = process.env.NEXT_PUBLIC_API_URL || process.env.VITE_API_URL;
    if (explicit) return normalizeExplicitApiUrl(explicit);
    if (_isServer) {
        const port = process.env.PORT || '3000';
        const base =
            process.env.NEXTAUTH_URL ||
            process.env.NEXT_PUBLIC_SITE_URL ||
            `http://localhost:${port}`;
        return `${base.replace(/\/$/, '')}/api`;
    }
    return '/api';
}

export const runtimeEnv = {
    apiUrl: resolveApiUrl(),
    siteUrl:
        process.env.NEXT_PUBLIC_SITE_URL ||
        process.env.VITE_SITE_URL ||
        'https://artmedicalcenter.com',
    siteName:
        process.env.NEXT_PUBLIC_SITE_NAME || process.env.VITE_SITE_NAME || 'Art Medical Center',
    googleSiteVerification:
        process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION ||
        process.env.VITE_GOOGLE_SITE_VERIFICATION,
    gaMeasurementId: process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID || process.env.VITE_GA_TRACKING_ID,
    posthogKey: process.env.NEXT_PUBLIC_POSTHOG_KEY || process.env.VITE_POSTHOG_KEY,
    posthogHost:
        process.env.NEXT_PUBLIC_POSTHOG_HOST ||
        process.env.VITE_POSTHOG_HOST ||
        'https://eu.i.posthog.com',
    hotjarSiteId: process.env.NEXT_PUBLIC_HOTJAR_SITE_ID || process.env.VITE_HOTJAR_SITE_ID,
    hotjarSnippetVersion:
        process.env.NEXT_PUBLIC_HOTJAR_SNIPPET_VERSION ||
        process.env.VITE_HOTJAR_SNIPPET_VERSION ||
        '6',
    mixpanelToken: process.env.NEXT_PUBLIC_MIXPANEL_TOKEN || process.env.VITE_MIXPANEL_TOKEN,
    enableContentSquare:
        (
            process.env.NEXT_PUBLIC_ENABLE_CONTENTSQUARE ||
            process.env.VITE_ENABLE_CONTENTSQUARE ||
            'false'
        ).toLowerCase() === 'true',
    contentSquareScriptSrc:
        process.env.NEXT_PUBLIC_CONTENTSQUARE_UXA_SRC ||
        'https://t.contentsquare.net/uxa/59fe185985515.js',
    sentryDsn: process.env.NEXT_PUBLIC_SENTRY_DSN || process.env.VITE_SENTRY_DSN,
    sentryEnvironment:
        process.env.NEXT_PUBLIC_SENTRY_ENVIRONMENT ||
        process.env.VITE_SENTRY_ENVIRONMENT ||
        'production',
    enableErrorTracking:
        (process.env.NEXT_PUBLIC_ENABLE_ERROR_TRACKING ||
            process.env.VITE_ENABLE_ERROR_TRACKING ||
            'true') === 'true',
    hcaptchaSiteKey:
        process.env.NEXT_PUBLIC_HCAPTCHA_SITE_KEY ||
        process.env.VITE_HCAPTCHA_SITE_KEY ||
        '3cbe27fc-9d7c-4ed2-96c8-6e5a41e8e03c',
} as const;
