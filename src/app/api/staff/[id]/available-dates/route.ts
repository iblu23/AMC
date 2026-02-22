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

        const { rows: staffRows } = await query('SELECT * FROM staff WHERE id = $1', [staffId]);
        const staff = staffRows[0] as Record<string, unknown> | undefined;
        if (!staff) {
            return error('Staff member not found', 404);
        }

        if (staff.consultation_status !== 'available') {
            return success([], { message: 'Staff member is not available for consultations' });
        }

        const { rows: weeklySchedule } = await query(
            'SELECT DISTINCT day_of_week FROM staff_calendar WHERE staff_id = $1',
            [staffId]
        );

        if (weeklySchedule.length === 0) {
            return success([], { message: 'No weekly schedule configured' });
        }

        const availableDaysOfWeek = new Set(weeklySchedule.map((s: Record<string, unknown>) => s.day_of_week as number));

        const startDateParam = request.nextUrl.searchParams.get('start_date');
        const endDateParam = request.nextUrl.searchParams.get('end_date');

        const start = startDateParam ? new Date(startDateParam) : new Date();
        const end = endDateParam ? new Date(endDateParam) : new Date(start.getTime() + 30 * 24 * 60 * 60 * 1000);

        const availableDates: string[] = [];
        const current = new Date(start);

        while (current <= end) {
            const jsDay = current.getDay();
            const dayOfWeek = jsDay === 0 ? 7 : jsDay;

            if (availableDaysOfWeek.has(dayOfWeek)) {
                const dateStr = current.toISOString().split('T')[0];
                const dateStart = `${dateStr} 00:00:00`;
                const dateEnd = `${dateStr} 23:59:59`;

                const { rows: blockedRows } = await query(
                    `SELECT id FROM staff_blocked_times
                     WHERE staff_id = $1 AND start_datetime <= $2 AND end_datetime >= $3`,
                    [staffId, dateStart, dateEnd]
                );

                if (!blockedRows[0]) {
                    availableDates.push(dateStr);
                }
            }

            current.setDate(current.getDate() + 1);
        }

        return success(availableDates);
    } catch (e) {
        console.error('Error fetching available dates:', e);
        return error('Failed to fetch available dates', 500);
    }
}

export const POST = methodNotAllowed('POST');
export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
