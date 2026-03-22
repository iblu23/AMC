import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/db/drizzle';
import { withErrorHandling } from '@/lib/withErrorHandling';
import { ZodError } from 'zod';
import { availableSlotsQuerySchema } from '@/server/validators/booking';
import { checkRateLimit, getClientIp } from '@/server/utils/rateLimit';
import {
    rateLimitErrorResponse,
    validationErrorResponse,
    zodIssues,
} from '@/server/utils/validationResponses';
import { methodNotAllowed } from '../../_lib/methodNotAllowed';
export const runtime = 'nodejs';

export const dynamic = 'force-dynamic';

export const GET = withErrorHandling(
    async (request: NextRequest) => {
        try {
            const clientIp = getClientIp(request);
            const rateLimit = checkRateLimit({
                key: `bookings:available-slots:${clientIp}`,
                limit: 90,
                windowMs: 60_000,
            });

            if (!rateLimit.allowed) {
                return rateLimitErrorResponse({
                    route: '/api/bookings/available-slots',
                    retryAfterSeconds: rateLimit.retryAfterSeconds,
                    requestId: request.headers.get('x-request-id') ?? undefined,
                });
            }

            const searchParams = request.nextUrl.searchParams;
            const parsedQuery = availableSlotsQuerySchema.parse({
                date: searchParams.get('date'),
                service_id: searchParams.get('service_id') ?? undefined,
                staff_id: searchParams.get('staff_id') ?? undefined,
            });
            const date = parsedQuery.date;
            const serviceId = parsedQuery.service_id;
            const staffId = parsedQuery.staff_id;

            const dayOfWeek = new Date(date).getDay();

            // Resolve service duration
            let duration = 60;
            if (serviceId) {
                const { rows } = await query<{ duration_minutes: number }>(
                    'SELECT duration_minutes FROM services WHERE id = $1',
                    [serviceId]
                );
                if (rows[0]) duration = rows[0].duration_minutes;
            }

            // Blocked dates
            let blockedQuery = 'SELECT 1 FROM blocked_dates WHERE blocked_date = $1';
            const blockedParams: (string | number | null)[] = [date];
            if (staffId) {
                blockedQuery += ' AND (staff_id = $2 OR staff_id IS NULL)';
                blockedParams.push(staffId);
            }
            const { rows: blockedRows } = await query(blockedQuery, blockedParams);
            if (blockedRows[0]) {
                return NextResponse.json({
                    success: true,
                    data: [],
                    message: 'Date is not available',
                });
            }

            // Time slots
            let slotsQuery =
                'SELECT start_time, end_time FROM time_slots WHERE day_of_week = $1 AND is_available = 1';
            const slotsParams: (string | number | null)[] = [dayOfWeek];
            if (staffId) {
                slotsQuery += ' AND (staff_id = $2 OR staff_id IS NULL)';
                slotsParams.push(staffId);
            }
            const { rows: timeSlots } = await query<{ start_time: string; end_time: string }>(
                slotsQuery,
                slotsParams
            );

            const defaultSlots =
                timeSlots.length > 0 ? timeSlots : [{ start_time: '09:00', end_time: '17:00' }];

            // Existing bookings
            let bookingsQuery =
                'SELECT booking_time, duration_minutes FROM bookings WHERE booking_date = $1 AND status != $2';
            const bookingsParams: (string | number | null)[] = [date, 'cancelled'];
            if (staffId) {
                bookingsQuery += ' AND staff_id = $3';
                bookingsParams.push(staffId);
            }
            const { rows: existingBookings } = await query<{
                booking_time: string;
                duration_minutes: number;
            }>(bookingsQuery, bookingsParams);

            const availableSlots: { time: string; end_time: string; available: boolean }[] = [];
            const slotInterval = duration;

            for (const slot of defaultSlots) {
                const startTimeStr = slot.start_time.toString();
                const endTimeStr = slot.end_time.toString();
                const [startHour, startMin] = startTimeStr.split(':').map(Number);
                const [endHour, endMin] = endTimeStr.split(':').map(Number);

                let currentTime = startHour * 60 + startMin;
                const endTime = endHour * 60 + endMin;

                while (currentTime + duration <= endTime) {
                    const slotStart = `${String(Math.floor(currentTime / 60)).padStart(2, '0')}:${String(currentTime % 60).padStart(2, '0')}`;
                    const slotEnd = currentTime + duration;

                    const hasConflict = existingBookings.some((booking) => {
                        const [bookingHour, bookingMin] = booking.booking_time
                            .toString()
                            .split(':')
                            .map(Number);
                        const bookingStart = bookingHour * 60 + bookingMin;
                        const bookingEnd = bookingStart + booking.duration_minutes;
                        return currentTime < bookingEnd && slotEnd > bookingStart;
                    });

                    if (!hasConflict) {
                        availableSlots.push({
                            time: slotStart,
                            end_time: `${String(Math.floor(slotEnd / 60)).padStart(2, '0')}:${String(slotEnd % 60).padStart(2, '0')}`,
                            available: true,
                        });
                    }

                    currentTime += slotInterval;
                }
            }

            return NextResponse.json({ success: true, data: availableSlots });
        } catch (error) {
            if (error instanceof ZodError) {
                return validationErrorResponse({
                    route: '/api/bookings/available-slots',
                    message: 'Invalid query parameters',
                    issues: zodIssues(error),
                    status: 400,
                    requestId: request.headers.get('x-request-id') ?? undefined,
                });
            }

            throw error;
        }
    },
    {
        route: '/api/bookings/available-slots',
    }
);

export const POST = methodNotAllowed('POST');
export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
