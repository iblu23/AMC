import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/db/drizzle';
import { ZodError } from 'zod';
import { bookingDeleteBodySchema, bookingIdParamSchema } from '@/server/validators/booking';
import { checkRateLimit, getClientIp } from '@/server/utils/rateLimit';
import {
    rateLimitErrorResponse,
    validationErrorResponse,
    zodIssues,
} from '@/server/utils/validationResponses';
import { methodNotAllowed } from '../../_lib/methodNotAllowed';
import { withErrorHandling } from '@/lib/withErrorHandling';
export const runtime = 'nodejs';

export const dynamic = 'force-dynamic';

export const GET = withErrorHandling(
    async (_request: NextRequest, { params }: { params: { id: string } }) => {
        try {
            const clientIp = getClientIp(_request);
            const rateLimit = checkRateLimit({
                key: `bookings:get-by-id:${clientIp}`,
                limit: 120,
                windowMs: 60_000,
            });

            if (!rateLimit.allowed) {
                return rateLimitErrorResponse({
                    route: '/api/bookings/[id]',
                    retryAfterSeconds: rateLimit.retryAfterSeconds,
                    requestId: _request.headers.get('x-request-id') ?? undefined,
                });
            }

            const parsedParams = bookingIdParamSchema.parse(params);
            const ref = parsedParams.id;
            const { rows } = await query(
                `SELECT b.*, s.name AS service_name, st.name AS staff_name
             FROM bookings b
             LEFT JOIN services s ON b.service_id = s.id
             LEFT JOIN staff st ON b.staff_id = st.id
             WHERE b.booking_reference = $1 OR b.id = $2`,
                [ref, isNaN(Number(ref)) ? -1 : Number(ref)]
            );

            if (!rows[0]) {
                return NextResponse.json(
                    { success: false, error: 'Booking not found' },
                    { status: 404 }
                );
            }

            return NextResponse.json({ success: true, data: rows[0] });
        } catch (error) {
            if (error instanceof ZodError) {
                return validationErrorResponse({
                    route: '/api/bookings/[id]',
                    message: 'Invalid booking identifier',
                    issues: zodIssues(error),
                    status: 400,
                });
            }

            throw error;
        }
    },
    {
        route: '/api/bookings/[id]',
    }
);

export const DELETE = withErrorHandling(
    async (request: NextRequest, { params }: { params: { id: string } }) => {
        try {
            const clientIp = getClientIp(request);
            const rateLimit = checkRateLimit({
                key: `bookings:cancel:${clientIp}`,
                limit: 20,
                windowMs: 60_000,
            });

            if (!rateLimit.allowed) {
                return rateLimitErrorResponse({
                    route: '/api/bookings/[id]',
                    retryAfterSeconds: rateLimit.retryAfterSeconds,
                    requestId: request.headers.get('x-request-id') ?? undefined,
                });
            }

            const parsedParams = bookingIdParamSchema.parse(params);
            const body = request.headers.get('content-type')?.includes('application/json')
                ? await request.json().catch(() => ({}))
                : {};
            const parsedBody = bookingDeleteBodySchema.parse(body);
            const email = parsedBody.email;

            const { rows } = await query(
                'SELECT * FROM bookings WHERE id = $1 OR booking_reference = $1',
                [parsedParams.id]
            );
            const existing = rows[0];

            if (!existing) {
                return NextResponse.json(
                    { success: false, error: 'Booking not found' },
                    { status: 404 }
                );
            }

            if (email && existing.customer_email !== email) {
                return NextResponse.json(
                    { success: false, error: 'Email does not match booking' },
                    { status: 403 }
                );
            }

            await query(
                'UPDATE bookings SET status = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2',
                ['cancelled', existing.id]
            );

            return NextResponse.json({ success: true, message: 'Booking cancelled successfully' });
        } catch (error) {
            if (error instanceof ZodError) {
                return validationErrorResponse({
                    route: '/api/bookings/[id]',
                    message: 'Invalid cancel booking request',
                    issues: zodIssues(error),
                    status: 400,
                    requestId: request.headers.get('x-request-id') ?? undefined,
                });
            }

            throw error;
        }
    },
    {
        route: '/api/bookings/[id]',
    }
);

export const POST = methodNotAllowed('POST');
export const PUT = methodNotAllowed('PUT');
