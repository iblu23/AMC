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

type AdvancedBreakdownRow = {
    key: string | null;
    sessions: string | number | null;
    conversions: string | number | null;
};

type OrganicTrendRow = {
    period: string;
    sessions: string | number | null;
    visitors: string | number | null;
    conversions: string | number | null;
};

type BounceRateTrendRow = {
    period: string;
    bounce_rate: string | number | null;
    total_sessions: string | number | null;
};

type SessionDurationTrendRow = {
    period: string;
    avg_duration_seconds: string | number | null;
    median_duration_seconds: string | number | null;
};

type GeoGrowthRow = {
    period: string;
    country: string | null;
    visitors: string | number | null;
};

type VisitorFirstSeenRow = {
    visitor_id: string;
    first_date: string;
};

type VisitorActivityRow = {
    visitor_id: string;
    event_date: string;
};

type DataQualityRow = {
    total_events: string | number | null;
    full_path_present: string | number | null;
    referrer_domain_present: string | number | null;
    utm_source_present: string | number | null;
    utm_campaign_present: string | number | null;
    language_present: string | number | null;
    timezone_present: string | number | null;
    browser_present: string | number | null;
    operating_system_present: string | number | null;
    device_type_present: string | number | null;
    screen_resolution_present: string | number | null;
    landing_path_present: string | number | null;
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

function buildEmptyAnalyticsPayload(startDate: string, endDate: string) {
    return {
        dateRange: {
            startDate,
            endDate,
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
        advanced: {
            attribution: {
                utmSources: [],
                utmCampaigns: [],
                referrerDomains: [],
            },
            audience: {
                languages: [],
                timezones: [],
            },
            journeys: {
                landingPages: [],
            },
        },
        dataQuality: {
            totalEvents: 0,
            completenessScore: 0,
            fields: [],
        },
        organicTraffic: [],
        bounceRateTrend: [],
        sessionDurationTrend: [],
        geographicGrowth: [],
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
        const advanced = {
            attribution: {
                utmSources: [] as Array<{
                    name: string;
                    sessions: number;
                    conversions: number;
                    conversionRate: number;
                }>,
                utmCampaigns: [] as Array<{
                    name: string;
                    sessions: number;
                    conversions: number;
                    conversionRate: number;
                }>,
                referrerDomains: [] as Array<{
                    name: string;
                    sessions: number;
                    conversions: number;
                    conversionRate: number;
                }>,
            },
            audience: {
                languages: [] as Array<{
                    name: string;
                    sessions: number;
                    conversions: number;
                    conversionRate: number;
                }>,
                timezones: [] as Array<{
                    name: string;
                    sessions: number;
                    conversions: number;
                    conversionRate: number;
                }>,
            },
            journeys: {
                landingPages: [] as Array<{
                    name: string;
                    sessions: number;
                    conversions: number;
                    conversionRate: number;
                }>,
            },
        };
        let dataQuality = {
            totalEvents: 0,
            completenessScore: 0,
            fields: [] as Array<{
                field: string;
                present: number;
                missing: number;
                completeness: number;
            }>,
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
                                            AND COALESCE(event_type, 'page_view') = 'page_view'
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
                                WHERE event_date BETWEEN $1 AND $2
                                    AND COALESCE(event_type, 'page_view') = 'page_view'`,
                [fromDate, toDate]
            ),
            query<TrendRow>(
                `SELECT
                    event_date AS period,
                    COUNT(DISTINCT visitor_id) AS visitors,
                    COUNT(*) AS page_views
                FROM site_visit_events
                                WHERE event_date BETWEEN $1 AND $2
                                    AND COALESCE(event_type, 'page_view') = 'page_view'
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

        const toAdvancedRows = (rows: AdvancedBreakdownRow[]) =>
            rows.map((row) => {
                const sessions = parseNumber(row.sessions);
                const conversions = parseNumber(row.conversions);
                return {
                    name: normalizeLabel(row.key),
                    sessions,
                    conversions,
                    conversionRate:
                        sessions > 0 ? Number(((conversions / sessions) * 100).toFixed(1)) : 0,
                };
            });

        const [
            browserRows,
            osRows,
            deviceRows,
            resolutionRows,
            sourceRows,
            realtimeRows,
            geoRows,
            utmSourceRows,
            utmCampaignRows,
            referrerDomainRows,
            languageRows,
            timezoneRows,
            landingPageRows,
        ] = await Promise.all([
            query<BreakdownRow>(
                `SELECT
                        browser AS key,
                        COUNT(DISTINCT visitor_id) AS visitors,
                        COUNT(*) AS page_views
                    FROM site_visit_events
                    WHERE event_date BETWEEN $1 AND $2
                      AND COALESCE(event_type, 'page_view') = 'page_view'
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
                                            AND COALESCE(event_type, 'page_view') = 'page_view'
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
                                            AND COALESCE(event_type, 'page_view') = 'page_view'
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
                                            AND COALESCE(event_type, 'page_view') = 'page_view'
                    GROUP BY screen_resolution
                    ORDER BY visitors DESC
                    LIMIT 10`,
                [fromDate, toDate]
            ),
            query<SourceRow>(
                `SELECT
                        traffic_source AS source,
                        COUNT(DISTINCT session_id) AS sessions,
                                                COUNT(DISTINCT CASE WHEN is_conversion = 1 THEN session_id END) AS conversions
                    FROM site_visit_events
                    WHERE event_date BETWEEN $1 AND $2
                                            AND COALESCE(event_type, 'page_view') = 'page_view'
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
                                            AND COALESCE(event_type, 'page_view') = 'page_view'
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
                      AND COALESCE(event_type, 'page_view') = 'page_view'
                    GROUP BY country, city
                    ORDER BY users DESC
                    LIMIT 100`,
                [fromDate, toDate]
            ),
            query<AdvancedBreakdownRow>(
                `SELECT
                        utm_source AS key,
                        COUNT(DISTINCT session_id) AS sessions,
                        COUNT(DISTINCT CASE WHEN is_conversion = 1 THEN session_id END) AS conversions
                    FROM site_visit_events
                    WHERE event_date BETWEEN $1 AND $2
                      AND COALESCE(event_type, 'page_view') = 'page_view'
                      AND utm_source IS NOT NULL
                      AND utm_source <> ''
                    GROUP BY utm_source
                    ORDER BY sessions DESC
                    LIMIT 10`,
                [fromDate, toDate]
            ),
            query<AdvancedBreakdownRow>(
                `SELECT
                        utm_campaign AS key,
                        COUNT(DISTINCT session_id) AS sessions,
                        COUNT(DISTINCT CASE WHEN is_conversion = 1 THEN session_id END) AS conversions
                    FROM site_visit_events
                    WHERE event_date BETWEEN $1 AND $2
                      AND COALESCE(event_type, 'page_view') = 'page_view'
                      AND utm_campaign IS NOT NULL
                      AND utm_campaign <> ''
                    GROUP BY utm_campaign
                    ORDER BY sessions DESC
                    LIMIT 10`,
                [fromDate, toDate]
            ),
            query<AdvancedBreakdownRow>(
                `SELECT
                        referrer_domain AS key,
                        COUNT(DISTINCT session_id) AS sessions,
                        COUNT(DISTINCT CASE WHEN is_conversion = 1 THEN session_id END) AS conversions
                    FROM site_visit_events
                    WHERE event_date BETWEEN $1 AND $2
                      AND COALESCE(event_type, 'page_view') = 'page_view'
                      AND referrer_domain IS NOT NULL
                      AND referrer_domain <> ''
                    GROUP BY referrer_domain
                    ORDER BY sessions DESC
                    LIMIT 10`,
                [fromDate, toDate]
            ),
            query<AdvancedBreakdownRow>(
                `SELECT
                        language AS key,
                        COUNT(DISTINCT session_id) AS sessions,
                        COUNT(DISTINCT CASE WHEN is_conversion = 1 THEN session_id END) AS conversions
                    FROM site_visit_events
                    WHERE event_date BETWEEN $1 AND $2
                      AND COALESCE(event_type, 'page_view') = 'page_view'
                      AND language IS NOT NULL
                      AND language <> ''
                    GROUP BY language
                    ORDER BY sessions DESC
                    LIMIT 10`,
                [fromDate, toDate]
            ),
            query<AdvancedBreakdownRow>(
                `SELECT
                        timezone AS key,
                        COUNT(DISTINCT session_id) AS sessions,
                        COUNT(DISTINCT CASE WHEN is_conversion = 1 THEN session_id END) AS conversions
                    FROM site_visit_events
                    WHERE event_date BETWEEN $1 AND $2
                      AND COALESCE(event_type, 'page_view') = 'page_view'
                      AND timezone IS NOT NULL
                      AND timezone <> ''
                    GROUP BY timezone
                    ORDER BY sessions DESC
                    LIMIT 10`,
                [fromDate, toDate]
            ),
            query<AdvancedBreakdownRow>(
                `SELECT
                        landing_path AS key,
                        COUNT(DISTINCT session_id) AS sessions,
                        COUNT(DISTINCT CASE WHEN is_conversion = 1 THEN session_id END) AS conversions
                    FROM site_visit_events
                    WHERE event_date BETWEEN $1 AND $2
                      AND COALESCE(event_type, 'page_view') = 'page_view'
                      AND landing_path IS NOT NULL
                      AND landing_path <> ''
                    GROUP BY landing_path
                    ORDER BY sessions DESC
                    LIMIT 10`,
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

        advanced.attribution.utmSources = toAdvancedRows(utmSourceRows.rows);
        advanced.attribution.utmCampaigns = toAdvancedRows(utmCampaignRows.rows);
        advanced.attribution.referrerDomains = toAdvancedRows(referrerDomainRows.rows);
        advanced.audience.languages = toAdvancedRows(languageRows.rows);
        advanced.audience.timezones = toAdvancedRows(timezoneRows.rows);
        advanced.journeys.landingPages = toAdvancedRows(landingPageRows.rows);

        const { rows: dataQualityRows } = await query<DataQualityRow>(
            `SELECT
                COUNT(*) AS total_events,
                SUM(CASE WHEN full_path IS NOT NULL AND full_path <> '' THEN 1 ELSE 0 END) AS full_path_present,
                SUM(CASE WHEN referrer_domain IS NOT NULL AND referrer_domain <> '' THEN 1 ELSE 0 END) AS referrer_domain_present,
                SUM(CASE WHEN utm_source IS NOT NULL AND utm_source <> '' THEN 1 ELSE 0 END) AS utm_source_present,
                SUM(CASE WHEN utm_campaign IS NOT NULL AND utm_campaign <> '' THEN 1 ELSE 0 END) AS utm_campaign_present,
                SUM(CASE WHEN language IS NOT NULL AND language <> '' THEN 1 ELSE 0 END) AS language_present,
                SUM(CASE WHEN timezone IS NOT NULL AND timezone <> '' THEN 1 ELSE 0 END) AS timezone_present,
                SUM(CASE WHEN browser IS NOT NULL AND browser <> '' THEN 1 ELSE 0 END) AS browser_present,
                SUM(CASE WHEN operating_system IS NOT NULL AND operating_system <> '' THEN 1 ELSE 0 END) AS operating_system_present,
                SUM(CASE WHEN device_type IS NOT NULL AND device_type <> '' THEN 1 ELSE 0 END) AS device_type_present,
                SUM(CASE WHEN screen_resolution IS NOT NULL AND screen_resolution <> '' THEN 1 ELSE 0 END) AS screen_resolution_present,
                SUM(CASE WHEN landing_path IS NOT NULL AND landing_path <> '' THEN 1 ELSE 0 END) AS landing_path_present
            FROM site_visit_events
            WHERE event_date BETWEEN $1 AND $2
              AND COALESCE(event_type, 'page_view') = 'page_view'`,
            [fromDate, toDate]
        );

        const qualityRow = dataQualityRows[0];
        const totalEvents = parseNumber(qualityRow?.total_events);
        const qualityFields = [
            { field: 'fullPath', present: parseNumber(qualityRow?.full_path_present) },
            { field: 'referrerDomain', present: parseNumber(qualityRow?.referrer_domain_present) },
            { field: 'utmSource', present: parseNumber(qualityRow?.utm_source_present) },
            { field: 'utmCampaign', present: parseNumber(qualityRow?.utm_campaign_present) },
            { field: 'language', present: parseNumber(qualityRow?.language_present) },
            { field: 'timezone', present: parseNumber(qualityRow?.timezone_present) },
            { field: 'browser', present: parseNumber(qualityRow?.browser_present) },
            {
                field: 'operatingSystem',
                present: parseNumber(qualityRow?.operating_system_present),
            },
            { field: 'deviceType', present: parseNumber(qualityRow?.device_type_present) },
            {
                field: 'screenResolution',
                present: parseNumber(qualityRow?.screen_resolution_present),
            },
            { field: 'landingPath', present: parseNumber(qualityRow?.landing_path_present) },
        ].map((item) => {
            const missing = Math.max(0, totalEvents - item.present);
            return {
                field: item.field,
                present: item.present,
                missing,
                completeness:
                    totalEvents > 0 ? Number(((item.present / totalEvents) * 100).toFixed(1)) : 0,
            };
        });

        const completenessScore =
            qualityFields.length > 0
                ? Number(
                      (
                          qualityFields.reduce((acc, item) => acc + item.completeness, 0) /
                          qualityFields.length
                      ).toFixed(1)
                  )
                : 0;

        dataQuality = {
            totalEvents,
            completenessScore,
            fields: qualityFields,
        };

        const [
            { rows: organicTrendRows },
            { rows: bounceRateTrendRows },
            { rows: sessionDurationTrendRows },
            { rows: geoGrowthRows },
        ] = await Promise.all([
            query<OrganicTrendRow>(
                `SELECT
                    event_date AS period,
                    COUNT(DISTINCT session_id) AS sessions,
                    COUNT(DISTINCT visitor_id) AS visitors,
                    COUNT(DISTINCT CASE WHEN is_conversion = 1 THEN session_id END) AS conversions
                FROM site_visit_events
                WHERE event_date BETWEEN $1 AND $2
                  AND COALESCE(event_type, 'page_view') = 'page_view'
                  AND traffic_source = 'organic'
                GROUP BY event_date
                ORDER BY event_date ASC`,
                [fromDate, toDate]
            ),
            query<BounceRateTrendRow>(
                `WITH daily_sessions AS (
                    SELECT
                        event_date,
                        session_id,
                        COUNT(*) AS event_count
                    FROM site_visit_events
                    WHERE event_date BETWEEN $1 AND $2
                      AND COALESCE(event_type, 'page_view') = 'page_view'
                    GROUP BY event_date, session_id
                )
                SELECT
                    event_date AS period,
                    AVG(CASE WHEN event_count <= 1 THEN 100.0 ELSE 0 END) AS bounce_rate,
                    COUNT(*) AS total_sessions
                FROM daily_sessions
                GROUP BY event_date
                ORDER BY event_date ASC`,
                [fromDate, toDate]
            ),
            query<SessionDurationTrendRow>(
                `WITH daily_sessions AS (
                    SELECT
                        event_date,
                        session_id,
                        EXTRACT(EPOCH FROM (MAX(event_at) - MIN(event_at))) AS duration_seconds
                    FROM site_visit_events
                    WHERE event_date BETWEEN $1 AND $2
                      AND COALESCE(event_type, 'page_view') = 'page_view'
                    GROUP BY event_date, session_id
                    HAVING COUNT(*) > 1
                )
                SELECT
                    event_date AS period,
                    AVG(duration_seconds) AS avg_duration_seconds,
                    PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY duration_seconds) AS median_duration_seconds
                FROM daily_sessions
                GROUP BY event_date
                ORDER BY event_date ASC`,
                [fromDate, toDate]
            ),
            query<GeoGrowthRow>(
                `SELECT
                    event_date AS period,
                    country,
                    COUNT(DISTINCT visitor_id) AS visitors
                FROM site_visit_events
                WHERE event_date BETWEEN $1 AND $2
                  AND COALESCE(event_type, 'page_view') = 'page_view'
                  AND country IS NOT NULL
                  AND country <> ''
                GROUP BY event_date, country
                ORDER BY event_date ASC, visitors DESC`,
                [fromDate, toDate]
            ),
        ]);

        const organicTraffic = organicTrendRows.map((row) => ({
            date: row.period,
            sessions: parseNumber(row.sessions),
            visitors: parseNumber(row.visitors),
            conversions: parseNumber(row.conversions),
        }));

        const bounceRateTrend = bounceRateTrendRows.map((row) => ({
            date: row.period,
            bounceRate: Number(parseNumber(row.bounce_rate).toFixed(1)),
            totalSessions: parseNumber(row.total_sessions),
        }));

        const sessionDurationTrend = sessionDurationTrendRows.map((row) => ({
            date: row.period,
            avgDurationSeconds: Math.round(parseNumber(row.avg_duration_seconds)),
            medianDurationSeconds: Math.round(parseNumber(row.median_duration_seconds)),
        }));

        const geoGrowthMap = new Map<string, Map<string, number>>();
        for (const row of geoGrowthRows) {
            const country = normalizeLabel(row.country);
            const date = row.period;
            if (!geoGrowthMap.has(date)) geoGrowthMap.set(date, new Map());
            const dayMap = geoGrowthMap.get(date)!;
            dayMap.set(country, (dayMap.get(country) ?? 0) + parseNumber(row.visitors));
        }

        const geographicGrowth = Array.from(geoGrowthMap.entries())
            .sort((a, b) => a[0].localeCompare(b[0]))
            .map(([date, countryMap]) => ({
                date,
                countries: Array.from(countryMap.entries())
                    .sort((a, b) => b[1] - a[1])
                    .slice(0, 10)
                    .map(([country, visitors]) => ({ country, visitors })),
            }));

        const [{ rows: firstSeenRows }, { rows: activityRows }] = await Promise.all([
            query<VisitorFirstSeenRow>(
                `SELECT visitor_id, MIN(event_date) AS first_date
                FROM site_visit_events
                WHERE COALESCE(event_type, 'page_view') = 'page_view'
                GROUP BY visitor_id
                HAVING MIN(event_date) BETWEEN $1 AND $2`,
                [fromDate, toDate]
            ),
            query<VisitorActivityRow>(
                `SELECT DISTINCT visitor_id, event_date
                FROM site_visit_events
                WHERE event_date BETWEEN $1 AND $2
                  AND COALESCE(event_type, 'page_view') = 'page_view'`,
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
                    advanced,
                    dataQuality,
                    organicTraffic,
                    bounceRateTrend,
                    sessionDurationTrend,
                    geographicGrowth,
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

        const fallbackEndDate = formatIsoDate(new Date());
        const fallbackStartDate = formatIsoDate(addDays(new Date(), -29));

        if (pgError.code === '42P01' || pgError.code === '42703') {
            return Response.json({
                success: true,
                data: buildEmptyAnalyticsPayload(fallbackStartDate, fallbackEndDate),
            });
        }

        log.error('Dashboard analytics error', {
            route: '/api/dashboard/analytics',
            error: e,
        });

        return Response.json({
            success: true,
            data: buildEmptyAnalyticsPayload(fallbackStartDate, fallbackEndDate),
        });
    }
}

export const POST = methodNotAllowed('POST');
export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
