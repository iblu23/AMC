import { NextRequest } from 'next/server';
import jwt from 'jsonwebtoken';
import { query, error } from '@/db/drizzle';
import { log } from '@/lib/logger';
import { methodNotAllowed } from '../../_lib/methodNotAllowed';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type JwtPayload = {
    id: number;
    email: string;
    role: string;
    iat?: number;
    exp?: number;
};

type OverviewRow = {
    total_visitors: string | number | null;
    page_views: string | number | null;
    avg_session_duration_seconds: string | number | null;
    bounce_rate_percent: string | number | null;
};

type TrendRow = {
    period: string;
    visitors: string | number | null;
    page_views: string | number | null;
};

type BreakdownRow = {
    key: string | null;
    visitors: string | number | null;
    page_views: string | number | null;
};

type SourceRow = {
    source: string | null;
    sessions: string | number | null;
    conversions: string | number | null;
};

type RealtimePageRow = {
    path: string | null;
    active_users: string | number | null;
};

type GeoRow = {
    country: string | null;
    city: string | null;
    users: string | number | null;
};

type VisitorFirstSeenRow = {
    visitor_id: string;
    first_date: string;
};

type VisitorActivityRow = {
    visitor_id: string;
    event_date: string;
};

function getJwtSecret(): string | null {
    const secret = process.env.JWT_SECRET;
    if (secret) return secret;
    if (process.env.NODE_ENV !== 'production') {
        return 'dev-only-insecure-fallback-do-not-use-in-production';
    }
    return null;
}

function getBearerToken(request: NextRequest): string | null {
    const auth = request.headers.get('authorization');
    if (!auth) return null;
    const [scheme, token] = auth.split(' ');
    if (scheme !== 'Bearer' || !token) return null;
    return token;
}

function getCookieToken(request: NextRequest): string | null {
    const cookieHeader = request.headers.get('cookie') ?? '';
    const cookies = cookieHeader
        .split(';')
        .map((item) => item.trim())
        .filter(Boolean);

    for (const cookie of cookies) {
        const [name, ...valueParts] = cookie.split('=');
        if (name === 'admin_token') {
            return decodeURIComponent(valueParts.join('='));
        }
    }

    return null;
}

function getAuthToken(request: NextRequest): string | null {
    return getBearerToken(request) ?? getCookieToken(request);
}

function parseNumber(value: string | number | null | undefined): number {
    if (typeof value === 'number') return value;
    if (typeof value === 'string') return Number.parseFloat(value) || 0;
    return 0;
}

function asDateInput(value: string | null): string | null {
    if (!value) return null;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
    return value;
}

function formatIsoDate(date: Date): string {
    return date.toISOString().split('T')[0];
}

function addDays(date: Date, days: number): Date {
    const next = new Date(date);
    next.setDate(next.getDate() + days);
    return next;
}

function getStartOfWeek(dateString: string): string {
    const date = new Date(`${dateString}T00:00:00.000Z`);
    const day = date.getUTCDay();
    const diffToMonday = day === 0 ? -6 : 1 - day;
    date.setUTCDate(date.getUTCDate() + diffToMonday);
    return formatIsoDate(date);
}

function getStartOfMonth(dateString: string): string {
    return `${dateString.slice(0, 7)}-01`;
}

function getDateDifferenceInDays(from: string, to: string): number {
    const fromDate = new Date(`${from}T00:00:00.000Z`).getTime();
    const toDate = new Date(`${to}T00:00:00.000Z`).getTime();
    return Math.floor((toDate - fromDate) / (24 * 60 * 60 * 1000));
}

function getMonthDifference(from: string, to: string): number {
    const [fromYear, fromMonth] = from.split('-').map(Number);
    const [toYear, toMonth] = to.split('-').map(Number);
    return (toYear - fromYear) * 12 + (toMonth - fromMonth);
}

function normalizeLabel(value: string | null | undefined, fallback = 'Unknown'): string {
    if (!value) return fallback;
    const normalized = value.trim();
    return normalized.length ? normalized : fallback;
}

function calculateRetentionByPeriod(
    firstSeenRows: VisitorFirstSeenRow[],
    activityRows: VisitorActivityRow[],
    period: 'daily' | 'weekly' | 'monthly',
    maxOffset: number
) {
    const cohorts = new Map<string, Set<string>>();
    const activityByVisitor = new Map<string, Set<string>>();

    for (const row of firstSeenRows) {
        const firstDate = row.first_date;
        const cohortKey =
            period === 'daily'
                ? firstDate
                : period === 'weekly'
                  ? getStartOfWeek(firstDate)
                  : getStartOfMonth(firstDate);

        if (!cohorts.has(cohortKey)) cohorts.set(cohortKey, new Set<string>());
        cohorts.get(cohortKey)?.add(row.visitor_id);
    }

    for (const row of activityRows) {
        const normalizedDate =
            period === 'daily'
                ? row.event_date
                : period === 'weekly'
                  ? getStartOfWeek(row.event_date)
                  : getStartOfMonth(row.event_date);
        if (!activityByVisitor.has(row.visitor_id))
            activityByVisitor.set(row.visitor_id, new Set());
        activityByVisitor.get(row.visitor_id)?.add(normalizedDate);
    }

    const sortedCohorts = Array.from(cohorts.entries()).sort((a, b) => a[0].localeCompare(b[0]));

    const rows = sortedCohorts.slice(-8).map(([cohortDate, visitors]) => {
        const size = visitors.size;
        const retention: number[] = [];

        for (let offset = 0; offset <= maxOffset; offset += 1) {
            let retained = 0;
            for (const visitor of visitors) {
                const activePeriods = activityByVisitor.get(visitor);
                if (!activePeriods) continue;

                const hasActivity = Array.from(activePeriods).some((activePeriod) => {
                    if (period === 'daily') {
                        return getDateDifferenceInDays(cohortDate, activePeriod) === offset;
                    }
                    if (period === 'weekly') {
                        return (
                            Math.floor(getDateDifferenceInDays(cohortDate, activePeriod) / 7) ===
                            offset
                        );
                    }
                    return getMonthDifference(cohortDate, activePeriod) === offset;
                });

                if (hasActivity) retained += 1;
            }

            retention.push(size > 0 ? Number(((retained / size) * 100).toFixed(1)) : 0);
        }

        const periodOneRetention = retention[1] ?? 0;
        const churnRate = Number((100 - periodOneRetention).toFixed(1));

        return {
            cohort: cohortDate,
            users: size,
            retention,
            churnRate,
        };
    });

    const averageChurnRate =
        rows.length > 0
            ? Number((rows.reduce((acc, row) => acc + row.churnRate, 0) / rows.length).toFixed(1))
            : 0;

    return {
        rows,
        averageChurnRate,
    };
}

export async function GET(request: NextRequest) {
    const jwtSecret = getJwtSecret();
    if (!jwtSecret) return error('Server configuration error: JWT_SECRET not set', 500);

    const token = getAuthToken(request);
    if (!token) return error('No token provided', 401);

    try {
        jwt.verify(token, jwtSecret) as JwtPayload;
    } catch {
        return error('Invalid or expired token', 401);
    }

    try {
        const { searchParams } = request.nextUrl;

        const endDate = asDateInput(searchParams.get('endDate')) ?? formatIsoDate(new Date());
        const defaultStartDate = formatIsoDate(addDays(new Date(`${endDate}T00:00:00.000Z`), -29));
        const startDate = asDateInput(searchParams.get('startDate')) ?? defaultStartDate;

        const fromDate = startDate <= endDate ? startDate : endDate;
        const toDate = startDate <= endDate ? endDate : startDate;

        let overview = {
            totalVisitors: 0,
            pageViews: 0,
            averageSessionDurationSeconds: 0,
            bounceRate: 0,
        };

        let trends: Array<{ date: string; visitors: number; pageViews: number }> = [];
        let browsers: Array<{
            name: string;
            visitors: number;
            pageViews: number;
            percentage: number;
        }> = [];
        let operatingSystems: Array<{
            name: string;
            visitors: number;
            pageViews: number;
            percentage: number;
        }> = [];
        let devices: Array<{
            name: string;
            visitors: number;
            pageViews: number;
            percentage: number;
        }> = [];
        let screenResolutions: Array<{
            name: string;
            visitors: number;
            pageViews: number;
            percentage: number;
        }> = [];
        let trafficSources: Array<{
            source: string;
            sessions: number;
            conversions: number;
            conversionRate: number;
        }> = [];
        let realtime = {
            activeUsers: 0,
            activePages: [] as Array<{ path: string; users: number }>,
        };
        const geography = {
            countries: [] as Array<{ country: string; users: number; percentage: number }>,
            cities: [] as Array<{ city: string; country: string; users: number }>,
            heatMap: [] as Array<{ country: string; city: string; intensity: number }>,
        };

        const [{ rows: overviewRows }, { rows: trendRows }] = await Promise.all([
            query<OverviewRow>(
                `WITH sessions AS (
                    SELECT
                        session_id,
                        COUNT(*) AS event_count,
                        EXTRACT(EPOCH FROM (MAX(event_at) - MIN(event_at))) AS duration_seconds
                    FROM site_visit_events
                    WHERE event_date BETWEEN $1 AND $2
                    GROUP BY session_id
                )
                SELECT
                    COUNT(DISTINCT visitor_id) AS total_visitors,
                    COUNT(*) AS page_views,
                    COALESCE((SELECT AVG(duration_seconds) FROM sessions), 0) AS avg_session_duration_seconds,
                    COALESCE(
                        (SELECT AVG(CASE WHEN event_count <= 1 THEN 100.0 ELSE 0 END) FROM sessions),
                        0
                    ) AS bounce_rate_percent
                FROM site_visit_events
                WHERE event_date BETWEEN $1 AND $2`,
                [fromDate, toDate]
            ),
            query<TrendRow>(
                `SELECT
                    event_date AS period,
                    COUNT(DISTINCT visitor_id) AS visitors,
                    COUNT(*) AS page_views
                FROM site_visit_events
                WHERE event_date BETWEEN $1 AND $2
                GROUP BY event_date
                ORDER BY event_date ASC`,
                [fromDate, toDate]
            ),
        ]);

        const overviewRow = overviewRows[0];
        overview = {
            totalVisitors: parseNumber(overviewRow?.total_visitors),
            pageViews: parseNumber(overviewRow?.page_views),
            averageSessionDurationSeconds: Math.round(
                parseNumber(overviewRow?.avg_session_duration_seconds)
            ),
            bounceRate: Number(parseNumber(overviewRow?.bounce_rate_percent).toFixed(1)),
        };

        trends = trendRows.map((row) => ({
            date: row.period,
            visitors: parseNumber(row.visitors),
            pageViews: parseNumber(row.page_views),
        }));

        const totalVisitors = Math.max(overview.totalVisitors, 1);

        const [browserRows, osRows, deviceRows, resolutionRows, sourceRows, realtimeRows, geoRows] =
            await Promise.all([
                query<BreakdownRow>(
                    `SELECT
                        browser AS key,
                        COUNT(DISTINCT visitor_id) AS visitors,
                        COUNT(*) AS page_views
                    FROM site_visit_events
                    WHERE event_date BETWEEN $1 AND $2
                    GROUP BY browser
                    ORDER BY visitors DESC
                    LIMIT 8`,
                    [fromDate, toDate]
                ),
                query<BreakdownRow>(
                    `SELECT
                        operating_system AS key,
                        COUNT(DISTINCT visitor_id) AS visitors,
                        COUNT(*) AS page_views
                    FROM site_visit_events
                    WHERE event_date BETWEEN $1 AND $2
                    GROUP BY operating_system
                    ORDER BY visitors DESC
                    LIMIT 8`,
                    [fromDate, toDate]
                ),
                query<BreakdownRow>(
                    `SELECT
                        device_type AS key,
                        COUNT(DISTINCT visitor_id) AS visitors,
                        COUNT(*) AS page_views
                    FROM site_visit_events
                    WHERE event_date BETWEEN $1 AND $2
                    GROUP BY device_type
                    ORDER BY visitors DESC
                    LIMIT 8`,
                    [fromDate, toDate]
                ),
                query<BreakdownRow>(
                    `SELECT
                        screen_resolution AS key,
                        COUNT(DISTINCT visitor_id) AS visitors,
                        COUNT(*) AS page_views
                    FROM site_visit_events
                    WHERE event_date BETWEEN $1 AND $2
                    GROUP BY screen_resolution
                    ORDER BY visitors DESC
                    LIMIT 10`,
                    [fromDate, toDate]
                ),
                query<SourceRow>(
                    `SELECT
                        traffic_source AS source,
                        COUNT(DISTINCT session_id) AS sessions,
                        COUNT(DISTINCT CASE WHEN is_conversion THEN session_id END) AS conversions
                    FROM site_visit_events
                    WHERE event_date BETWEEN $1 AND $2
                    GROUP BY traffic_source
                    ORDER BY sessions DESC`,
                    [fromDate, toDate]
                ),
                query<RealtimePageRow>(
                    `SELECT
                        path,
                        COUNT(DISTINCT visitor_id) AS active_users
                    FROM site_visit_events
                    WHERE event_at >= NOW() - INTERVAL '5 minutes'
                    GROUP BY path
                    ORDER BY active_users DESC
                    LIMIT 10`
                ),
                query<GeoRow>(
                    `SELECT
                        country,
                        city,
                        COUNT(DISTINCT visitor_id) AS users
                    FROM site_visit_events
                    WHERE event_date BETWEEN $1 AND $2
                    GROUP BY country, city
                    ORDER BY users DESC
                    LIMIT 100`,
                    [fromDate, toDate]
                ),
            ]);

        browsers = browserRows.rows.map((row) => {
            const visitors = parseNumber(row.visitors);
            return {
                name: normalizeLabel(row.key),
                visitors,
                pageViews: parseNumber(row.page_views),
                percentage: Number(((visitors / totalVisitors) * 100).toFixed(1)),
            };
        });

        operatingSystems = osRows.rows.map((row) => {
            const visitors = parseNumber(row.visitors);
            return {
                name: normalizeLabel(row.key),
                visitors,
                pageViews: parseNumber(row.page_views),
                percentage: Number(((visitors / totalVisitors) * 100).toFixed(1)),
            };
        });

        devices = deviceRows.rows.map((row) => {
            const visitors = parseNumber(row.visitors);
            return {
                name: normalizeLabel(row.key),
                visitors,
                pageViews: parseNumber(row.page_views),
                percentage: Number(((visitors / totalVisitors) * 100).toFixed(1)),
            };
        });

        screenResolutions = resolutionRows.rows.map((row) => {
            const visitors = parseNumber(row.visitors);
            return {
                name: normalizeLabel(row.key),
                visitors,
                pageViews: parseNumber(row.page_views),
                percentage: Number(((visitors / totalVisitors) * 100).toFixed(1)),
            };
        });

        trafficSources = sourceRows.rows.map((row) => {
            const sessions = parseNumber(row.sessions);
            const conversions = parseNumber(row.conversions);
            return {
                source: normalizeLabel(row.source, 'direct'),
                sessions,
                conversions,
                conversionRate:
                    sessions > 0 ? Number(((conversions / sessions) * 100).toFixed(1)) : 0,
            };
        });

        realtime = {
            activeUsers: realtimeRows.rows.reduce(
                (acc, row) => acc + parseNumber(row.active_users),
                0
            ),
            activePages: realtimeRows.rows.map((row) => ({
                path: normalizeLabel(row.path, '/'),
                users: parseNumber(row.active_users),
            })),
        };

        const countryMap = new Map<string, number>();
        geography.cities = geoRows.rows.slice(0, 15).map((row) => {
            const users = parseNumber(row.users);
            const country = normalizeLabel(row.country);
            countryMap.set(country, (countryMap.get(country) ?? 0) + users);
            return {
                city: normalizeLabel(row.city),
                country,
                users,
            };
        });

        const geoTotal = Math.max(
            geography.cities.reduce((acc, city) => acc + city.users, 0),
            1
        );

        geography.countries = Array.from(countryMap.entries())
            .map(([country, users]) => ({
                country,
                users,
                percentage: Number(((users / geoTotal) * 100).toFixed(1)),
            }))
            .sort((a, b) => b.users - a.users)
            .slice(0, 12);

        geography.heatMap = geography.cities.map((city) => ({
            country: city.country,
            city: city.city,
            intensity: Number(((city.users / geoTotal) * 100).toFixed(1)),
        }));

        const [{ rows: firstSeenRows }, { rows: activityRows }] = await Promise.all([
            query<VisitorFirstSeenRow>(
                `SELECT visitor_id, MIN(event_date) AS first_date
                FROM site_visit_events
                GROUP BY visitor_id
                HAVING MIN(event_date) BETWEEN $1 AND $2`,
                [fromDate, toDate]
            ),
            query<VisitorActivityRow>(
                `SELECT DISTINCT visitor_id, event_date
                FROM site_visit_events
                WHERE event_date BETWEEN $1 AND $2`,
                [fromDate, toDate]
            ),
        ]);

        const dailyRetention = calculateRetentionByPeriod(firstSeenRows, activityRows, 'daily', 6);
        const weeklyRetention = calculateRetentionByPeriod(
            firstSeenRows,
            activityRows,
            'weekly',
            7
        );
        const monthlyRetention = calculateRetentionByPeriod(
            firstSeenRows,
            activityRows,
            'monthly',
            5
        );

        return Response.json(
            {
                success: true,
                data: {
                    dateRange: {
                        startDate: fromDate,
                        endDate: toDate,
                    },
                    overview,
                    trends,
                    retention: {
                        daily: dailyRetention,
                        weekly: weeklyRetention,
                        monthly: monthlyRetention,
                        churn: {
                            daily: dailyRetention.averageChurnRate,
                            weekly: weeklyRetention.averageChurnRate,
                            monthly: monthlyRetention.averageChurnRate,
                        },
                    },
                    browserDevice: {
                        browsers,
                        operatingSystems,
                        devices,
                        screenResolutions,
                    },
                    trafficSources,
                    realtime,
                    geography,
                },
            },
            {
                headers: {
                    'Cache-Control': 'private, max-age=15, stale-while-revalidate=45',
                },
            }
        );
    } catch (e) {
        const pgError = e as { code?: string };

        if (pgError.code === '42P01' || pgError.code === '42703') {
            return Response.json({
                success: true,
                data: {
                    dateRange: {
                        startDate: formatIsoDate(addDays(new Date(), -29)),
                        endDate: formatIsoDate(new Date()),
                    },
                    overview: {
                        totalVisitors: 0,
                        pageViews: 0,
                        averageSessionDurationSeconds: 0,
                        bounceRate: 0,
                    },
                    trends: [],
                    retention: {
                        daily: { rows: [], averageChurnRate: 0 },
                        weekly: { rows: [], averageChurnRate: 0 },
                        monthly: { rows: [], averageChurnRate: 0 },
                        churn: { daily: 0, weekly: 0, monthly: 0 },
                    },
                    browserDevice: {
                        browsers: [],
                        operatingSystems: [],
                        devices: [],
                        screenResolutions: [],
                    },
                    trafficSources: [],
                    realtime: {
                        activeUsers: 0,
                        activePages: [],
                    },
                    geography: {
                        countries: [],
                        cities: [],
                        heatMap: [],
                    },
                },
            });
        }

        log.error('Dashboard analytics error', {
            route: '/api/dashboard/analytics',
            error: e,
        });
        return error('Failed to fetch dashboard analytics', 500);
    }
}

export const POST = methodNotAllowed('POST');
export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
