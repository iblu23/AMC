import { reportEvent } from '@/lib/observability';

type BaseTrackPayload = {
    eventType: string;
    isConversion?: boolean;
    queryString?: string | null;
    pageTitle?: string | null;
};

type StoredAttribution = {
    utmSource?: string;
    utmMedium?: string;
    utmCampaign?: string;
    utmTerm?: string | null;
    utmContent?: string | null;
    referrerDomain?: string;
};

function readStoredAttribution(): StoredAttribution | null {
    if (typeof window === 'undefined') {
        return null;
    }

    const raw = window.sessionStorage.getItem('amc:visit:attribution');
    if (!raw) {
        return null;
    }

    try {
        return JSON.parse(raw) as StoredAttribution;
    } catch {
        return null;
    }
}

function buildTrackingContext() {
    if (typeof window === 'undefined') {
        return {
            path: '/cennik',
            fullPath: '/cennik',
            visitorId: 'server',
            sessionId: 'server',
            landingPath: '/cennik',
        };
    }

    const path = window.location.pathname;
    const fullPath = `${window.location.pathname}${window.location.search}`;
    const visitorId = window.localStorage.getItem('amc:visitor:id') ?? 'anonymous';
    const sessionId = window.sessionStorage.getItem('amc:visit:session-id') ?? 'session';
    const landingPath = window.sessionStorage.getItem('amc:visit:landing-page') ?? path;

    return { path, fullPath, visitorId, sessionId, landingPath };
}

async function trackPriceListEvent(payload: BaseTrackPayload & Record<string, unknown>) {
    if (typeof window === 'undefined') {
        return;
    }

    const context = buildTrackingContext();
    const attribution = readStoredAttribution();

    const body = {
        ...context,
        eventType: payload.eventType,
        pageTitle: payload.pageTitle ?? document.title,
        queryString: payload.queryString ?? window.location.search,
        referrerDomain: attribution?.referrerDomain ?? 'direct',
        source: attribution?.utmSource ? 'paid' : 'direct',
        utmSource: attribution?.utmSource,
        utmMedium: attribution?.utmMedium,
        utmCampaign: attribution?.utmCampaign,
        utmTerm: attribution?.utmTerm,
        utmContent: attribution?.utmContent,
        isConversion: Boolean(payload.isConversion),
    };

    reportEvent(payload.eventType, {
        path: context.path,
        isConversion: Boolean(payload.isConversion),
    });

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
            hypothesisId: 'H2',
            location: 'priceListTracking.ts:trackPriceListEvent',
            message: 'visit_post_price_list',
            data: {
                eventType: payload.eventType,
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
        body: JSON.stringify(body),
        keepalive: true,
    }).catch(() => {
        // analytics should never block UX
    });
}

export function trackPriceListSearch(query: string, resultCount: number) {
    void trackPriceListEvent({
        eventType: 'price_list_search',
        queryString: `q=${encodeURIComponent(query)}&results=${resultCount}`,
    });
}

export function trackPriceListFilterChange(filterType: 'doctor' | 'currency', value: string) {
    void trackPriceListEvent({
        eventType: 'price_list_filter_change',
        queryString: `${filterType}=${encodeURIComponent(value)}`,
    });
}

export function trackPriceListConsultationCta(placement: string) {
    void trackPriceListEvent({
        eventType: 'consultation_request',
        isConversion: true,
        queryString: `placement=${encodeURIComponent(placement)}`,
    });
}
