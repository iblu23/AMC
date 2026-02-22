import { NextRequest } from 'next/server';
import { query, success, error } from '@/lib/db';
import { methodNotAllowed } from '../../../_lib/methodNotAllowed';
export const runtime = 'nodejs';

export const dynamic = 'force-dynamic';

export async function GET(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const { id } = await params;
        const staffId = Number.parseInt(id, 10);
        const date = request.nextUrl.searchParams.get('date');

        if (!date) {
            return error('Date is required', 400);
        }

        const { rows: staffRows } = await query('SELECT * FROM staff WHERE id = $1', [staffId]);
        const staff = staffRows[0] as Record<string, unknown> | undefined;
        if (!staff) {
            return error('Staff member not found', 404);
        }

        if (staff.consultation_status !== 'available') {
            return success([], { message: 'Staff member is not available for consultations' });
        }

        const requestedDate = new Date(date);
        const jsDay = requestedDate.getDay();
        const dayOfWeek = jsDay === 0 ? 7 : jsDay;

        const { rows: calendarSlots } = await query(
            'SELECT * FROM staff_calendar WHERE staff_id = $1 AND day_of_week = $2 ORDER BY start_time',
            [staffId, dayOfWeek]
        );

        if (calendarSlots.length === 0) {
            return success([], { message: 'No availability for this day' });
        }

        const dateStart = `${date} 00:00:00`;
        const dateEnd = `${date} 23:59:59`;
        const { rows: blockedTimes } = await query(
            `SELECT * FROM staff_blocked_times
             WHERE staff_id = $1 AND start_datetime <= $2 AND end_datetime >= $3`,
            [staffId, dateEnd, dateStart]
        );

        const { rows: existingBookings } = await query(
            `SELECT booking_time, duration_minutes FROM bookings
             WHERE staff_id = $1 AND booking_date = $2 AND status != 'cancelled'`,
            [staffId, date]
        );

        const duration = (staff.consultation_duration_minutes as number) || 30;
        const availableSlots: Array<{ time: string; end_time: string; available: boolean }> = [];

        for (const slot of calendarSlots) {
            const startTimeStr = typeof slot.start_time === 'string' ? slot.start_time : String(slot.start_time);
            const endTimeStr = typeof slot.end_time === 'string' ? slot.end_time : String(slot.end_time);
            const [startHour, startMin] = startTimeStr.split(':').map(Number);
            const [endHour, endMin] = endTimeStr.split(':').map(Number);

            let currentTime = startHour * 60 + startMin;
            const endTime = endHour * 60 + endMin;

            while (currentTime + duration <= endTime) {
                const slotStart = `${String(Math.floor(currentTime / 60)).padStart(2, '0')}:${String(currentTime % 60).padStart(2, '0')}`;
                const slotEndMin = currentTime + duration;
                const slotEnd = `${String(Math.floor(slotEndMin / 60)).padStart(2, '0')}:${String(slotEndMin % 60).padStart(2, '0')}`;

                const slotDateTime = `${date} ${slotStart}:00`;
                const slotEndDateTime = `${date} ${slotEnd}:00`;

                const isBlocked = blockedTimes.some((blocked: Record<string, unknown>) =>
                    String(blocked.start_datetime) <= slotEndDateTime &&
                    String(blocked.end_datetime) >= slotDateTime
                );

                const hasConflict = existingBookings.some((booking: Record<string, unknown>) => {
                    const bTime = typeof booking.booking_time === 'string' ? booking.booking_time : String(booking.booking_time);
                    const [bH, bM] = bTime.split(':').map(Number);
                    const bookingStart = bH * 60 + bM;
                    const bookingEnd = bookingStart + (booking.duration_minutes as number);
                    return currentTime < bookingEnd && slotEndMin > bookingStart;
                });

                if (!isBlocked && !hasConflict) {
                    availableSlots.push({ time: slotStart, end_time: slotEnd, available: true });
                }

                currentTime += duration;
            }
        }

        return success(availableSlots);
    } catch (e) {
        console.error('Error fetching staff available slots:', e);
        return error('Failed to fetch available slots', 500);
    }
}

export const POST = methodNotAllowed('POST');
export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
