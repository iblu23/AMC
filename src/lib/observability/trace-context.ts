/**
 * Trace Context Management
 *
 * Manages trace ID, span ID, and session context for client-side correlation.
 * Uses W3C trace context conventions (32-char hex trace IDs, 16-char hex span IDs).
 */

export interface TraceContext {
    traceId: string;
    spanId: string;
    parentSpanId?: string;
    navigationId?: string;
    sessionId: string;
    sampled?: boolean;
}

let __sessionId: string | null = null;
let __traceId: string | null = null;
let __spanId: string | null = null;
let __navigationId: string | null = null;

/**
 * Generate a random 32-character hex string (trace ID).
 */
export function generateTraceId(): string {
    const arr = new Uint8Array(16);
    crypto.getRandomValues(arr);
    return Array.from(arr, (x) => x.toString(16).padStart(2, '0')).join('');
}

/**
 * Generate a random 16-character hex string (span ID).
 */
export function generateSpanId(): string {
    const arr = new Uint8Array(8);
    crypto.getRandomValues(arr);
    return Array.from(arr, (x) => x.toString(16).padStart(2, '0')).join('');
}

/**
 * Retrieve or create the session ID (persists across navigations).
 */
export function getOrCreateSessionId(): string {
    if (__sessionId) {
        return __sessionId;
    }

    __sessionId =
        typeof window !== 'undefined' && window.sessionStorage
            ? window.sessionStorage.getItem('__amc_session_id') || generateTraceId()
            : generateTraceId();

    if (typeof window !== 'undefined' && window.sessionStorage) {
        window.sessionStorage.setItem('__amc_session_id', __sessionId);
    }

    return __sessionId;
}

/**
 * Retrieve or create the current trace ID (navigation-scoped).
 * Each hard page load or soft navigation gets a new trace unless explicitly carried.
 */
export function getOrCreateTraceId(): string {
    if (__traceId) {
        return __traceId;
    }

    __traceId = generateTraceId();
    return __traceId;
}

/**
 * Create a new navigation trace (hard or soft navigation).
 */
export function startNavigation(navigationId?: string): string {
    __traceId = generateTraceId();
    __spanId = generateSpanId();
    __navigationId = navigationId || generateSpanId();
    return __traceId;
}

/**
 * Retrieve the current trace context.
 */
export function getTraceContext(): TraceContext {
    return {
        traceId: getOrCreateTraceId(),
        spanId: __spanId || generateSpanId(),
        parentSpanId: __navigationId || undefined,
        navigationId: __navigationId || undefined,
        sessionId: getOrCreateSessionId(),
        sampled: shouldSampleTrace(),
    };
}

/**
 * Determine if this trace should be sampled (respect env and tag config).
 */
export function shouldSampleTrace(): boolean {
    const sampleRateStr = process.env.NEXT_PUBLIC_OBS_SAMPLE_RATE || '0.2';
    const sampleRate = Number.parseFloat(sampleRateStr);

    if (typeof window === 'undefined' || !Number.isFinite(sampleRate) || sampleRate <= 0) {
        return false;
    }

    if (sampleRate >= 1) {
        return true;
    }

    const hash = __traceId ? parseInt(__traceId.slice(0, 8), 16) : Math.random();
    return hash / 0xffffffff < sampleRate;
}

/**
 * Create a new span ID that is a child of the current context.
 */
export function createChildSpan(): string {
    return generateSpanId();
}

/**
 * Reset trace context (for testing or explicit reset).
 */
export function resetTraceContext(): void {
    __traceId = null;
    __spanId = null;
    __navigationId = null;
}

/**
 * Extract trace context from headers or query params (for SSR or link correlation).
 */
export function injectTraceContext(headers?: Record<string, string>): void {
    if (!headers) return;

    const traceparent = headers['traceparent'];
    if (traceparent) {
        const parts = traceparent.split('-');
        if (parts.length >= 3 && parts[1].length === 32) {
            __traceId = parts[1];
            __spanId = parts[2];
        }
    }
}

/**
 * Export trace context headers for outbound requests.
 */
export function getTraceHeaders(): Record<string, string> {
    const ctx = getTraceContext();
    return {
        traceparent: `00-${ctx.traceId}-${ctx.spanId}-${ctx.sampled ? '01' : '00'}`,
        'x-trace-id': ctx.traceId,
    };
}
