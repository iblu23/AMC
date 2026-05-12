import 'server-only';

import { randomBytes } from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/db/drizzle';
import { PERMISSIONS, requirePermission } from '@/app/api/bookings/auth';
import { bookingListQuerySchema, createBookingSchema } from '../validation';

export async function getBookingsHandler(request: NextRequest) {
    const auth = await requirePermission(request, PERMISSIONS.BOOKINGS_VIEW);
    if (!auth.allowed) return auth.response;

    try {
        const { searchParams } = request.nextUrl;
        const parsedQuery = bookingListQuerySchema.parse({
            status: searchParams.get('status'),
            dateFrom: searchParams.get('date_from'),
            dateTo: searchParams.get('date_to'),
            sortBy: searchParams.get('sort_by'),
            sortOrder: searchParams.get('sort_order'),
            page: searchParams.get('page'),
            limit: searchParams.get('limit'),
        });

        const status = parsedQuery.status;
        const dateFrom = parsedQuery.dateFrom;
        const dateTo = parsedQuery.dateTo;
        const sortBy = parsedQuery.sortBy || 'created';
        const sortOrder =
            (parsedQuery.sortOrder || 'desc').toLowerCase() === 'asc' ? 'ASC' : 'DESC';
        const page = parseInt(parsedQuery.page || '1', 10) || 1;
        const limit = parseInt(parsedQuery.limit || '20', 10) || 20;
        const offset = (page - 1) * limit;

        const conditions: string[] = [];
        const params: unknown[] = [];
        let idx = 1;
        if (status) {
            conditions.push(`b.status = $${idx++}`);
            params.push(status);
        }
        if (dateFrom) {
            conditions.push(`b.booking_date >= $${idx++}`);
            params.push(dateFrom);
        }
        if (dateTo) {
            conditions.push(`b.booking_date <= $${idx++}`);
            params.push(dateTo);
        }
        const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

        let orderBy = `ORDER BY b.id ${sortOrder}`;
        switch (sortBy) {
            case 'date':
                orderBy = `ORDER BY b.booking_date ${sortOrder}, b.booking_time ${sortOrder}`;
                break;
            case 'specialist':
                orderBy = `ORDER BY CASE WHEN st.name IS NULL THEN 1 ELSE 0 END, st.name ${sortOrder}, b.booking_date ${sortOrder}`;
                break;
            case 'status':
                orderBy = `ORDER BY CASE b.status WHEN 'pending' THEN 1 WHEN 'confirmed' THEN 2 WHEN 'completed' THEN 3 WHEN 'cancelled' THEN 4 WHEN 'no-show' THEN 5 ELSE 6 END ${sortOrder}, b.booking_date ${sortOrder}`;
                break;
            case 'payment_status':
                orderBy = `ORDER BY CASE b.payment_status WHEN 'unpaid' THEN 1 WHEN 'paid' THEN 2 WHEN 'refunded' THEN 3 ELSE 4 END ${sortOrder}, b.booking_date ${sortOrder}`;
                break;
            default:
                break;
        }

        const totalResult = await query<{ count: string }>(
            `SELECT COUNT(*) as count FROM bookings b ${whereClause}`,
            params
        );
        const total = parseInt(totalResult.rows[0]?.count || '0', 10);

        params.push(limit, offset);
        const { rows: bookings } = await query(
            `SELECT b.*, s.name AS service_name, st.name AS staff_name
             FROM bookings b
             LEFT JOIN services s ON b.service_id = s.id
             LEFT JOIN staff st ON b.staff_id = st.id
             ${whereClause}
             ${orderBy}
             LIMIT $${idx} OFFSET $${idx + 1}`,
            params
        );

        return NextResponse.json({
            success: true,
            data: bookings,
            pagination: {
                page,
                limit,
                total,
                totalPages: Math.ceil(total / limit),
                sort_by: sortBy,
                sort_order: sortOrder.toLowerCase(),
            },
        });
    } catch {
        return NextResponse.json(
            { success: false, error: 'Failed to fetch bookings' },
            { status: 500 }
        );
    }
}

export async function createBookingHandler(request: NextRequest) {
    try {
        const body = await request.json();
        const parsed = createBookingSchema.safeParse(body);

        if (!parsed.success) {
            return NextResponse.json(
                { success: false, error: 'Missing required fields' },
                { status: 400 }
            );
        }

        const {
            service_id,
            staff_id,
            customer_name,
            customer_email,
            customer_phone,
            booking_date,
            booking_time,
            notes,
        } = parsed.data;

        const { rows: serviceRows } = await query<{
            id: number;
            duration_minutes: number;
            price: number;
        }>('SELECT id, duration_minutes, price FROM services WHERE id = $1 AND is_active = 1', [
            service_id,
        ]);
        const service = serviceRows[0];
        if (!service) {
            return NextResponse.json({ success: false, error: 'Invalid service' }, { status: 400 });
        }

        let existQuery =
            "SELECT 1 FROM bookings WHERE booking_date = $1 AND booking_time = $2 AND status != 'cancelled'";
        const existParams: unknown[] = [booking_date, booking_time];
        if (staff_id) {
            existQuery += ' AND staff_id = $3';
            existParams.push(staff_id);
        }
        const { rows: existing } = await query(existQuery, existParams);
        if (existing[0]) {
            return NextResponse.json(
                { success: false, error: 'Time slot is no longer available' },
                { status: 400 }
            );
        }

        const booking_reference = generateBookingReference();
        const { rows: inserted } = await query<{ id: number }>(
            `INSERT INTO bookings (
                booking_reference, service_id, staff_id, customer_name, customer_email,
                customer_phone, booking_date, booking_time, duration_minutes, notes, amount
            ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11) RETURNING id`,
            [
                booking_reference,
                service_id,
                staff_id || null,
                customer_name,
                customer_email,
                customer_phone,
                booking_date,
                booking_time,
                service.duration_minutes,
                notes || null,
                service.price,
            ]
        );

        const { rows: newBooking } = await query(
            `SELECT b.*, s.name AS service_name
             FROM bookings b
             LEFT JOIN services s ON b.service_id = s.id
             WHERE b.id = $1`,
            [inserted[0].id]
        );

        return NextResponse.json({ success: true, data: newBooking[0] }, { status: 201 });
    } catch {
        return NextResponse.json(
            { success: false, error: 'Failed to create booking' },
            { status: 500 }
        );
    }
}

function generateBookingReference() {
    const timestamp = Date.now().toString(36).toUpperCase();
    const random = randomBytes(4).toString('hex').toUpperCase();
    return `AMC-${timestamp}-${random}`;
}
