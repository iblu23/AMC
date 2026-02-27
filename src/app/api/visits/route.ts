import { NextRequest } from 'next/server';
import { query, error } from '@/db/drizzle';
import { log } from '@/lib/logger';
import { methodNotAllowed } from '../_lib/methodNotAllowed';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type TrackVisitPayload = {
    path?: string;
    visitorId?: string;
    sessionId?: string;
    referrer?: string;
    source?: string;
    browser?: string;
    operatingSystem?: string;
    deviceType?: string;
    screenResolution?: string;
    isConversion?: boolean;
};

function isTrackablePath(path: string): boolean {
    if (!path || !path.startsWith('/')) {
        return false;
    }

    if (path.startsWith('/api') || path.startsWith('/_next')) {
        return false;
    }

    return !/^\/(pl|en|de)?\/?admin(\/|$)/.test(path);
}

async function ensureSiteVisitsTable(): Promise<void> {
    await query(`
        CREATE TABLE IF NOT EXISTS site_visits (
            id SERIAL PRIMARY KEY,
            visit_date TEXT NOT NULL,
            count INTEGER NOT NULL DEFAULT 0,
            created_at TIMESTAMP NOT NULL DEFAULT NOW(),
            updated_at TIMESTAMP NOT NULL DEFAULT NOW()
        )
    `);

    await query(
        'CREATE UNIQUE INDEX IF NOT EXISTS site_visits_visit_date_idx ON site_visits (visit_date)'
    );
}

async function ensureSiteVisitEventsTable(): Promise<void> {
    await query(`
        CREATE TABLE IF NOT EXISTS site_visit_events (
            id SERIAL PRIMARY KEY,
            event_date TEXT NOT NULL,
            event_at TIMESTAMP NOT NULL DEFAULT NOW(),
            path TEXT NOT NULL,
            visitor_id TEXT NOT NULL,
            session_id TEXT NOT NULL,
            referrer TEXT,
            traffic_source TEXT NOT NULL DEFAULT 'direct',
            browser TEXT,
            operating_system TEXT,
            device_type TEXT,
            screen_resolution TEXT,
            country TEXT,
            city TEXT,
            is_conversion INTEGER NOT NULL DEFAULT 0,
            created_at TIMESTAMP NOT NULL DEFAULT NOW(),
            updated_at TIMESTAMP NOT NULL DEFAULT NOW()
        )
    `);

    await Promise.all([
        query(
            'CREATE INDEX IF NOT EXISTS site_visit_events_event_date_idx ON site_visit_events (event_date)'
        ),
        query(
            'CREATE INDEX IF NOT EXISTS site_visit_events_visitor_idx ON site_visit_events (visitor_id)'
        ),
        query(
            'CREATE INDEX IF NOT EXISTS site_visit_events_session_idx ON site_visit_events (session_id)'
        ),
        query(
            'CREATE INDEX IF NOT EXISTS site_visit_events_source_idx ON site_visit_events (traffic_source)'
        ),
    ]);
}

function normalizeValue(value: string | undefined, fallback: string, maxLength: number): string {
    if (!value) return fallback;
    const trimmed = value.trim();
    if (!trimmed) return fallback;
    return trimmed.slice(0, maxLength);
}

function normalizeNullableValue(value: string | undefined, maxLength: number): string | null {
    if (!value) return null;
    const trimmed = value.trim();
    if (!trimmed) return null;
    return trimmed.slice(0, maxLength);
}

function normalizeSource(source?: string): string {
    const normalized = normalizeValue(source, 'direct', 32).toLowerCase();
    if (['direct', 'organic', 'social', 'referral', 'paid'].includes(normalized)) {
        return normalized;
    }
    return 'direct';
}

export async function POST(request: NextRequest) {
    const requestId = request.headers.get('x-request-id') ?? 'unknown';

    try {
        let payload: TrackVisitPayload = {};

        try {
            payload = (await request.json()) as TrackVisitPayload;
        } catch {
            payload = {};
        }

        const currentPath = payload.path ?? '/';

        if (!isTrackablePath(currentPath)) {
            return Response.json({ success: true, data: { tracked: false } });
        }

        await ensureSiteVisitsTable();
        await ensureSiteVisitEventsTable();

        const today = new Date().toISOString().split('T')[0];
        const visitorId = normalizeValue(payload.visitorId, 'anonymous', 128);
        const sessionId = normalizeValue(payload.sessionId, 'session', 128);
        const referrer = normalizeNullableValue(payload.referrer, 512);
        const source = normalizeSource(payload.source);
        const browser = normalizeNullableValue(payload.browser, 64);
        const operatingSystem = normalizeNullableValue(payload.operatingSystem, 64);
        const deviceType = normalizeNullableValue(payload.deviceType, 32);
        const screenResolution = normalizeNullableValue(payload.screenResolution, 32);
        const country = normalizeNullableValue(
            request.headers.get('x-vercel-ip-country') ?? undefined,
            64
        );
        const city = normalizeNullableValue(
            request.headers.get('x-vercel-ip-city') ?? undefined,
            128
        );
        const isConversion = payload.isConversion ? 1 : 0;

        await Promise.all([
            query(
                `INSERT INTO site_visits (visit_date, count, updated_at)
                 VALUES ($1, 1, NOW())
                 ON CONFLICT (visit_date)
                 DO UPDATE SET count = site_visits.count + 1, updated_at = NOW()`,
                [today]
            ),
            query(
                `INSERT INTO site_visit_events (
                    event_date,
                    event_at,
                    path,
                    visitor_id,
                    session_id,
                    referrer,
                    traffic_source,
                    browser,
                    operating_system,
                    device_type,
                    screen_resolution,
                    country,
                    city,
                    is_conversion,
                    updated_at
                )
                VALUES ($1, NOW(), $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, NOW())`,
                [
                    today,
                    currentPath,
                    visitorId,
                    sessionId,
                    referrer,
                    source,
                    browser,
                    operatingSystem,
                    deviceType,
                    screenResolution,
                    country,
                    city,
                    isConversion,
                ]
            ),
        ]);

        return Response.json({ success: true, data: { tracked: true } });
    } catch (e) {
        log.error('Failed to track site visit', {
            route: '/api/visits',
            requestId,
            error: e,
        });
        return error('Failed to track visit', 500);
    }
}

export const GET = methodNotAllowed('GET');
export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
