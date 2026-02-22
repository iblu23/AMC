import { NextRequest } from 'next/server';
import { query, success, error } from '@/lib/db';
import { methodNotAllowed } from '../../_lib/methodNotAllowed';
export const runtime = 'nodejs';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
    try {
        const date = request.nextUrl.searchParams.get('date');
        const time = request.nextUrl.searchParams.get('time');

        if (!date) {
            return error('Date is required', 400);
        }

        const requestedDate = new Date(date);
        const jsDay = requestedDate.getDay();
        const dayOfWeek = jsDay === 0 ? 7 : jsDay;

        const { rows: activeStaff } = await query(
            `SELECT * FROM staff
             WHERE is_active = 1 AND consultation_status = 'available'
             ORDER BY order_index ASC, name ASC`
        );

        const availableStaff: unknown[] = [];

        for (const staff of activeStaff) {
            const staffRecord = staff as Record<string, unknown>;
            const staffId = staffRecord.id as number;

            const calendarParams: unknown[] = [staffId, dayOfWeek];
            let calendarQuery = 'SELECT * FROM staff_calendar WHERE staff_id = $1 AND day_of_week = $2';

            if (time) {
                calendarQuery += ' AND start_time <= $3 AND end_time > $4';
                calendarParams.push(time, time);
            }

            const { rows: calendarSlots } = await query(calendarQuery, calendarParams);
            if (calendarSlots.length === 0) continue;

            if (time) {
                const checkDateTime = `${date} ${time}:00`;
                const { rows: blockedRows } = await query(
                    `SELECT id FROM staff_blocked_times
                     WHERE staff_id = $1 AND start_datetime <= $2 AND end_datetime > $2`,
                    [staffId, checkDateTime]
                );
                if (blockedRows[0]) continue;

                const { rows: bookingRows } = await query(
                    `SELECT id FROM bookings
                     WHERE staff_id = $1 AND booking_date = $2 AND booking_time = $3 AND status != 'cancelled'`,
                    [staffId, date, time]
                );
                if (bookingRows[0]) continue;
            }

            availableStaff.push(staff);
        }

        return success(availableStaff);
    } catch (e) {
        console.error('Error fetching available staff at date/time:', e);
        return error('Failed to fetch available staff', 500);
    }
}

export const POST = methodNotAllowed('POST');
export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
