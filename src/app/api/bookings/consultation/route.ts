import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/db/drizzle';
import { ZodError } from 'zod';
import { checkRateLimit, getClientIp } from '@/server/utils/rateLimit';
import { consultationBookingSchema } from '@/server/validators/booking';
import {
    rateLimitErrorResponse,
    validationErrorResponse,
    zodIssues,
} from '@/server/utils/validationResponses';
import { methodNotAllowed } from '../../_lib/methodNotAllowed';
import { withErrorHandling } from '@/lib/withErrorHandling';
import { log } from '@/lib/logger';
export const runtime = 'nodejs';

export const dynamic = 'force-dynamic';

export const POST = withErrorHandling(
    async (request: NextRequest) => {
        try {
            const clientIp = getClientIp(request);
            const rateLimit = checkRateLimit({
                key: `bookings:consultation:${clientIp}`,
                limit: 15,
                windowMs: 60_000,
            });

            if (!rateLimit.allowed) {
                return rateLimitErrorResponse({
                    route: '/api/bookings/consultation',
                    retryAfterSeconds: rateLimit.retryAfterSeconds,
                    requestId: request.headers.get('x-request-id') ?? undefined,
                });
            }

            const body = consultationBookingSchema.parse(await request.json());
            const {
                customer_name,
                customer_email,
                customer_phone,
                booking_date,
                booking_time,
                notes,
                staff_id,
            } = body as Record<string, unknown>;

            // Validate staff is an active doctor available for consultation
            if (staff_id) {
                const { rows: staffRows } = await query(
                    'SELECT id FROM staff WHERE id = $1 AND is_active = 1 AND is_doctor = 1 AND consultation_status = $2',
                    [staff_id, 'available']
                );
                if (!staffRows[0]) {
                    return NextResponse.json(
                        {
                            success: false,
                            error: 'Selected staff member is not available for consultation',
                        },
                        { status: 400 }
                    );
                }
            }

            // Check slot availability
            let existingBookingQuery =
                "SELECT 1 FROM bookings WHERE booking_date = $1 AND booking_time = $2 AND status != 'cancelled'";
            const existingParams: unknown[] = [booking_date, booking_time];
            if (staff_id) {
                existingBookingQuery += ' AND staff_id = $3';
                existingParams.push(staff_id);
            }
            const { rows: existing } = await query(existingBookingQuery, existingParams);
            if (existing[0]) {
                return NextResponse.json(
                    { success: false, error: 'Time slot is no longer available' },
                    { status: 400 }
                );
            }

            const serviceId = await resolveConsultationService();
            const bookingReference = generateBookingReference();

            const { rows: inserted } = await query<{ id: number }>(
                `INSERT INTO bookings (
                booking_reference, service_id, staff_id, customer_name, customer_email,
                customer_phone, booking_date, booking_time, duration_minutes, notes, amount, payment_status
             ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12) RETURNING id`,
                [
                    bookingReference,
                    serviceId,
                    staff_id || null,
                    customer_name,
                    customer_email,
                    customer_phone,
                    booking_date,
                    booking_time,
                    60,
                    notes || 'Bezpłatna konsultacja',
                    0,
                    'paid',
                ]
            );

            const { rows: newBooking } = await query(
                `SELECT b.*, COALESCE(s.name, 'Bezpłatna konsultacja') AS service_name, st.name AS staff_name
             FROM bookings b
             LEFT JOIN services s ON b.service_id = s.id
             LEFT JOIN staff st ON b.staff_id = st.id
             WHERE b.id = $1`,
                [inserted[0].id]
            );

            return NextResponse.json({ success: true, data: newBooking[0] }, { status: 201 });
        } catch (error) {
            if (error instanceof ZodError) {
                return validationErrorResponse({
                    route: '/api/bookings/consultation',
                    message: 'Invalid consultation booking payload',
                    issues: zodIssues(error),
                    status: 400,
                    requestId: request.headers.get('x-request-id') ?? undefined,
                });
            }

            throw error;
        }
    },
    {
        route: '/api/bookings/consultation',
    }
);

async function resolveConsultationService(): Promise<number | null> {
    // Try to find free consultation service first
    const { rows } = await query<{ id: number }>(
        "SELECT id FROM services WHERE slug LIKE '%konsultacja%' AND price = 0 LIMIT 1"
    );
    if (rows[0]) return rows[0].id;

    const { rows: freeRows } = await query<{ id: number }>(
        'SELECT id FROM services WHERE price = 0 LIMIT 1'
    );
    if (freeRows[0]) return freeRows[0].id;

    // Create default free consultation service if none exists
    try {
        const { rows: created } = await query<{ id: number }>(
            `INSERT INTO services (name, slug, description, duration_minutes, price, category, is_active)
             VALUES ($1, $2, $3, $4, $5, $6, 1) RETURNING id`,
            [
                'Bezpłatna Konsultacja',
                `bezplatna-konsultacja-${Date.now()}`,
                'Bezpłatna konsultacja online lub telefoniczna.',
                60,
                0,
                'Konsultacje',
            ]
        );
        return created[0].id;
    } catch (err) {
        log.error('Failed to create consultation service', {
            error: err,
            route: '/api/bookings/consultation',
        });
        const { rows: fallback } = await query<{ id: number }>('SELECT id FROM services LIMIT 1');
        return fallback[0]?.id ?? null;
    }
}

function generateBookingReference() {
    const timestamp = Date.now().toString(36).toUpperCase();
    const random = Math.random().toString(16).slice(2, 10).toUpperCase();
    return `AMC-${timestamp}-${random}`;
}

export const GET = methodNotAllowed('GET');
export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
