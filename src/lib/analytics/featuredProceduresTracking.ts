/**
 * Featured Procedures Analytics Module
 * System 18: Analytics & Feedback Intelligence Layer
 *
 * Tracks card impressions, clicks, and engagement for CRO optimization.
 * All events are non-blocking and use requestIdleCallback for performance.
 */

import { reportEvent } from '@/lib/observability';

export type ProcedureCardEvent = {
    procedureSlug: string;
    procedureName: string;
    positionIndex: number;
    ctaType: 'detail' | 'consultation' | 'badge';
    viewportPosition?: 'above-fold' | 'below-fold';
};

export type ProcedureImpressionEvent = {
    procedureSlug: string;
    procedureName: string;
    positionIndex: number;
    visiblePercentage: number;
};

// Event batching for impressions (reduces network calls)
const impressionBuffer: Map<string, ProcedureImpressionEvent> = new Map();
let impressionFlushTimeout: ReturnType<typeof setTimeout> | null = null;
const IMPRESSION_FLUSH_DELAY_MS = 2500;

function flushImpressions() {
    if (impressionBuffer.size === 0) return;

    const impressions = Array.from(impressionBuffer.values());
    impressionBuffer.clear();

    const body = {
        eventType: 'featured_procedure_impressions_batch',
        timestamp: new Date().toISOString(),
        pagePath: typeof window !== 'undefined' ? window.location.pathname : '/',
        impressions,
    };

    reportEvent('featured_procedure_impressions_batch', {
        count: impressions.length,
        pagePath: body.pagePath,
    });

    // Send to analytics endpoint
    void fetch('/api/visits', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        keepalive: true,
    }).catch(() => {
        // Silent fail — analytics never blocks UX
    });
}

function scheduleFlush() {
    if (impressionFlushTimeout) {
        clearTimeout(impressionFlushTimeout);
    }
    impressionFlushTimeout = setTimeout(flushImpressions, IMPRESSION_FLUSH_DELAY_MS);
}

/**
 * Track procedure card click
 * Fire immediately for accurate click attribution
 */
export function trackProcedureCardClick(event: ProcedureCardEvent): void {
    if (typeof window === 'undefined') return;

    reportEvent('featured_procedure_click', {
        procedure_slug: event.procedureSlug,
        procedure_name: event.procedureName,
        position_index: event.positionIndex,
        cta_type: event.ctaType,
        ...(event.viewportPosition && { viewport_position: event.viewportPosition }),
    });

    const body = {
        eventType: 'featured_procedure_click',
        timestamp: new Date().toISOString(),
        pagePath: window.location.pathname,
        ...event,
    };

    void fetch('/api/visits', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        keepalive: true,
    }).catch(() => {
        // Silent fail
    });
}

/**
 * Track procedure card impression (visibility)
 * Batched and deferred for performance
 */
export function trackProcedureImpression(event: ProcedureImpressionEvent): void {
    if (typeof window === 'undefined') return;

    // Buffer impressions for batching
    const key = `${event.procedureSlug}-${event.positionIndex}`;
    impressionBuffer.set(key, event);

    scheduleFlush();
}

/**
 * Track engagement hover (interest signal)
 * Fire after 800ms hover to indicate genuine interest
 */
export function trackProcedureHoverStart(
    procedureSlug: string,
    procedureName: string,
    positionIndex: number
): () => void {
    if (typeof window === 'undefined') return () => {};

    const hoverStartTime = Date.now();
    let reported = false;

    const timeoutId = setTimeout(() => {
        reported = true;
        reportEvent('featured_procedure_hover_engagement', {
            procedure_slug: procedureSlug,
            procedure_name: procedureName,
            position_index: positionIndex,
            hover_duration_ms: 800,
        });
    }, 800);

    // Return cleanup function
    return () => {
        clearTimeout(timeoutId);
        if (reported) {
            // Hover completed successfully
            return;
        }
        // If hover ended before 800ms, optionally track short hover
        const hoverDuration = Date.now() - hoverStartTime;
        if (hoverDuration > 300) {
            reportEvent('featured_procedure_hover_short', {
                procedure_slug: procedureSlug,
                hover_duration_ms: hoverDuration,
            });
        }
    };
}

/**
 * Track consultation CTA specifically (high-value conversion signal)
 */
export function trackConsultationCta(
    procedureSlug: string,
    procedureName: string,
    positionIndex: number,
    placement: 'featured_card' | 'detail_page'
): void {
    if (typeof window === 'undefined') return;

    // Dispatch advanced analytics enable event
    window.dispatchEvent(
        new CustomEvent('amc:analytics:enable-advanced', {
            detail: {
                reason: 'featured_procedure_consultation_cta',
                allowOnCennik: false,
                enableAutocapture: true,
                enableSessionReplay: false,
                routePath: window.location.pathname,
            },
        })
    );

    reportEvent('consultation_request', {
        procedure_slug: procedureSlug,
        procedure_name: procedureName,
        position_index: positionIndex,
        placement,
        isConversion: true,
    });

    const body = {
        eventType: 'consultation_request',
        timestamp: new Date().toISOString(),
        pagePath: window.location.pathname,
        procedureSlug,
        procedureName,
        positionIndex,
        placement,
        isConversion: true,
    };

    void fetch('/api/visits', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        keepalive: true,
    }).catch(() => {
        // Silent fail
    });
}

/**
 * Hook up IntersectionObserver for impression tracking
 * Returns cleanup function
 */
export function setupImpressionObserver(
    cardElement: HTMLElement,
    procedureData: { slug: string; name: string; index: number }
): () => void {
    if (typeof window === 'undefined' || !('IntersectionObserver' in window)) {
        return () => {};
    }

    let hasReported = false;

    const observer = new IntersectionObserver(
        (entries) => {
            entries.forEach((entry) => {
                if (entry.isIntersecting && !hasReported && entry.intersectionRatio >= 0.5) {
                    hasReported = true;
                    trackProcedureImpression({
                        procedureSlug: procedureData.slug,
                        procedureName: procedureData.name,
                        positionIndex: procedureData.index,
                        visiblePercentage: Math.round(entry.intersectionRatio * 100),
                    });
                    // Once reported, disconnect to save resources
                    observer.disconnect();
                }
            });
        },
        { threshold: [0.5, 0.75, 1.0], rootMargin: '0px' }
    );

    observer.observe(cardElement);

    return () => observer.disconnect();
}
