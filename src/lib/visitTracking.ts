'use client';

const VISITOR_ID_KEY = 'amc:visitor:id';
const SESSION_ID_KEY = 'amc:visit:session-id';
const LANDING_PAGE_KEY = 'amc:visit:landing-page';
const ATTRIBUTION_KEY = 'amc:visit:attribution';

type VisitTrackingPayload = {
    path?: string;
    eventType?: string;
    isConversion?: boolean;
};

type AttributionSnapshot = {
    utmSource: string;
    utmMedium: string | null;
    utmCampaign: string;
    utmTerm: string | null;
    utmContent: string | null;
    referrerDomain: string;
};

function normalizeAttributionValue(value: string | null | undefined, fallback: string): string {
    const trimmed = value?.trim();
    return trimmed && trimmed.length > 0 ? trimmed : fallback;
}

function readAttributionFromSession(): Partial<AttributionSnapshot> | null {
    if (typeof window === 'undefined') return null;

    const existingRaw = window.sessionStorage.getItem(ATTRIBUTION_KEY);
    if (!existingRaw) return null;

    try {
        return JSON.parse(existingRaw) as Partial<AttributionSnapshot>;
    } catch {
        return null;
    }
}

function getOrCreateStorageValue(key: string, fallbackPrefix: string): string {
    if (typeof window === 'undefined') return fallbackPrefix;

    const existing =
        key === VISITOR_ID_KEY
            ? window.localStorage.getItem(key)
            : window.sessionStorage.getItem(key);

    if (existing) return existing;

    const generated = `${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;

    if (key === VISITOR_ID_KEY) {
        window.localStorage.setItem(key, generated);
    } else {
        window.sessionStorage.setItem(key, generated);
    }

    return generated;
}

function getOrCreateLandingPath(): string {
    if (typeof window === 'undefined') return '/';

    const existing = window.sessionStorage.getItem(LANDING_PAGE_KEY);
    if (existing) return existing;

    const current = `${window.location.pathname}${window.location.search || ''}`;
    window.sessionStorage.setItem(LANDING_PAGE_KEY, current);
    return current;
}

function getReferrerDomain(): string {
    if (typeof document === 'undefined' || !document.referrer) return 'direct';

    try {
        return normalizeAttributionValue(new URL(document.referrer).hostname, 'direct');
    } catch {
        return 'direct';
    }
}

function classifyTrafficSource(referrerDomain: string, utmMedium: string | null): string {
    const medium = (utmMedium || '').toLowerCase();
    if (medium.includes('paid') || medium.includes('cpc')) {
        return 'paid';
    }

    if (referrerDomain === 'direct') {
        return 'direct';
    }

    const source = referrerDomain.toLowerCase();
    if (source.includes('google.') || source.includes('bing.') || source.includes('duckduckgo.')) {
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
}

function resolveAttribution(): AttributionSnapshot {
    if (typeof window === 'undefined') {
        return {
            utmSource: 'direct',
            utmMedium: null,
            utmCampaign: '(none)',
            utmTerm: null,
            utmContent: null,
            referrerDomain: 'direct',
        };
    }

    const params = new URLSearchParams(window.location.search);
    const existing = readAttributionFromSession();
    const currentReferrerDomain = getReferrerDomain();

    const resolved: AttributionSnapshot = {
        utmSource: normalizeAttributionValue(
            params.get('utm_source') ?? existing?.utmSource,
            'direct'
        ),
        utmMedium: params.get('utm_medium') ?? existing?.utmMedium ?? null,
        utmCampaign: normalizeAttributionValue(
            params.get('utm_campaign') ?? existing?.utmCampaign,
            '(none)'
        ),
        utmTerm: params.get('utm_term') ?? existing?.utmTerm ?? null,
        utmContent: params.get('utm_content') ?? existing?.utmContent ?? null,
        referrerDomain: normalizeAttributionValue(
            currentReferrerDomain === 'direct' ? existing?.referrerDomain : currentReferrerDomain,
            'direct'
        ),
    };

    window.sessionStorage.setItem(ATTRIBUTION_KEY, JSON.stringify(resolved));
    return resolved;
}

function buildEventBody(payload: VisitTrackingPayload): string {
    const pagePath = payload.path ?? window.location.pathname;
    const fullPath = `${pagePath}${window.location.search || ''}`;
    const visitorId = getOrCreateStorageValue(VISITOR_ID_KEY, 'anonymous');
    const sessionId = getOrCreateStorageValue(SESSION_ID_KEY, 'session');
    const landingPath = getOrCreateLandingPath();
    const attribution = resolveAttribution();
    return JSON.stringify({
        path: pagePath,
        fullPath,
        queryString: window.location.search || null,
        pageTitle: document.title || null,
        eventType: payload.eventType || 'page_view',
        visitorId,
        sessionId,
        landingPath,
        referrer: document.referrer || null,
        referrerDomain: attribution.referrerDomain,
        source: classifyTrafficSource(attribution.referrerDomain, attribution.utmMedium),
        utmSource: attribution.utmSource,
        utmMedium: attribution.utmMedium,
        utmCampaign: attribution.utmCampaign,
        utmTerm: attribution.utmTerm,
        utmContent: attribution.utmContent,
        isConversion: payload.isConversion ?? false,
    });
}

export function trackVisitEvent(payload: VisitTrackingPayload): void {
    if (typeof window === 'undefined') return;

    const body = buildEventBody(payload);
    void fetch('/api/visits', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        keepalive: true,
        body,
    }).catch(() => undefined);
}

/**
 * Fire a conversion beacon using navigator.sendBeacon where available.
 *
 * Critical for redirect flows (System 10 — INP / System 12 — CRO):
 * - sendBeacon dispatches off the main thread; the browser queues it
 *   as a background task after the current event handler returns.
 * - This means the redirect (window.open / location.href) is NOT
 *   blocked by attribution resolution or network I/O.
 * - Falls back to keepalive fetch when sendBeacon is unavailable
 *   (e.g. older iOS Safari).
 *
 * Usage: call AFTER initiating the navigation, not before.
 */
export function trackConversionBeacon(payload: VisitTrackingPayload): void {
    if (typeof window === 'undefined') return;

    const body = buildEventBody({ ...payload, isConversion: true });

    if (typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function') {
        navigator.sendBeacon('/api/visits', new Blob([body], { type: 'application/json' }));
        return;
    }

    void fetch('/api/visits', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        keepalive: true,
        body,
    }).catch(() => undefined);
}

/**
 * Pre-warm attribution cache during idle time.
 *
 * Call this on component mount (useEffect) so that attribution data
 * is already resolved and cached in sessionStorage by the time the
 * user clicks the CTA. This eliminates all storage reads from the
 * click → redirect critical path.
 */
export function preWarmAttribution(): void {
    if (typeof window === 'undefined') return;

    const run = () => resolveAttribution();

    if (typeof requestIdleCallback !== 'undefined') {
        requestIdleCallback(run, { timeout: 2000 });
    } else {
        setTimeout(run, 200);
    }
}
