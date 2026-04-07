const PREFIX = 'amc-perceived';

function safeMark(name: string) {
    if (typeof performance === 'undefined' || typeof performance.mark !== 'function') return;
    performance.mark(name);
}

function safeMeasure(name: string, start: string, end: string) {
    if (typeof performance === 'undefined' || typeof performance.measure !== 'function') return;
    try {
        performance.measure(name, start, end);
    } catch {
        // Ignore missing mark errors in non-deterministic flows.
    }
}

function key(scope: string, id: string, event: string) {
    return `${PREFIX}:${scope}:${id}:${event}`;
}

export function markPerceivedRouteStart(routeId: string) {
    safeMark(key('route', routeId, 'start'));
}

export function markTTFCP(routeId: string) {
    const start = key('route', routeId, 'start');
    const firstSkeleton = key('route', routeId, 'first-skeleton');
    safeMark(firstSkeleton);
    safeMeasure(key('route', routeId, 'ttfcp'), start, firstSkeleton);
}

export function markComponentSkeleton(componentId: string) {
    safeMark(key('component', componentId, 'skeleton'));
}

export function markComponentReveal(componentId: string) {
    const start = key('component', componentId, 'skeleton');
    const end = key('component', componentId, 'reveal');
    safeMark(end);
    safeMeasure(key('component', componentId, 'ttc'), start, end);
}
