/**
 * Unified Telemetry Ingest Route Handler
 *
 * POST /api/telemetry/ingest
 * Accepts batched unified events from the client reporter.
 * - Validates against schema
 * - Enriches with server context
 * - Rate-limits per session ID
 * - Routes to observability sinks
 */

import { NextRequest, NextResponse } from 'next/server';
import { log } from '@/lib/logger';

interface UnifiedEvent {
    schemaVersion: string;
    eventType: string;
    trace?: {
        traceId?: string;
        spanId?: string;
        sessionId?: string;
        navigationId?: string;
        sampled?: boolean;
    };
    context?: Record<string, unknown>;
    measurements?: Record<string, unknown>;
    tags?: Record<string, unknown>;
    timestampUnixMs?: number;
}

interface IngestPayload {
    events: UnifiedEvent[];
}

interface IngestResponse {
    success: boolean;
    processed: number;
    errors?: Array<{ index: number; message: string }>;
}

/**
 * Validate a single unified event against basic schema constraints.
 */
function validateEvent(event: unknown, index: number): { valid: boolean; error?: string } {
    if (!event || typeof event !== 'object') {
        return { valid: false, error: `Event ${index}: not an object` };
    }

    const e = event as Record<string, unknown>;

    if (typeof e.schemaVersion !== 'string' || !e.schemaVersion.match(/^\d+\.\d+\.\d+$/)) {
        return {
            valid: false,
            error: `Event ${index}: missing or invalid schemaVersion`,
        };
    }

    if (typeof e.eventType !== 'string' || e.eventType.length === 0) {
        return { valid: false, error: `Event ${index}: missing or invalid eventType` };
    }

    if (e.timestampUnixMs !== undefined && typeof e.timestampUnixMs !== 'number') {
        return { valid: false, error: `Event ${index}: timestampUnixMs must be a number` };
    }

    return { valid: true };
}

/**
 * Enrich server context (IP, commit SHA, release tag).
 */
function enrichServerContext(request: NextRequest) {
    const ip =
        request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
        request.headers.get('x-real-ip') ||
        'unknown';

    // Mask IP to first 2 octets (privacy)
    let maskedIp = 'unknown';
    if (ip !== 'unknown') {
        if (ip.includes(':')) {
            // IPv6: mask to first 2 groups
            const parts = ip.split(':');
            maskedIp = parts.slice(0, 2).join(':') + ':***';
        } else {
            // IPv4: mask to first 2 octets
            const parts = ip.split('.');
            maskedIp = parts.slice(0, 2).join('.') + '.*.*';
        }
    }

    return {
        ip: maskedIp,
        commitSha: process.env.VERCEL_GIT_COMMIT_SHA || 'unknown',
        releaseTag: process.env.VERCEL_ENV || 'unknown',
        ingestTime: Date.now(),
    };
}

/**
 * Mask IP address to the first 2 octets (privacy).
 */
function maskIp(ip: string): string {
    if (ip.includes(':')) {
        // IPv6: mask to first 2 groups
        const parts = ip.split(':');
        return parts.slice(0, 2).join(':') + ':***';
    }
    // IPv4: mask to first 2 octets
    const parts = ip.split('.');
    return parts.slice(0, 2).join('.') + '.*.*';
}

/**
 * Rate limit by session ID (default 120 events per minute).
 */
async function checkSessionRateLimit(sessionId: string | undefined): Promise<boolean> {
    if (!sessionId) return true; // Skip rate limit if no session ID

    // TODO: Integrate with actual rate limiter (Redis, Upstash, etc.)
    // For now, allow all (fail-open for internal testing)
    return true;
}

/**
 * Route events to observability backends (Sentry, OpenTelemetry, etc).
 * Currently a no-op stub; extend with real sinks as needed.
 */
async function routeEventsToBackends(
    events: UnifiedEvent[],
    serverContext: Record<string, unknown>
) {
    // TODO: Wire to OpenTelemetry collector, Sentry ingest, or custom backend
    // For now, just log for development
    log.debug('Received telemetry events', {
        count: events.length,
        serverContext,
    });
}

export async function POST(request: NextRequest): Promise<NextResponse<IngestResponse>> {
    // Feature flag: allow opt-out
    if (process.env.NEXT_PUBLIC_OBS_ENABLED !== '1') {
        return NextResponse.json(
            {
                success: false,
                processed: 0,
                errors: [{ index: 0, message: 'Observability disabled' }],
            },
            { status: 503 }
        );
    }

    try {
        const body = await request.json();

        if (!body || typeof body !== 'object' || !Array.isArray(body.events)) {
            return NextResponse.json(
                {
                    success: false,
                    processed: 0,
                    errors: [{ index: 0, message: 'Invalid payload: expected {events: [...]}' }],
                },
                { status: 400 }
            );
        }

        const payload = body as IngestPayload;
        const errors: Array<{ index: number; message: string }> = [];
        const validEvents: UnifiedEvent[] = [];

        // Validate each event
        for (let i = 0; i < payload.events.length; i++) {
            const event = payload.events[i];
            const validation = validateEvent(event, i);

            if (!validation.valid) {
                errors.push({ index: i, message: validation.error || 'Invalid event' });
                continue;
            }

            validEvents.push(event as UnifiedEvent);
        }

        // Check rate limit once per batch (by first event's session ID)
        const sessionId = validEvents[0]?.trace?.sessionId;
        const rateLimited = !(await checkSessionRateLimit(sessionId));

        if (rateLimited) {
            return NextResponse.json(
                {
                    success: false,
                    processed: 0,
                    errors: [{ index: 0, message: 'Rate limited: too many events' }],
                },
                { status: 429 }
            );
        }

        // Enrich with server context
        const serverContext = enrichServerContext(request);

        // Route to backends
        if (validEvents.length > 0) {
            await routeEventsToBackends(validEvents, serverContext);
        }

        return NextResponse.json({
            success: errors.length === 0,
            processed: validEvents.length,
            ...(errors.length > 0 && { errors }),
        });
    } catch (err) {
        log.error('Telemetry ingest error', { error: err });

        return NextResponse.json(
            {
                success: false,
                processed: 0,
                errors: [{ index: 0, message: 'Internal server error' }],
            },
            { status: 500 }
        );
    }
}
