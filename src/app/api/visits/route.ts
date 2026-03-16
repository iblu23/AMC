import { NextRequest } from 'next/server';
import { query, error } from '@/db/drizzle';
import { invalidateDashboardContent } from '@/lib/cache/invalidation';
import { log } from '@/lib/logger';
import { methodNotAllowed } from '../_lib/methodNotAllowed';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type TrackVisitPayload = {
    path?: string;
    fullPath?: string;
    queryString?: string;
    pageTitle?: string;
    eventType?: string;
    visitorId?: string;
    sessionId?: string;
    landingPath?: string;
    referrer?: string;
    referrerDomain?: string;
    source?: string;
    utmSource?: string;
    utmMedium?: string;
    utmCampaign?: string;
    utmTerm?: string;
    utmContent?: string;
    browser?: string;
    operatingSystem?: string;
    language?: string;
    timezone?: string;
    userAgent?: string;
    platform?: string;
    deviceType?: string;
    screenResolution?: string;
    viewportWidth?: number;
    viewportHeight?: number;
    screenWidth?: number;
    screenHeight?: number;
    colorDepth?: number;
    pixelRatioX100?: number;
    hardwareConcurrency?: number;
    deviceMemoryGb?: number;
    connectionEffectiveType?: string;
    networkRttMs?: number;
    networkDownlinkKbps?: number;
    countryHint?: string;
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
            full_path TEXT,
            query_string TEXT,
            page_title TEXT,
            event_type TEXT NOT NULL DEFAULT 'page_view',
            visitor_id TEXT NOT NULL,
            session_id TEXT NOT NULL,
            landing_path TEXT,
            referrer TEXT,
            referrer_domain TEXT,
            traffic_source TEXT NOT NULL DEFAULT 'direct',
            utm_source TEXT,
            utm_medium TEXT,
            utm_campaign TEXT,
            utm_term TEXT,
            utm_content TEXT,
            browser TEXT,
            operating_system TEXT,
            language TEXT,
            timezone TEXT,
            user_agent TEXT,
            platform TEXT,
            device_type TEXT,
            screen_resolution TEXT,
            viewport_width INTEGER,
            viewport_height INTEGER,
            screen_width INTEGER,
            screen_height INTEGER,
            color_depth INTEGER,
            pixel_ratio_x100 INTEGER,
            hardware_concurrency INTEGER,
            device_memory_gb INTEGER,
            connection_effective_type TEXT,
            network_rtt_ms INTEGER,
            network_downlink_kbps INTEGER,
            country TEXT,
            city TEXT,
            is_conversion INTEGER NOT NULL DEFAULT 0,
            created_at TIMESTAMP NOT NULL DEFAULT NOW(),
            updated_at TIMESTAMP NOT NULL DEFAULT NOW()
        )
    `);

    await Promise.all([
        query('ALTER TABLE site_visit_events ADD COLUMN IF NOT EXISTS full_path TEXT'),
        query('ALTER TABLE site_visit_events ADD COLUMN IF NOT EXISTS query_string TEXT'),
        query('ALTER TABLE site_visit_events ADD COLUMN IF NOT EXISTS page_title TEXT'),
        query(
            "ALTER TABLE site_visit_events ADD COLUMN IF NOT EXISTS event_type TEXT NOT NULL DEFAULT 'page_view'"
        ),
        query('ALTER TABLE site_visit_events ADD COLUMN IF NOT EXISTS landing_path TEXT'),
        query('ALTER TABLE site_visit_events ADD COLUMN IF NOT EXISTS referrer_domain TEXT'),
        query('ALTER TABLE site_visit_events ADD COLUMN IF NOT EXISTS utm_source TEXT'),
        query('ALTER TABLE site_visit_events ADD COLUMN IF NOT EXISTS utm_medium TEXT'),
        query('ALTER TABLE site_visit_events ADD COLUMN IF NOT EXISTS utm_campaign TEXT'),
        query('ALTER TABLE site_visit_events ADD COLUMN IF NOT EXISTS utm_term TEXT'),
        query('ALTER TABLE site_visit_events ADD COLUMN IF NOT EXISTS utm_content TEXT'),
        query('ALTER TABLE site_visit_events ADD COLUMN IF NOT EXISTS language TEXT'),
        query('ALTER TABLE site_visit_events ADD COLUMN IF NOT EXISTS timezone TEXT'),
        query('ALTER TABLE site_visit_events ADD COLUMN IF NOT EXISTS user_agent TEXT'),
        query('ALTER TABLE site_visit_events ADD COLUMN IF NOT EXISTS platform TEXT'),
        query('ALTER TABLE site_visit_events ADD COLUMN IF NOT EXISTS viewport_width INTEGER'),
        query('ALTER TABLE site_visit_events ADD COLUMN IF NOT EXISTS viewport_height INTEGER'),
        query('ALTER TABLE site_visit_events ADD COLUMN IF NOT EXISTS screen_width INTEGER'),
        query('ALTER TABLE site_visit_events ADD COLUMN IF NOT EXISTS screen_height INTEGER'),
        query('ALTER TABLE site_visit_events ADD COLUMN IF NOT EXISTS color_depth INTEGER'),
        query('ALTER TABLE site_visit_events ADD COLUMN IF NOT EXISTS pixel_ratio_x100 INTEGER'),
        query(
            'ALTER TABLE site_visit_events ADD COLUMN IF NOT EXISTS hardware_concurrency INTEGER'
        ),
        query('ALTER TABLE site_visit_events ADD COLUMN IF NOT EXISTS device_memory_gb INTEGER'),
        query(
            'ALTER TABLE site_visit_events ADD COLUMN IF NOT EXISTS connection_effective_type TEXT'
        ),
        query('ALTER TABLE site_visit_events ADD COLUMN IF NOT EXISTS network_rtt_ms INTEGER'),
        query(
            'ALTER TABLE site_visit_events ADD COLUMN IF NOT EXISTS network_downlink_kbps INTEGER'
        ),
    ]);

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
        query(
            'CREATE INDEX IF NOT EXISTS site_visit_events_event_type_idx ON site_visit_events (event_type)'
        ),
        query(
            'CREATE INDEX IF NOT EXISTS site_visit_events_utm_source_idx ON site_visit_events (utm_source)'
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

function normalizeNullableInt(value: number | undefined, min: number, max: number): number | null {
    if (typeof value !== 'number' || !Number.isFinite(value)) return null;
    const integerValue = Math.round(value);
    if (integerValue < min || integerValue > max) return null;
    return integerValue;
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
        const fullPath = normalizeNullableValue(payload.fullPath, 1024);
        const queryString = normalizeNullableValue(payload.queryString, 1024);
        const pageTitle = normalizeNullableValue(payload.pageTitle, 512);
        const eventType = normalizeValue(payload.eventType, 'page_view', 64).toLowerCase();
        const landingPath = normalizeNullableValue(payload.landingPath, 512);
        const referrer = normalizeNullableValue(payload.referrer, 512);
        const referrerDomain = normalizeValue(payload.referrerDomain, 'direct', 256);
        const source = normalizeSource(payload.source);
        const utmSource = normalizeValue(payload.utmSource, 'direct', 128);
        const utmMedium = normalizeValue(payload.utmMedium, '(none)', 128);
        const utmCampaign = normalizeValue(payload.utmCampaign, '(none)', 256);
        const utmTerm = normalizeNullableValue(payload.utmTerm, 256);
        const utmContent = normalizeNullableValue(payload.utmContent, 256);
        const browser = normalizeNullableValue(payload.browser, 64);
        const operatingSystem = normalizeNullableValue(payload.operatingSystem, 64);
        const language = normalizeNullableValue(payload.language, 32);
        const timezone = normalizeNullableValue(payload.timezone, 64);
        const userAgent = normalizeNullableValue(payload.userAgent, 512);
        const platform = normalizeNullableValue(payload.platform, 64);
        const deviceType = normalizeNullableValue(payload.deviceType, 32);
        const screenResolution = normalizeNullableValue(payload.screenResolution, 32);
        const viewportWidth = normalizeNullableInt(payload.viewportWidth, 100, 10000);
        const viewportHeight = normalizeNullableInt(payload.viewportHeight, 100, 10000);
        const screenWidth = normalizeNullableInt(payload.screenWidth, 100, 12000);
        const screenHeight = normalizeNullableInt(payload.screenHeight, 100, 12000);
        const colorDepth = normalizeNullableInt(payload.colorDepth, 1, 64);
        const pixelRatioX100 = normalizeNullableInt(payload.pixelRatioX100, 10, 1000);
        const hardwareConcurrency = normalizeNullableInt(payload.hardwareConcurrency, 1, 256);
        const deviceMemoryGb = normalizeNullableInt(payload.deviceMemoryGb, 1, 2048);
        const connectionEffectiveType = normalizeNullableValue(payload.connectionEffectiveType, 16);
        const networkRttMs = normalizeNullableInt(payload.networkRttMs, 0, 120000);
        const networkDownlinkKbps = normalizeNullableInt(payload.networkDownlinkKbps, 0, 1000000);
        const rawCity = request.headers.get('x-vercel-ip-city') ?? undefined;
        const decodedCity = rawCity
            ? (() => {
                  try {
                      return decodeURIComponent(rawCity);
                  } catch {
                      return rawCity;
                  }
              })()
            : undefined;
        const country = normalizeNullableValue(
            request.headers.get('x-vercel-ip-country') ?? payload.countryHint ?? undefined,
            64
        );
        const city = normalizeNullableValue(decodedCity, 128);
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
                    full_path,
                    query_string,
                    page_title,
                    event_type,
                    visitor_id,
                    session_id,
                    landing_path,
                    referrer,
                    referrer_domain,
                    traffic_source,
                    utm_source,
                    utm_medium,
                    utm_campaign,
                    utm_term,
                    utm_content,
                    browser,
                    operating_system,
                    language,
                    timezone,
                    user_agent,
                    platform,
                    device_type,
                    screen_resolution,
                    viewport_width,
                    viewport_height,
                    screen_width,
                    screen_height,
                    color_depth,
                    pixel_ratio_x100,
                    hardware_concurrency,
                    device_memory_gb,
                    connection_effective_type,
                    network_rtt_ms,
                    network_downlink_kbps,
                    country,
                    city,
                    is_conversion,
                    updated_at
                )
                VALUES ($1, NOW(), $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21, $22, $23, $24, $25, $26, $27, $28, $29, $30, $31, $32, $33, $34, $35, $36, $37, $38, $39, NOW())`,
                [
                    today,
                    currentPath,
                    fullPath,
                    queryString,
                    pageTitle,
                    eventType,
                    visitorId,
                    sessionId,
                    landingPath,
                    referrer,
                    referrerDomain,
                    source,
                    utmSource,
                    utmMedium,
                    utmCampaign,
                    utmTerm,
                    utmContent,
                    browser,
                    operatingSystem,
                    language,
                    timezone,
                    userAgent,
                    platform,
                    deviceType,
                    screenResolution,
                    viewportWidth,
                    viewportHeight,
                    screenWidth,
                    screenHeight,
                    colorDepth,
                    pixelRatioX100,
                    hardwareConcurrency,
                    deviceMemoryGb,
                    connectionEffectiveType,
                    networkRttMs,
                    networkDownlinkKbps,
                    country,
                    city,
                    isConversion,
                ]
            ),
        ]);

        invalidateDashboardContent();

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
