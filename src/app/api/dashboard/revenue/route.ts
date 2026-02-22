import { NextRequest } from 'next/server';
import jwt from 'jsonwebtoken';
import { query, success, error } from '@/db/drizzle';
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

type RevenueRow = {
    date: string;
    bookings: string | number | null;
    revenue: string | number | null;
};

type CategoryRevenueRow = {
    category: string;
    bookings: string | number | null;
    revenue: string | number | null;
};

type StaffRevenueRow = {
    staff_name: string;
    bookings: string | number | null;
    revenue: string | number | null;
};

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

function parseNumber(value: string | number | null | undefined): number {
    if (typeof value === 'number') return value;
    if (typeof value === 'string') return Number.parseFloat(value) || 0;
    return 0;
}

function getDateFilter(period: string | null): string {
    switch (period) {
        case '7days':
            return "CURRENT_DATE - INTERVAL '7 days'";
        case '90days':
            return "CURRENT_DATE - INTERVAL '90 days'";
        case 'year':
            return "CURRENT_DATE - INTERVAL '1 year'";
        case '30days':
        default:
            return "CURRENT_DATE - INTERVAL '30 days'";
    }
}

export async function GET(request: NextRequest) {
    const jwtSecret = getJwtSecret();
    if (!jwtSecret) return error('Server configuration error: JWT_SECRET not set', 500);

    const token = getBearerToken(request);
    if (!token) return error('No token provided', 401);

    try {
        jwt.verify(token, jwtSecret) as JwtPayload;
    } catch {
        return error('Invalid or expired token', 401);
    }

    try {
        const { searchParams } = request.nextUrl;
        const period = searchParams.get('period');
        const dateFilter = getDateFilter(period);

        const { rows: dailyRows } = await query<RevenueRow>(
            `SELECT 
                booking_date as date,
                COUNT(*) as bookings,
                SUM(CASE WHEN payment_status = 'paid' THEN amount ELSE 0 END) as revenue
             FROM bookings
             WHERE booking_date >= ${dateFilter}
             GROUP BY booking_date
             ORDER BY booking_date ASC`
        );

        const { rows: categoryRows } = await query<CategoryRevenueRow>(
            `SELECT 
                COALESCE(sv.category, 'Inne') as category,
                COUNT(*) as bookings,
                SUM(CASE WHEN b.payment_status = 'paid' THEN b.amount ELSE 0 END) as revenue
             FROM bookings b
             LEFT JOIN services sv ON b.service_id = sv.id
             WHERE b.booking_date >= ${dateFilter}
             GROUP BY sv.category
             ORDER BY revenue DESC`
        );

        const { rows: staffRows } = await query<StaffRevenueRow>(
            `SELECT 
                COALESCE(s.name, 'Nieprzypisany') as staff_name,
                COUNT(*) as bookings,
                SUM(CASE WHEN b.payment_status = 'paid' THEN b.amount ELSE 0 END) as revenue
             FROM bookings b
             LEFT JOIN staff s ON b.staff_id = s.id
             WHERE b.booking_date >= ${dateFilter}
             GROUP BY b.staff_id, s.name
             ORDER BY revenue DESC`
        );

        const dailyRevenue = dailyRows.map((row) => ({
            date: row.date,
            bookings: parseNumber(row.bookings),
            revenue: parseNumber(row.revenue),
        }));

        const categoryRevenue = categoryRows.map((row) => ({
            category: row.category,
            bookings: parseNumber(row.bookings),
            revenue: parseNumber(row.revenue),
        }));

        const staffRevenue = staffRows.map((row) => ({
            staff_name: row.staff_name,
            bookings: parseNumber(row.bookings),
            revenue: parseNumber(row.revenue),
        }));

        return success({ dailyRevenue, categoryRevenue, staffRevenue });
    } catch (e) {
        log.error('Dashboard revenue error', {
            route: '/api/dashboard/revenue',
            error: e,
        });
        return error('Failed to fetch revenue report', 500);
    }
}

export const POST = methodNotAllowed('POST');
export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
