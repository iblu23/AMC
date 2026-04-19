import { reportEvent } from '@/lib/observability';

type AnalyticsQaPayload = {
    routePath: string;
    routeGroup: string;
    stage: string;
    provider:
        | 'posthog'
        | 'hotjar'
        | 'mixpanel'
        | 'contentsquare'
        | 'partytown'
        | 'route'
        | 'googletagmanager';
    details?: Record<string, unknown>;
};

export function emitAnalyticsQaEvent(payload: AnalyticsQaPayload): void {
    if (typeof window === 'undefined') {
        return;
    }

    const eventPayload = {
        routePath: payload.routePath,
        routeGroup: payload.routeGroup,
        stage: payload.stage,
        provider: payload.provider,
        ...(payload.details || {}),
    };

    reportEvent('analytics_qa_checkpoint', eventPayload);

    void fetch('/api/visits', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({
            path: payload.routePath,
            fullPath: `${window.location.pathname}${window.location.search || ''}`,
            pageTitle: document.title || null,
            eventType: 'analytics_qa_checkpoint',
            queryString: `group=${encodeURIComponent(payload.routeGroup)}&stage=${encodeURIComponent(payload.stage)}&provider=${encodeURIComponent(payload.provider)}`,
            provider: payload.provider,
            stage: payload.stage,
            routeGroup: payload.routeGroup,
            details: payload.details ?? null,
        }),
        keepalive: true,
    }).catch(() => {
        // no-op: QA telemetry should never impact user flow.
    });
}
