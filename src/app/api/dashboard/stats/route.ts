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

type BookingStatsRow = {
    total_bookings: string | number | null;
    pending_bookings: string | number | null;
    confirmed_bookings: string | number | null;
    completed_bookings: string | number | null;
    bookings_today: string | number | null;
};

type RevenueStatsRow = {
    total_revenue: string | number | null;
    revenue_30_days: string | number | null;
    revenue_7_days: string | number | null;
};

type CountRow = { count: string | number | null };

type SiteVisitsRow = {
    total_visits: string | number | null;
    today_visits: string | number | null;
};

type RecentBookingRow = {
    id: number;
    booking_reference: string;
    customer_name: string;
    booking_date: string;
    booking_time: string;
    status: string;
    amount: number;
    staff_name?: string | null;
    service_name?: string | null;
};

type UpcomingTodayRow = {
    id: number;
    booking_reference: string;
    customer_name: string;
    booking_time: string;
    status: string;
    staff_name?: string | null;
    service_name?: string | null;
};

type BookingsByCategoryRow = {
    category: string;
    count: string | number | null;
    revenue: string | number | null;
};

const DASHBOARD_STATS_FIELDS = [
    'bookings',
    'revenue',
    'counts',
    'patientBookings',
    'recentBookings',
    'upcomingToday',
    'bookingsByCategory',
    'websiteVisits',
] as const;

type DashboardStatsField = (typeof DASHBOARD_STATS_FIELDS)[number];

function parseFieldsParam(raw: string | null): Set<DashboardStatsField> {
    if (!raw) {
        return new Set<DashboardStatsField>(DASHBOARD_STATS_FIELDS);
    }

    const requested = raw
        .split(',')
        .map((field) => field.trim())
        .filter((field): field is DashboardStatsField =>
            (DASHBOARD_STATS_FIELDS as readonly string[]).includes(field)
        );

    return requested.length
        ? new Set<DashboardStatsField>(requested)
        : new Set<DashboardStatsField>(DASHBOARD_STATS_FIELDS);
}

function parsePositiveInt(
    value: string | null,
    defaultValue: number,
    maxValue: number,
    minValue = 1
): number {
    if (!value) return defaultValue;
    const parsed = Number.parseInt(value, 10);
    if (!Number.isFinite(parsed)) return defaultValue;
    return Math.max(minValue, Math.min(parsed, maxValue));
}

function getJwtSecret(): string | null {
    const secret = process.env.JWT_SECRET;
    if (secret) return secret;
    if (process.env.NODE_ENV !== 'production')
        return 'dev-only-insecure-fallback-do-not-use-in-production';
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
        const fields = parseFieldsParam(searchParams.get('fields'));
        const recentLimit = parsePositiveInt(searchParams.get('recent_limit'), 5, 25);
        const upcomingLimit = parsePositiveInt(searchParams.get('upcoming_limit'), 20, 100);
        const categoriesLimit = parsePositiveInt(searchParams.get('categories_limit'), 10, 30);

        const today = new Date().toISOString().split('T')[0];

        const data: Record<string, unknown> = {};

        if (fields.has('bookings')) {
            const { rows: bookingStatsRows } = await query<BookingStatsRow>(
                `SELECT 
                    COUNT(*) as total_bookings,
                    SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) as pending_bookings,
                    SUM(CASE WHEN status = 'confirmed' THEN 1 ELSE 0 END) as confirmed_bookings,
                    SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) as completed_bookings,
                    SUM(CASE WHEN booking_date = $1 THEN 1 ELSE 0 END) as bookings_today
                 FROM bookings`,
                [today]
            );
            const bookingsStats = bookingStatsRows[0];

            data.bookings = {
                total: parseNumber(bookingsStats?.total_bookings),
                pending: parseNumber(bookingsStats?.pending_bookings),
                confirmed: parseNumber(bookingsStats?.confirmed_bookings),
                completed: parseNumber(bookingsStats?.completed_bookings),
                today: parseNumber(bookingsStats?.bookings_today),
            };
        }

        if (fields.has('revenue')) {
            const { rows: revenueStatsRows } = await query<RevenueStatsRow>(
                `SELECT 
                    COALESCE(SUM(CASE WHEN payment_status = 'paid' THEN amount ELSE 0 END), 0) as total_revenue,
                    COALESCE(SUM(CASE WHEN payment_status = 'paid' AND booking_date >= CURRENT_DATE - INTERVAL '30 days' THEN amount ELSE 0 END), 0) as revenue_30_days,
                    COALESCE(SUM(CASE WHEN payment_status = 'paid' AND booking_date >= CURRENT_DATE - INTERVAL '7 days' THEN amount ELSE 0 END), 0) as revenue_7_days
                 FROM bookings`
            );
            const revenueStats = revenueStatsRows[0];

            data.revenue = {
                total: parseNumber(revenueStats?.total_revenue),
                last30Days: parseNumber(revenueStats?.revenue_30_days),
                last7Days: parseNumber(revenueStats?.revenue_7_days),
            };
        }

        if (fields.has('counts')) {
            const [
                { rows: staffCountRows },
                { rows: newsCountRows },
                { rows: servicesCountRows },
                { rows: proceduresCountRows },
                { rows: patientsCountRows },
            ] = await Promise.all([
                query<CountRow>('SELECT COUNT(*) as count FROM staff WHERE is_active = 1'),
                query<CountRow>('SELECT COUNT(*) as count FROM news'),
                query<CountRow>('SELECT COUNT(*) as count FROM services WHERE is_active = 1'),
                query<CountRow>('SELECT COUNT(*) as count FROM procedures WHERE is_active = 1'),
                query<CountRow>('SELECT COUNT(*) as count FROM patients WHERE is_active = 1'),
            ]);

            data.counts = {
                staff: parseNumber(staffCountRows[0]?.count),
                news: parseNumber(newsCountRows[0]?.count),
                services: parseNumber(servicesCountRows[0]?.count),
                procedures: parseNumber(proceduresCountRows[0]?.count),
                patients: parseNumber(patientsCountRows[0]?.count),
            };
        }

        if (fields.has('patientBookings')) {
            const { rows: patientBookingsRows } = await query<{
                total: string | number | null;
                pending: string | number | null;
                confirmed: string | number | null;
            }>(
                `SELECT 
                    COUNT(*) as total,
                    SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) as pending,
                    SUM(CASE WHEN status = 'confirmed' THEN 1 ELSE 0 END) as confirmed
                 FROM patient_bookings`
            );
            const patientBookingsStats = patientBookingsRows[0];

            data.patientBookings = {
                total: parseNumber(patientBookingsStats?.total),
                pending: parseNumber(patientBookingsStats?.pending),
                confirmed: parseNumber(patientBookingsStats?.confirmed),
            };
        }

        if (fields.has('recentBookings')) {
            const { rows: recentBookings } = await query<RecentBookingRow>(
                `SELECT 
                    b.id, b.booking_reference, b.customer_name, b.booking_date, b.booking_time,
                    b.status, b.amount, s.name as staff_name, sv.name as service_name
                 FROM bookings b
                 LEFT JOIN staff s ON b.staff_id = s.id
                 LEFT JOIN services sv ON b.service_id = sv.id
                 ORDER BY b.created_at DESC
                 LIMIT $1`,
                [recentLimit]
            );
            data.recentBookings = recentBookings;
        }

        if (fields.has('upcomingToday')) {
            const { rows: upcomingToday } = await query<UpcomingTodayRow>(
                `SELECT 
                    b.id, b.booking_reference, b.customer_name, b.booking_time,
                    b.status, s.name as staff_name, sv.name as service_name
                 FROM bookings b
                 LEFT JOIN staff s ON b.staff_id = s.id
                 LEFT JOIN services sv ON b.service_id = sv.id
                 WHERE b.booking_date = $1 AND b.status IN ('pending', 'confirmed')
                 ORDER BY b.booking_time ASC
                 LIMIT $2`,
                [today, upcomingLimit]
            );
            data.upcomingToday = upcomingToday;
        }

        if (fields.has('bookingsByCategory')) {
            const { rows: bookingsByCategoryRows } = await query<BookingsByCategoryRow>(
                `SELECT 
                    COALESCE(sv.category, 'Inne') as category,
                    COUNT(*) as count,
                    SUM(b.amount) as revenue
                 FROM bookings b
                 LEFT JOIN services sv ON b.service_id = sv.id
                 WHERE b.booking_date >= CURRENT_DATE - INTERVAL '30 days'
                 GROUP BY sv.category
                 ORDER BY count DESC
                 LIMIT $1`,
                [categoriesLimit]
            );

            data.bookingsByCategory = bookingsByCategoryRows.map((row) => ({
                category: row.category,
                count: parseNumber(row.count),
                revenue: parseNumber(row.revenue),
            }));
        }

        if (fields.has('websiteVisits')) {
            try {
                const { rows: siteVisitsRows } = await query<SiteVisitsRow>(
                    `SELECT 
                        COALESCE(SUM(count), 0) as total_visits,
                        COALESCE(SUM(CASE WHEN visit_date = $1 THEN count ELSE 0 END), 0) as today_visits
                     FROM site_visits`,
                    [today]
                );

                data.websiteVisits = {
                    total: parseNumber(siteVisitsRows[0]?.total_visits),
                    today: parseNumber(siteVisitsRows[0]?.today_visits),
                };
            } catch (siteVisitsError) {
                const pgError = siteVisitsError as { code?: string };

                if (pgError.code === '42P01') {
                    data.websiteVisits = {
                        total: 0,
                        today: 0,
                    };
                } else {
                    throw siteVisitsError;
                }
            }
        }

        return Response.json(
            { success: true, data },
            {
                headers: {
                    'Cache-Control': 'private, max-age=30, stale-while-revalidate=120',
                },
            }
        );
    } catch (e) {
        log.error('Dashboard stats error', {
            route: '/api/dashboard/stats',
            error: e,
        });
        return error('Failed to fetch dashboard stats', 500);
    }
}

export const POST = methodNotAllowed('POST');
export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
