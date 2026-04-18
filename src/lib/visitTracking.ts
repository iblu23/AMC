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

export function trackVisitEvent(payload: VisitTrackingPayload): void {
    if (typeof window === 'undefined') return;

    const pagePath = payload.path ?? window.location.pathname;
    const fullPath = `${pagePath}${window.location.search || ''}`;
    const visitorId = getOrCreateStorageValue(VISITOR_ID_KEY, 'anonymous');
    const sessionId = getOrCreateStorageValue(SESSION_ID_KEY, 'session');
    const landingPath = getOrCreateLandingPath();
    const attribution = resolveAttribution();

    // #region agent log
    fetch('http://127.0.0.1:7467/ingest/4d19e06f-8b2a-495f-bc81-df137284bb04', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'X-Debug-Session-Id': 'f301bc',
        },
        body: JSON.stringify({
            sessionId: 'f301bc',
            runId: 'pre-fix',
            hypothesisId: 'H4',
            location: 'visitTracking.ts:trackVisitEvent',
            message: 'visit_post_scheduled',
            data: {
                eventType: payload.eventType || 'page_view',
                path: pagePath,
            },
            timestamp: Date.now(),
        }),
    }).catch(() => {});
    // #endregion

    void fetch('/api/visits', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        keepalive: true,
        body: JSON.stringify({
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
        }),
    }).catch(() => undefined);
}
