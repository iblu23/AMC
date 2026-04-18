'use client';

/**
 * Client-side error deduplication for Sentry.
 *
 * Groups errors by a fast message hash and reports each unique error
 * type only once per browser session.  The single report carries an
 * `occurrenceCount` so volume can still be estimated server-side.
 *
 * Also enriches every report with lightweight client session context
 * (locale, device tier, connection type) to help correlate errors with
 * specific patient segments (US mobile vs EU desktop, etc.).
 */

// ---------------------------------------------------------------------------
// Simple string hash (djb2) — fast, no crypto dependency
// ---------------------------------------------------------------------------

function djb2Hash(str: string): string {
    let hash = 5381;
    for (let i = 0; i < str.length; i++) {
        hash = ((hash << 5) + hash + str.charCodeAt(i)) | 0;
    }
    return (hash >>> 0).toString(36);
}

// ---------------------------------------------------------------------------
// Session-scoped deduplication store
// ---------------------------------------------------------------------------

interface ErrorEntry {
    /** Number of times this error has been observed in the current session */
    count: number;
    /** Timestamp of the first occurrence */
    firstSeen: number;
    /** Timestamp of the most recent occurrence */
    lastSeen: number;
    /** Whether the initial report has already been sent to Sentry */
    reported: boolean;
}

/** Map from error fingerprint → tracking entry */
const seen = new Map<string, ErrorEntry>();

/** Interval id for the periodic flush */
let flushTimer: ReturnType<typeof setInterval> | null = null;

/** How often (ms) to flush accumulated counts as breadcrumbs */
const FLUSH_INTERVAL_MS = 30_000;

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

/**
 * Compute a short fingerprint for an error suitable for dedup grouping.
 * Uses the error message and, when available, the first meaningful stack frame.
 */
export function errorFingerprint(error: Error): string {
    const base = error.message || 'unknown';
    const firstFrame = error.stack?.split('\n')[1]?.trim() ?? '';
    return djb2Hash(`${error.name}:${base}:${firstFrame}`);
}

/**
 * Returns `true` when the error should be **forwarded** to Sentry.
 * Returns `false` when it is a duplicate that has already been reported
 * this session — its occurrence count is silently incremented instead.
 */
export function shouldReportError(error: Error): boolean {
    const fp = errorFingerprint(error);
    const now = Date.now();

    const existing = seen.get(fp);
    if (existing) {
        existing.count += 1;
        existing.lastSeen = now;
        return false;
    }

    seen.set(fp, { count: 1, firstSeen: now, lastSeen: now, reported: true });
    ensureFlushTimer();
    return true;
}

/**
 * Return the current occurrence count for an error fingerprint (for embedding
 * in the Sentry extra context of the first report).
 */
export function getOccurrenceCount(error: Error): number {
    return seen.get(errorFingerprint(error))?.count ?? 1;
}

/**
 * Returns a snapshot of accumulated counts for errors that have been seen
 * more than once since the last flush.  Useful for attaching as a Sentry
 * breadcrumb so on-call engineers can see the true volume.
 */
export function flushAccumulatedCounts(): Record<string, { count: number; lastSeen: number }> {
    const result: Record<string, { count: number; lastSeen: number }> = {};
    for (const [fp, entry] of seen) {
        if (entry.count > 1) {
            result[fp] = { count: entry.count, lastSeen: entry.lastSeen };
        }
    }
    return result;
}

// ---------------------------------------------------------------------------
// Client session context
// ---------------------------------------------------------------------------

export interface ClientSessionContext {
    locale: string;
    deviceTier: 'mobile' | 'tablet' | 'desktop';
    connectionType: string;
    screenWidth: number;
    screenHeight: number;
}

/** Derive lightweight client context (safe to call in any browser). */
export function getClientSessionContext(): ClientSessionContext {
    const locale =
        typeof document !== 'undefined'
            ? document.documentElement.lang || navigator.language
            : 'unknown';

    const width = typeof window !== 'undefined' ? window.innerWidth : 0;
    const height = typeof window !== 'undefined' ? window.innerHeight : 0;

    let deviceTier: ClientSessionContext['deviceTier'] = 'desktop';
    if (width > 0 && width < 768) {
        deviceTier = 'mobile';
    } else if (width >= 768 && width < 1024) {
        deviceTier = 'tablet';
    }

    let connectionType = 'unknown';
    if (typeof navigator !== 'undefined' && 'connection' in navigator) {
        const conn = navigator.connection as { effectiveType?: string } | undefined;
        connectionType = conn?.effectiveType ?? 'unknown';
    }

    return { locale, deviceTier, connectionType, screenWidth: width, screenHeight: height };
}

// ---------------------------------------------------------------------------
// Internal helpers
// ---------------------------------------------------------------------------

function ensureFlushTimer(): void {
    if (flushTimer !== null) return;
    if (typeof window === 'undefined') return;

    flushTimer = setInterval(() => {
        // Lazily load Sentry to add breadcrumbs with accumulated counts
        try {
            // eslint-disable-next-line @typescript-eslint/no-require-imports
            const Sentry = require('@sentry/nextjs') as typeof import('@sentry/nextjs');
            const accumulated = flushAccumulatedCounts();
            if (Object.keys(accumulated).length > 0) {
                Sentry.addBreadcrumb({
                    category: 'error-dedup',
                    message: 'Accumulated error counts since last flush',
                    data: accumulated,
                    level: 'info',
                });
            }
        } catch {
            // Sentry not available — no-op
        }
    }, FLUSH_INTERVAL_MS);

    // Allow the timer to be garbage-collected when the page is hidden or unloaded.
    if (typeof window !== 'undefined') {
        window.addEventListener(
            'pagehide',
            () => {
                if (flushTimer !== null) {
                    clearInterval(flushTimer);
                    flushTimer = null;
                }
            },
            { once: true }
        );
    }
}
