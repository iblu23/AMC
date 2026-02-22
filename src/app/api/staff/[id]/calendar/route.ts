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

        const { rows: weeklySchedule } = await query(
            'SELECT * FROM staff_calendar WHERE staff_id = $1 ORDER BY day_of_week, start_time',
            [staffId]
        );

        const startDate = request.nextUrl.searchParams.get('start_date');
        const endDate = request.nextUrl.searchParams.get('end_date');

        let blockedTimes;
        if (startDate && endDate) {
            const { rows } = await query(
                `SELECT * FROM staff_blocked_times
                 WHERE staff_id = $1
                 AND (
                     (start_datetime >= $2 AND start_datetime <= $3) OR
                     (end_datetime >= $2 AND end_datetime <= $3) OR
                     (start_datetime <= $2 AND end_datetime >= $3)
                 )
                 ORDER BY start_datetime`,
                [staffId, startDate, endDate]
            );
            blockedTimes = rows;
        } else {
            const { rows } = await query(
                'SELECT * FROM staff_blocked_times WHERE staff_id = $1 ORDER BY start_datetime',
                [staffId]
            );
            blockedTimes = rows;
        }

        return success({
            staff_id: staffId,
            consultation_status: staff.consultation_status,
            consultation_duration_minutes: (staff.consultation_duration_minutes as number) || 30,
            weekly_schedule: weeklySchedule,
            blocked_times: blockedTimes,
        });
    } catch (e) {
        console.error('Error fetching staff calendar:', e);
        return error('Failed to fetch staff calendar', 500);
    }
}

export const POST = methodNotAllowed('POST');
export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
