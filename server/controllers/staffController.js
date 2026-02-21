import db from '../config/database.js';
import { persistFile, removeFile } from '../middleware/upload.js';
import { applyTranslationsToRows, applyTranslationsToRow } from './translationsController.js';

/**
 * Get all staff members
 * GET /api/staff
 */
export const getAllStaff = async (req, res) => {
    try {
        const { active_only = 'true' } = req.query;
        let query = 'SELECT * FROM staff';
        if (active_only === 'true') {
            query += ' WHERE is_active = 1';
        }
        query += ' ORDER BY order_index ASC, name ASC';

        const { rows } = await db.query(query);
        const lang = req.query.lang;
        const translatedRows = await applyTranslationsToRows(rows, 'staff', lang);
        res.json({ success: true, data: translatedRows });
    } catch (error) {
        console.error('Error fetching staff:', error);
        res.status(500).json({ success: false, error: 'Failed to fetch staff' });
    }
};

/**
 * Get single staff member by ID
 * GET /api/staff/:id
 */
export const getStaffById = async (req, res) => {
    try {
        const { rows } = await db.query('SELECT * FROM staff WHERE id = $1', [req.params.id]);
        if (!rows[0]) {
            return res.status(404).json({ success: false, error: 'Staff member not found' });
        }
        const lang = req.query.lang;
        const translatedRow = await applyTranslationsToRow(rows[0], 'staff', lang);
        res.json({ success: true, data: translatedRow });
    } catch (error) {
        console.error('Error fetching staff member:', error);
        res.status(500).json({ success: false, error: 'Failed to fetch staff member' });
    }
};

/**
 * Create staff member (admin only)
 * POST /api/staff
 */
export const createStaff = async (req, res) => {
    try {
        const { name, title, specialization, bio, email, phone, order_index } = req.body;

        if (!name || !title) {
            return res.status(400).json({ success: false, error: 'Name and title are required' });
        }

        const image_url = req.file ? (await persistFile(req.file, 'staff')).url : null;

        const { rows } = await db.query(
            `
      INSERT INTO staff (name, title, specialization, bio, image_url, email, phone, order_index)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *
    `,
            [
                name,
                title,
                specialization || null,
                bio || null,
                image_url,
                email || null,
                phone || null,
                order_index || 0,
            ]
        );

        res.status(201).json({ success: true, data: rows[0] });
    } catch (error) {
        console.error('Error creating staff member:', error);
        res.status(500).json({ success: false, error: 'Failed to create staff member' });
    }
};

/**
 * Update staff member (admin only)
 * PUT /api/staff/:id
 */
export const updateStaff = async (req, res) => {
    try {
        const { rows: existingRows } = await db.query('SELECT * FROM staff WHERE id = $1', [
            req.params.id,
        ]);
        const existing = existingRows[0];
        if (!existing) {
            return res.status(404).json({ success: false, error: 'Staff member not found' });
        }

        const { name, title, specialization, bio, email, phone, order_index, is_active } = req.body;
        let image_url = existing.image_url;

        if (req.file) {
            // Delete old image if exists
            if (existing.image_url) {
                await removeFile(existing.image_url);
            }
            image_url = (await persistFile(req.file, 'staff')).url;
        }

        const { consultation_status } = req.body;
        const newIsActive =
            is_active !== undefined
                ? is_active === 'false' || is_active === false
                    ? 0
                    : 1
                : existing.is_active;

        await db.query(
            `
      UPDATE staff SET 
        name = $1, title = $2, specialization = $3, bio = $4, 
        image_url = $5, email = $6, phone = $7, order_index = $8, 
        is_active = $9, consultation_status = $10, updated_at = CURRENT_TIMESTAMP
      WHERE id = $11
    `,
            [
                name || existing.name,
                title || existing.title,
                specialization !== undefined ? specialization : existing.specialization,
                bio !== undefined ? bio : existing.bio,
                image_url,
                email !== undefined ? email : existing.email,
                phone !== undefined ? phone : existing.phone,
                order_index !== undefined ? order_index : existing.order_index,
                newIsActive,
                consultation_status !== undefined
                    ? consultation_status
                    : existing.consultation_status,
                req.params.id,
            ]
        );

        const { rows } = await db.query('SELECT * FROM staff WHERE id = $1', [req.params.id]);
        res.json({ success: true, data: rows[0] });
    } catch (error) {
        console.error('Error updating staff member:', error);
        res.status(500).json({ success: false, error: 'Failed to update staff member' });
    }
};

/**
 * Reorder staff members (admin only)
 * PATCH /api/staff/reorder
 */
export const reorderStaff = async (req, res) => {
    try {
        const { order } = req.body;

        if (!Array.isArray(order)) {
            return res.status(400).json({ success: false, error: 'Order must be an array' });
        }

        // Update order_index for each staff member
        for (let i = 0; i < order.length; i++) {
            const staffId = order[i];
            await db.query(
                'UPDATE staff SET order_index = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2',
                [i, staffId]
            );
        }

        res.json({ success: true, message: 'Staff order updated successfully' });
    } catch (error) {
        console.error('Error reordering staff:', error);
        res.status(500).json({ success: false, error: 'Failed to reorder staff' });
    }
};

/**
 * Delete staff member (admin only)
 * DELETE /api/staff/:id
 */
export const deleteStaff = async (req, res) => {
    try {
        const { rows } = await db.query('SELECT * FROM staff WHERE id = $1', [req.params.id]);
        const existing = rows[0];
        if (!existing) {
            return res.status(404).json({ success: false, error: 'Staff member not found' });
        }

        // Clean up related records in correct order (respecting foreign keys)
        // 1. Delete translations for this staff member
        await db.query(
            'DELETE FROM content_translations WHERE entity_type = $1 AND entity_id = $2',
            ['staff', req.params.id]
        );

        // 2. Delete profiles_media for this staff member
        await db.query('DELETE FROM profiles_media WHERE entity_type = $1 AND entity_id = $2', [
            'staff',
            req.params.id,
        ]);

        // 3. Delete staff_calendar (has ON DELETE CASCADE but being explicit)
        await db.query('DELETE FROM staff_calendar WHERE staff_id = $1', [req.params.id]);

        // 4. Delete staff_blocked_times (has ON DELETE CASCADE but being explicit)
        await db.query('DELETE FROM staff_blocked_times WHERE staff_id = $1', [req.params.id]);

        // 5. Delete staff_procedures links
        await db.query('DELETE FROM staff_procedures WHERE staff_id = $1', [req.params.id]);

        // 6. Set author_id to NULL for news articles by this staff member
        await db.query('UPDATE news SET author_id = NULL WHERE author_id = $1', [req.params.id]);

        // 7. Delete associated image file
        if (existing.image_url) {
            await removeFile(existing.image_url);
        }

        // 8. Finally delete the staff member
        await db.query('DELETE FROM staff WHERE id = $1', [req.params.id]);

        res.json({ success: true, message: 'Staff member deleted successfully' });
    } catch (error) {
        console.error('Error deleting staff member:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to delete staff member: ' + error.message,
        });
    }
};

/**
 * Get available staff for consultation
 * GET /api/staff/available
 */
export const getAvailableStaff = async (req, res) => {
    try {
        const { rows } = await db.query(`
            SELECT * FROM staff 
            WHERE is_active = 1 AND consultation_status = 'available'
            ORDER BY order_index ASC, name ASC
        `);
        res.json({ success: true, data: rows });
    } catch (error) {
        console.error('Error fetching available staff:', error);
        res.status(500).json({ success: false, error: 'Failed to fetch available staff' });
    }
};

/**
 * Update staff consultation status (admin only)
 * PATCH /api/staff/:id/consultation-status
 */
export const updateConsultationStatus = async (req, res) => {
    try {
        const { rows: existingRows } = await db.query('SELECT * FROM staff WHERE id = $1', [
            req.params.id,
        ]);
        if (!existingRows[0]) {
            return res.status(404).json({ success: false, error: 'Staff member not found' });
        }

        const { consultation_status } = req.body;

        if (!consultation_status || !['available', 'unavailable'].includes(consultation_status)) {
            return res.status(400).json({
                success: false,
                error: 'Invalid consultation_status. Must be "available" or "unavailable"',
            });
        }

        await db.query(
            `
            UPDATE staff SET 
                consultation_status = $1,
                updated_at = CURRENT_TIMESTAMP
            WHERE id = $2
        `,
            [consultation_status, req.params.id]
        );

        const { rows } = await db.query('SELECT * FROM staff WHERE id = $1', [req.params.id]);
        res.json({ success: true, data: rows[0] });
    } catch (error) {
        console.error('Error updating consultation status:', error);
        res.status(500).json({ success: false, error: 'Failed to update consultation status' });
    }
};

/**
 * Get staff calendar availability
 * GET /api/staff/:id/calendar
 */
export const getStaffCalendar = async (req, res) => {
    try {
        const { id } = req.params;
        const { start_date, end_date } = req.query;

        const { rows: staffRows } = await db.query('SELECT * FROM staff WHERE id = $1', [id]);
        const staff = staffRows[0];
        if (!staff) {
            return res.status(404).json({ success: false, error: 'Staff member not found' });
        }

        // Get recurring weekly schedule
        const { rows: weeklySchedule } = await db.query(
            `
            SELECT * FROM staff_calendar 
            WHERE staff_id = $1 
            ORDER BY day_of_week, start_time
        `,
            [id]
        );

        // Get blocked times within date range
        let blockedTimes = [];
        if (start_date && end_date) {
            const { rows } = await db.query(
                `
                SELECT * FROM staff_blocked_times 
                WHERE staff_id = $1 
                AND (
                    (start_datetime >= $2 AND start_datetime <= $3) OR
                    (end_datetime >= $2 AND end_datetime <= $3) OR
                    (start_datetime <= $2 AND end_datetime >= $3)
                )
                ORDER BY start_datetime
            `,
                [id, start_date, end_date]
            );
            blockedTimes = rows;
        } else {
            const { rows } = await db.query(
                `
                SELECT * FROM staff_blocked_times 
                WHERE staff_id = $1 
                ORDER BY start_datetime
            `,
                [id]
            );
            blockedTimes = rows;
        }

        res.json({
            success: true,
            data: {
                staff_id: parseInt(id),
                consultation_status: staff.consultation_status,
                consultation_duration_minutes: staff.consultation_duration_minutes || 30,
                weekly_schedule: weeklySchedule,
                blocked_times: blockedTimes,
            },
        });
    } catch (error) {
        console.error('Error fetching staff calendar:', error);
        res.status(500).json({ success: false, error: 'Failed to fetch staff calendar' });
    }
};

/**
 * Update staff calendar availability (weekly schedule)
 * PATCH /api/staff/:id/calendar-availability
 */
export const updateStaffCalendar = async (req, res) => {
    try {
        const { id } = req.params;
        const { weekly_schedule, consultation_duration_minutes } = req.body;

        const { rows: staffRows } = await db.query('SELECT * FROM staff WHERE id = $1', [id]);
        if (!staffRows[0]) {
            return res.status(404).json({ success: false, error: 'Staff member not found' });
        }

        // Update consultation duration if provided
        if (consultation_duration_minutes !== undefined) {
            if (![15, 30, 45, 60, 90, 120].includes(consultation_duration_minutes)) {
                return res.status(400).json({
                    success: false,
                    error: 'Invalid consultation duration. Must be 15, 30, 45, 60, 90, or 120 minutes',
                });
            }
            await db.query(
                `
                UPDATE staff SET 
                    consultation_duration_minutes = $1,
                    updated_at = CURRENT_TIMESTAMP
                WHERE id = $2
            `,
                [consultation_duration_minutes, id]
            );
        }

        // Update weekly schedule if provided
        if (weekly_schedule && Array.isArray(weekly_schedule)) {
            // Delete existing schedule
            await db.query('DELETE FROM staff_calendar WHERE staff_id = $1', [id]);

            // Insert new schedule
            for (const slot of weekly_schedule) {
                if (
                    slot.day_of_week >= 1 &&
                    slot.day_of_week <= 7 &&
                    slot.start_time &&
                    slot.end_time
                ) {
                    await db.query(
                        `
                        INSERT INTO staff_calendar (staff_id, day_of_week, start_time, end_time, is_recurring)
                        VALUES ($1, $2, $3, $4, $5)
                    `,
                        [
                            id,
                            slot.day_of_week,
                            slot.start_time,
                            slot.end_time,
                            slot.is_recurring !== undefined ? (slot.is_recurring ? 1 : 0) : 1,
                        ]
                    );
                }
            }
        }

        // Return updated calendar
        const { rows: updatedSchedule } = await db.query(
            `
            SELECT * FROM staff_calendar 
            WHERE staff_id = $1 
            ORDER BY day_of_week, start_time
        `,
            [id]
        );

        const { rows: updatedStaffRows } = await db.query('SELECT * FROM staff WHERE id = $1', [
            id,
        ]);

        res.json({
            success: true,
            data: {
                staff_id: parseInt(id),
                consultation_status: updatedStaffRows[0].consultation_status,
                consultation_duration_minutes:
                    updatedStaffRows[0].consultation_duration_minutes || 30,
                weekly_schedule: updatedSchedule,
            },
        });
    } catch (error) {
        console.error('Error updating staff calendar:', error);
        res.status(500).json({ success: false, error: 'Failed to update staff calendar' });
    }
};

/**
 * Add blocked time period
 * POST /api/staff/:id/blocked-times
 */
export const addBlockedTime = async (req, res) => {
    try {
        const { id } = req.params;
        const { start_datetime, end_datetime, reason } = req.body;

        const { rows: staffRows } = await db.query('SELECT * FROM staff WHERE id = $1', [id]);
        if (!staffRows[0]) {
            return res.status(404).json({ success: false, error: 'Staff member not found' });
        }

        if (!start_datetime || !end_datetime) {
            return res
                .status(400)
                .json({ success: false, error: 'Start and end datetime are required' });
        }

        if (new Date(end_datetime) <= new Date(start_datetime)) {
            return res
                .status(400)
                .json({ success: false, error: 'End datetime must be after start datetime' });
        }

        const { rows } = await db.query(
            `
            INSERT INTO staff_blocked_times (staff_id, start_datetime, end_datetime, reason)
            VALUES ($1, $2, $3, $4) RETURNING *
        `,
            [id, start_datetime, end_datetime, reason || null]
        );

        res.status(201).json({ success: true, data: rows[0] });
    } catch (error) {
        console.error('Error adding blocked time:', error);
        res.status(500).json({ success: false, error: 'Failed to add blocked time' });
    }
};

/**
 * Delete blocked time period
 * DELETE /api/staff/:id/blocked-times/:blockedTimeId
 */
export const deleteBlockedTime = async (req, res) => {
    try {
        const { id, blockedTimeId } = req.params;

        const { rows } = await db.query(
            `
            SELECT * FROM staff_blocked_times 
            WHERE id = $1 AND staff_id = $2
        `,
            [blockedTimeId, id]
        );

        if (!rows[0]) {
            return res.status(404).json({ success: false, error: 'Blocked time not found' });
        }

        await db.query('DELETE FROM staff_blocked_times WHERE id = $1', [blockedTimeId]);

        res.json({ success: true, message: 'Blocked time deleted successfully' });
    } catch (error) {
        console.error('Error deleting blocked time:', error);
        res.status(500).json({ success: false, error: 'Failed to delete blocked time' });
    }
};

/**
 * Get available slots for a specific staff member on a date
 * GET /api/staff/:id/available-slots
 */
export const getStaffAvailableSlots = async (req, res) => {
    try {
        const { id } = req.params;
        const { date } = req.query;

        if (!date) {
            return res.status(400).json({ success: false, error: 'Date is required' });
        }

        const { rows: staffRows } = await db.query('SELECT * FROM staff WHERE id = $1', [id]);
        const staff = staffRows[0];
        if (!staff) {
            return res.status(404).json({ success: false, error: 'Staff member not found' });
        }

        // Check if staff is available for consultations
        if (staff.consultation_status !== 'available') {
            return res.json({
                success: true,
                data: [],
                message: 'Staff member is not available for consultations',
            });
        }

        const requestedDate = new Date(date);
        // JavaScript: 0 = Sunday, 1 = Monday, ..., 6 = Saturday
        // Our DB: 1 = Monday, 2 = Tuesday, ..., 7 = Sunday
        const jsDay = requestedDate.getDay();
        const dayOfWeek = jsDay === 0 ? 7 : jsDay;

        // Get calendar availability for this day
        const { rows: calendarSlots } = await db.query(
            `
            SELECT * FROM staff_calendar 
            WHERE staff_id = $1 AND day_of_week = $2
            ORDER BY start_time
        `,
            [id, dayOfWeek]
        );

        if (calendarSlots.length === 0) {
            return res.json({ success: true, data: [], message: 'No availability for this day' });
        }

        // Get blocked times for this date
        const dateStart = `${date} 00:00:00`;
        const dateEnd = `${date} 23:59:59`;
        const { rows: blockedTimes } = await db.query(
            `
            SELECT * FROM staff_blocked_times 
            WHERE staff_id = $1 
            AND start_datetime <= $2 AND end_datetime >= $3
        `,
            [id, dateEnd, dateStart]
        );

        // Get existing bookings for this date
        const { rows: existingBookings } = await db.query(
            `
            SELECT booking_time, duration_minutes FROM bookings 
            WHERE staff_id = $1 AND booking_date = $2 AND status != 'cancelled'
        `,
            [id, date]
        );

        // Generate time slots
        const duration = staff.consultation_duration_minutes || 30;
        const availableSlots = [];

        for (const slot of calendarSlots) {
            const startTimeStr =
                typeof slot.start_time === 'string' ? slot.start_time : slot.start_time.toString();
            const endTimeStr =
                typeof slot.end_time === 'string' ? slot.end_time : slot.end_time.toString();
            const [startHour, startMin] = startTimeStr.split(':').map(Number);
            const [endHour, endMin] = endTimeStr.split(':').map(Number);

            let currentTime = startHour * 60 + startMin;
            const endTime = endHour * 60 + endMin;

            while (currentTime + duration <= endTime) {
                const slotStartTime = `${String(Math.floor(currentTime / 60)).padStart(2, '0')}:${String(currentTime % 60).padStart(2, '0')}`;
                const slotEndTime = currentTime + duration;
                const slotEndTimeStr = `${String(Math.floor(slotEndTime / 60)).padStart(2, '0')}:${String(slotEndTime % 60).padStart(2, '0')}`;

                // Check if slot is blocked
                const slotDateTime = `${date} ${slotStartTime}:00`;
                const slotEndDateTime = `${date} ${slotEndTimeStr}:00`;
                const isBlocked = blockedTimes.some((blocked) => {
                    return (
                        blocked.start_datetime <= slotEndDateTime &&
                        blocked.end_datetime >= slotDateTime
                    );
                });

                // Check if slot conflicts with existing bookings
                const hasConflict = existingBookings.some((booking) => {
                    const bTime =
                        typeof booking.booking_time === 'string'
                            ? booking.booking_time
                            : booking.booking_time.toString();
                    const [bookingHour, bookingMin] = bTime.split(':').map(Number);
                    const bookingStart = bookingHour * 60 + bookingMin;
                    const bookingEnd = bookingStart + booking.duration_minutes;
                    return currentTime < bookingEnd && slotEndTime > bookingStart;
                });

                if (!isBlocked && !hasConflict) {
                    availableSlots.push({
                        time: slotStartTime,
                        end_time: slotEndTimeStr,
                        available: true,
                    });
                }

                currentTime += duration;
            }
        }

        res.json({ success: true, data: availableSlots });
    } catch (error) {
        console.error('Error fetching staff available slots:', error);
        res.status(500).json({ success: false, error: 'Failed to fetch available slots' });
    }
};

/**
 * Get available staff for a specific date and time
 * GET /api/staff/available-at
 */
export const getAvailableStaffAt = async (req, res) => {
    try {
        const { date, time } = req.query;

        if (!date) {
            return res.status(400).json({ success: false, error: 'Date is required' });
        }

        const requestedDate = new Date(date);
        const jsDay = requestedDate.getDay();
        const dayOfWeek = jsDay === 0 ? 7 : jsDay;

        // Get all active staff with available consultation status
        const { rows: activeStaff } = await db.query(`
            SELECT * FROM staff 
            WHERE is_active = 1 AND consultation_status = 'available'
            ORDER BY order_index ASC, name ASC
        `);

        const availableStaff = [];

        for (const staff of activeStaff) {
            // Check if staff has calendar availability for this day
            let calendarQuery = `
                SELECT * FROM staff_calendar 
                WHERE staff_id = $1 AND day_of_week = $2
            `;
            const queryParams = [staff.id, dayOfWeek];
            let paramIdx = 3;

            if (time) {
                calendarQuery += ` AND start_time <= $${paramIdx} AND end_time > $${paramIdx + 1}`;
                queryParams.push(time, time);
                paramIdx += 2;
            }

            const { rows: calendarSlots } = await db.query(calendarQuery, queryParams);

            if (calendarSlots.length === 0) {
                continue;
            }

            // Check if this date/time is blocked
            if (time) {
                const checkDateTime = `${date} ${time}:00`;
                const { rows: blockedRows } = await db.query(
                    `
                    SELECT * FROM staff_blocked_times 
                    WHERE staff_id = $1 
                    AND start_datetime <= $2 AND end_datetime > $2
                `,
                    [staff.id, checkDateTime]
                );

                if (blockedRows[0]) {
                    continue;
                }

                // Check for existing booking
                const { rows: bookingRows } = await db.query(
                    `
                    SELECT * FROM bookings 
                    WHERE staff_id = $1 AND booking_date = $2 AND booking_time = $3 AND status != 'cancelled'
                `,
                    [staff.id, date, time]
                );

                if (bookingRows[0]) {
                    continue;
                }
            }

            availableStaff.push(staff);
        }

        res.json({ success: true, data: availableStaff });
    } catch (error) {
        console.error('Error fetching available staff at date/time:', error);
        res.status(500).json({ success: false, error: 'Failed to fetch available staff' });
    }
};

/**
 * Get dates with availability for a staff member
 * GET /api/staff/:id/available-dates
 */
export const getStaffAvailableDates = async (req, res) => {
    try {
        const { id } = req.params;
        const { start_date, end_date } = req.query;

        const { rows: staffRows } = await db.query('SELECT * FROM staff WHERE id = $1', [id]);
        const staff = staffRows[0];
        if (!staff) {
            return res.status(404).json({ success: false, error: 'Staff member not found' });
        }

        if (staff.consultation_status !== 'available') {
            return res.json({
                success: true,
                data: [],
                message: 'Staff member is not available for consultations',
            });
        }

        // Get the weekly schedule
        const { rows: weeklySchedule } = await db.query(
            `
            SELECT DISTINCT day_of_week FROM staff_calendar 
            WHERE staff_id = $1
        `,
            [id]
        );

        if (weeklySchedule.length === 0) {
            return res.json({ success: true, data: [], message: 'No weekly schedule configured' });
        }

        const availableDaysOfWeek = new Set(weeklySchedule.map((s) => s.day_of_week));

        // Generate dates for the range
        const start = start_date ? new Date(start_date) : new Date();
        const end = end_date
            ? new Date(end_date)
            : new Date(start.getTime() + 30 * 24 * 60 * 60 * 1000); // Default 30 days

        const availableDates = [];
        const current = new Date(start);

        while (current <= end) {
            const jsDay = current.getDay();
            const dayOfWeek = jsDay === 0 ? 7 : jsDay;

            if (availableDaysOfWeek.has(dayOfWeek)) {
                const dateStr = current.toISOString().split('T')[0];

                // Check if entire day is blocked
                const dateStart = `${dateStr} 00:00:00`;
                const dateEnd = `${dateStr} 23:59:59`;
                const { rows: blockedRows } = await db.query(
                    `
                    SELECT * FROM staff_blocked_times 
                    WHERE staff_id = $1 
                    AND start_datetime <= $2 AND end_datetime >= $3
                `,
                    [id, dateStart, dateEnd]
                );

                if (!blockedRows[0]) {
                    availableDates.push(dateStr);
                }
            }

            current.setDate(current.getDate() + 1);
        }

        res.json({ success: true, data: availableDates });
    } catch (error) {
        console.error('Error fetching available dates:', error);
        res.status(500).json({ success: false, error: 'Failed to fetch available dates' });
    }
};
