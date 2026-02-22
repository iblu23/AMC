import { NextRequest } from 'next/server';
import { query, success, error } from '@/lib/db';
import { PERMISSIONS, requirePermission } from '../../auth';
import { methodNotAllowed } from '../../../_lib/methodNotAllowed';
export const runtime = 'nodejs';

export const dynamic = 'force-dynamic';

export async function PATCH(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    const auth = await requirePermission(request, PERMISSIONS.STAFF_MANAGE);
    if (!auth.allowed) return auth.response;

    try {
        const { id } = await params;
        const staffId = Number.parseInt(id, 10);

        const { rows: staffRows } = await query('SELECT id FROM staff WHERE id = $1', [staffId]);
        if (!staffRows[0]) {
            return error('Staff member not found', 404);
        }

        const body = (await request.json()) as {
            weekly_schedule?: Array<{
                day_of_week: number;
                start_time: string;
                end_time: string;
                is_recurring?: boolean;
            }>;
            consultation_duration_minutes?: number;
        };

        if (body.consultation_duration_minutes !== undefined) {
            const validDurations = [15, 30, 45, 60, 90, 120];
            if (!validDurations.includes(body.consultation_duration_minutes)) {
                return error('Invalid consultation duration. Must be 15, 30, 45, 60, 90, or 120 minutes', 400);
            }
            await query(
                'UPDATE staff SET consultation_duration_minutes = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2',
                [body.consultation_duration_minutes, staffId]
            );
        }

        if (body.weekly_schedule && Array.isArray(body.weekly_schedule)) {
            await query('DELETE FROM staff_calendar WHERE staff_id = $1', [staffId]);

            for (const slot of body.weekly_schedule) {
                if (slot.day_of_week >= 1 && slot.day_of_week <= 7 && slot.start_time && slot.end_time) {
                    await query(
                        `INSERT INTO staff_calendar (staff_id, day_of_week, start_time, end_time, is_recurring)
                         VALUES ($1, $2, $3, $4, $5)`,
                        [staffId, slot.day_of_week, slot.start_time, slot.end_time, slot.is_recurring !== false ? 1 : 0]
                    );
                }
            }
        }

        const { rows: updatedSchedule } = await query(
            'SELECT * FROM staff_calendar WHERE staff_id = $1 ORDER BY day_of_week, start_time',
            [staffId]
        );

        const { rows: updatedStaff } = await query('SELECT * FROM staff WHERE id = $1', [staffId]);
        const staff = updatedStaff[0] as Record<string, unknown>;

        return success({
            staff_id: staffId,
            consultation_status: staff.consultation_status,
            consultation_duration_minutes: (staff.consultation_duration_minutes as number) || 30,
            weekly_schedule: updatedSchedule,
        });
    } catch (e) {
        console.error('Error updating staff calendar:', e);
        return error('Failed to update staff calendar', 500);
    }
}

export const GET = methodNotAllowed('GET');
export const POST = methodNotAllowed('POST');
export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
