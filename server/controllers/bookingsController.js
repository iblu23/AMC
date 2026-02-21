import db from '../config/database.js';
import crypto from 'crypto';
import bcrypt from 'bcryptjs';

// Generate unique booking reference
const generateBookingReference = () => {
    const timestamp = Date.now().toString(36).toUpperCase();
    const random = crypto.randomBytes(4).toString('hex').toUpperCase(); // Increased to 4 bytes for more uniqueness
    return `AMC-${timestamp}-${random}`;
};

/**
 * Get available time slots for a date
 * GET /api/bookings/available-slots
 */
export const getAvailableSlots = async (req, res) => {
    try {
        const { date, service_id, staff_id } = req.query;

        if (!date) {
            return res.status(400).json({ success: false, error: 'Date is required' });
        }

        const dayOfWeek = new Date(date).getDay();

        // Get service duration
        let duration = 60;
        if (service_id) {
            const { rows } = await db.query('SELECT duration_minutes FROM services WHERE id = $1', [service_id]);
            if (rows[0]) duration = rows[0].duration_minutes;
        }

        // Check if date is blocked
        let blockedQuery = 'SELECT * FROM blocked_dates WHERE blocked_date = $1';
        const blockedParams = [date];
        let paramIdx = 2;
        if (staff_id) {
            blockedQuery += ` AND (staff_id = $${paramIdx} OR staff_id IS NULL)`;
            blockedParams.push(staff_id);
            paramIdx++;
        }
        const { rows: blockedRows } = await db.query(blockedQuery, blockedParams);
        if (blockedRows[0]) {
            return res.json({ success: true, data: [], message: 'Date is not available' });
        }

        // Get available time slots for the day
        let slotsQuery = 'SELECT * FROM time_slots WHERE day_of_week = $1 AND is_available = 1';
        const slotsParams = [dayOfWeek];
        let slotParamIdx = 2;
        if (staff_id) {
            slotsQuery += ` AND (staff_id = $${slotParamIdx} OR staff_id IS NULL)`;
            slotsParams.push(staff_id);
            slotParamIdx++;
        }
        const { rows: timeSlots } = await db.query(slotsQuery, slotsParams);

        // If no time slots defined, use default 9:00-17:00
        const defaultSlots = timeSlots.length > 0 ? timeSlots : [
            { start_time: '09:00', end_time: '17:00' }
        ];

        // Get existing bookings for the date
        let bookingsQuery = 'SELECT booking_time, duration_minutes FROM bookings WHERE booking_date = $1 AND status != $2';
        const bookingsParams = [date, 'cancelled'];
        let bParamIdx = 3;
        if (staff_id) {
            bookingsQuery += ` AND staff_id = $${bParamIdx}`;
            bookingsParams.push(staff_id);
            bParamIdx++;
        }
        const { rows: existingBookings } = await db.query(bookingsQuery, bookingsParams);

        // Generate available slots
        const availableSlots = [];
        const slotInterval = duration; // Use service duration as interval to prevent overlaps (e.g., 60m for consultations)

        for (const slot of defaultSlots) {
            const startTimeStr = typeof slot.start_time === 'string' ? slot.start_time : slot.start_time.toString();
            const endTimeStr = typeof slot.end_time === 'string' ? slot.end_time : slot.end_time.toString();
            const [startHour, startMin] = startTimeStr.split(':').map(Number);
            const [endHour, endMin] = endTimeStr.split(':').map(Number);

            let currentTime = startHour * 60 + startMin;
            const endTime = endHour * 60 + endMin;

            while (currentTime + duration <= endTime) {
                const slotStart = `${String(Math.floor(currentTime / 60)).padStart(2, '0')}:${String(currentTime % 60).padStart(2, '0')}`;
                const slotEnd = currentTime + duration;

                // Check if slot conflicts with existing bookings
                const hasConflict = existingBookings.some(booking => {
                    const bTime = typeof booking.booking_time === 'string' ? booking.booking_time : booking.booking_time.toString();
                    const [bookingHour, bookingMin] = bTime.split(':').map(Number);
                    const bookingStart = bookingHour * 60 + bookingMin;
                    const bookingEnd = bookingStart + booking.duration_minutes;

                    return (currentTime < bookingEnd && slotEnd > bookingStart);
                });

                if (!hasConflict) {
                    availableSlots.push({
                        time: slotStart,
                        end_time: `${String(Math.floor(slotEnd / 60)).padStart(2, '0')}:${String(slotEnd % 60).padStart(2, '0')}`,
                        available: true
                    });
                }

                currentTime += slotInterval;
            }
        }

        res.json({ success: true, data: availableSlots });
    } catch (error) {
        console.error('Error fetching available slots:', error);
        res.status(500).json({ success: false, error: 'Failed to fetch available slots' });
    }
};

/**
 * Get all bookings (admin only)
 * GET /api/bookings
 * Query params:
 * - status: filter by status (pending, confirmed, completed, cancelled, no-show)
 * - date_from: filter bookings from this date
 * - date_to: filter bookings to this date
 * - sort_by: date|specialist|status|payment_status|created (default: created)
 * - sort_order: asc|desc (default: desc)
 * - page: page number (default: 1)
 * - limit: items per page (default: 20)
 */
export const getAllBookings = async (req, res) => {
    try {
        const { 
            status, 
            date_from, 
            date_to, 
            sort_by = 'created', 
            sort_order = 'desc',
            page = 1, 
            limit = 20 
        } = req.query;
        const offset = (page - 1) * limit;

        const conditions = [];
        const params = [];
        let paramIdx = 1;

        if (status) {
            conditions.push(`b.status = $${paramIdx++}`);
            params.push(status);
        }
        if (date_from) {
            conditions.push(`b.booking_date >= $${paramIdx++}`);
            params.push(date_from);
        }
        if (date_to) {
            conditions.push(`b.booking_date <= $${paramIdx++}`);
            params.push(date_to);
        }

        const whereClause = conditions.length > 0 ? 'WHERE ' + conditions.join(' AND ') : '';

        // Determine ORDER BY clause based on sort_by parameter
        let orderByClause = '';
        const validSortOrder = sort_order.toLowerCase() === 'asc' ? 'ASC' : 'DESC';
        
        switch (sort_by) {
            case 'date':
                orderByClause = `ORDER BY b.booking_date ${validSortOrder}, b.booking_time ${validSortOrder}`;
                break;
            case 'specialist':
                orderByClause = `ORDER BY CASE WHEN st.name IS NULL THEN 1 ELSE 0 END, st.name ${validSortOrder}, b.booking_date ${validSortOrder}`;
                break;
            case 'status':
                orderByClause = `ORDER BY 
                    CASE b.status 
                        WHEN 'pending' THEN 1 
                        WHEN 'confirmed' THEN 2 
                        WHEN 'completed' THEN 3 
                        WHEN 'cancelled' THEN 4 
                        WHEN 'no-show' THEN 5 
                        ELSE 6 
                    END ${validSortOrder}, 
                    b.booking_date ${validSortOrder}`;
                break;
            case 'payment_status':
                orderByClause = `ORDER BY 
                    CASE b.payment_status 
                        WHEN 'unpaid' THEN 1 
                        WHEN 'paid' THEN 2 
                        WHEN 'refunded' THEN 3 
                        ELSE 4 
                    END ${validSortOrder}, 
                    b.booking_date ${validSortOrder}`;
                break;
            case 'created':
            default:
                orderByClause = `ORDER BY b.id ${validSortOrder}`;
                break;
        }

        const totalResult = await db.query(`SELECT COUNT(*) as count FROM bookings b ${whereClause}`, params);
        const total = parseInt(totalResult.rows[0].count);

        const limitParam = paramIdx++;
        const offsetParam = paramIdx++;
        const { rows: bookings } = await db.query(`
      SELECT b.*, s.name as service_name, st.name as staff_name
      FROM bookings b
      LEFT JOIN services s ON b.service_id = s.id
      LEFT JOIN staff st ON b.staff_id = st.id
      ${whereClause}
      ${orderByClause}
      LIMIT $${limitParam} OFFSET $${offsetParam}
    `, [...params, parseInt(limit), offset]);

        res.json({
            success: true,
            data: bookings,
            pagination: { 
                page: parseInt(page), 
                limit: parseInt(limit), 
                total, 
                totalPages: Math.ceil(total / limit),
                sort_by,
                sort_order: validSortOrder.toLowerCase()
            }
        });
    } catch (error) {
        console.error('Error fetching bookings:', error);
        res.status(500).json({ success: false, error: 'Failed to fetch bookings' });
    }
};

/**
 * Get booking by reference
 * GET /api/bookings/:reference
 */
export const getBookingByReference = async (req, res) => {
    try {
        const { rows } = await db.query(`
      SELECT b.*, s.name as service_name, st.name as staff_name
      FROM bookings b
      LEFT JOIN services s ON b.service_id = s.id
      LEFT JOIN staff st ON b.staff_id = st.id
      WHERE b.booking_reference = $1 OR b.id = $2
    `, [req.params.reference, isNaN(req.params.reference) ? -1 : req.params.reference]);

        if (!rows[0]) {
            return res.status(404).json({ success: false, error: 'Booking not found' });
        }
        res.json({ success: true, data: rows[0] });
    } catch (error) {
        console.error('Error fetching booking:', error);
        res.status(500).json({ success: false, error: 'Failed to fetch booking' });
    }
};

/**
 * Create new booking
 * POST /api/bookings
 */
export const createBooking = async (req, res) => {
    try {
        const { service_id, staff_id, customer_name, customer_email, customer_phone, booking_date, booking_time, notes } = req.body;

        if (!service_id || !customer_name || !customer_email || !customer_phone || !booking_date || !booking_time) {
            return res.status(400).json({ success: false, error: 'Missing required fields' });
        }

        // Get service details
        const { rows: serviceRows } = await db.query('SELECT * FROM services WHERE id = $1 AND is_active = 1', [service_id]);
        const service = serviceRows[0];
        if (!service) {
            return res.status(400).json({ success: false, error: 'Invalid service' });
        }

        // Check slot availability
        let existQuery = 'SELECT * FROM bookings WHERE booking_date = $1 AND booking_time = $2 AND status != \'cancelled\'';
        const existParams = [booking_date, booking_time];
        const eParamIdx = 3;
        if (staff_id) {
            existQuery += ` AND staff_id = $${eParamIdx}`;
            existParams.push(staff_id);
        }
        const { rows: existingRows } = await db.query(existQuery, existParams);

        if (existingRows[0]) {
            return res.status(400).json({ success: false, error: 'Time slot is no longer available' });
        }

        const booking_reference = generateBookingReference();

        const { rows: insertRows } = await db.query(`
      INSERT INTO bookings (
        booking_reference, service_id, staff_id, customer_name, customer_email, 
        customer_phone, booking_date, booking_time, duration_minutes, notes, amount
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11) RETURNING id
    `, [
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
            service.price
        ]);

        const { rows: newBookingRows } = await db.query(`
      SELECT b.*, s.name as service_name
      FROM bookings b
      LEFT JOIN services s ON b.service_id = s.id
      WHERE b.id = $1
    `, [insertRows[0].id]);

        res.status(201).json({ success: true, data: newBookingRows[0] });
    } catch (error) {
        console.error('Error creating booking:', error);
        res.status(500).json({ success: false, error: 'Failed to create booking' });
    }
};

/**
 * Create consultation booking (no service required)
 * POST /api/bookings/consultation
 */
export const createConsultation = async (req, res) => {
    try {
        const { customer_name, customer_email, customer_phone, booking_date, booking_time, notes, staff_id } = req.body;

        if (!customer_name || !customer_email || !customer_phone || !booking_date || !booking_time) {
            return res.status(400).json({ success: false, error: 'Missing required fields' });
        }

        // Validate staff_id if provided
        if (staff_id) {
            const { rows: staffRows } = await db.query('SELECT * FROM staff WHERE id = $1 AND is_active = 1 AND consultation_status = $2', [staff_id, 'available']);
            if (!staffRows[0]) {
                return res.status(400).json({ success: false, error: 'Selected staff member is not available for consultation' });
            }
        }

        // Validate email format
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(customer_email)) {
            return res.status(400).json({ success: false, error: 'Invalid email format' });
        }

        // Validate date is not in the past
        const bookingDate = new Date(booking_date);
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        if (bookingDate < today) {
            return res.status(400).json({ success: false, error: 'Cannot book in the past' });
        }

        // Check slot availability (including staff_id if provided)
        let existingBookingQuery = `
      SELECT * FROM bookings 
      WHERE booking_date = $1 AND booking_time = $2 AND status != 'cancelled'
    `;
        const queryParams = [booking_date, booking_time];
        let qParamIdx = 3;

        if (staff_id) {
            existingBookingQuery += ` AND staff_id = $${qParamIdx}`;
            queryParams.push(staff_id);
            qParamIdx++;
        }

        const { rows: existingBookingRows } = await db.query(existingBookingQuery, queryParams);

        if (existingBookingRows[0]) {
            return res.status(400).json({ success: false, error: 'Time slot is no longer available' });
        }

        const booking_reference = generateBookingReference();
        
        // Ensure booking reference is unique
        let attempts = 0;
        let uniqueReference = booking_reference;
        while (attempts < 10) {
            const { rows: refRows } = await db.query('SELECT id FROM bookings WHERE booking_reference = $1', [uniqueReference]);
            if (!refRows[0]) break;
            uniqueReference = generateBookingReference();
            attempts++;
        }
        
        if (attempts >= 10) {
            return res.status(500).json({ success: false, error: 'Failed to generate unique booking reference' });
        }

        // Find or create free consultation service
        let serviceId = null;
        try {
            // Try to find free consultation service
            let { rows: consultRows } = await db.query("SELECT id FROM services WHERE slug LIKE '%konsultacja%' AND price = 0 LIMIT 1");

            if (!consultRows[0]) {
                // Try any free service
                const { rows: freeRows } = await db.query('SELECT id FROM services WHERE price = 0 LIMIT 1');
                consultRows = freeRows;
            }

            if (!consultRows[0]) {
                // Create default free consultation service if none exists
                try {
                    const { rows: newServiceRows } = await db.query(`
              INSERT INTO services (name, slug, description, duration_minutes, price, category, is_active)
              VALUES ($1, $2, $3, $4, $5, $6, 1) RETURNING id
            `, [
                        'Bezpłatna Konsultacja',
                        `bezplatna-konsultacja-${Date.now()}`,
                        'Bezpłatna konsultacja online lub telefoniczna.',
                        60,
                        0,
                        'Konsultacje'
                    ]);
                    serviceId = newServiceRows[0].id;
                    console.log('Created default free consultation service with ID:', serviceId);
                } catch (insertErr) {
                    console.error('Failed to create consultation service:', insertErr);
                    const { rows: fallbackRows } = await db.query('SELECT id FROM services LIMIT 1');
                    if (fallbackRows[0]) {
                        serviceId = fallbackRows[0].id;
                        console.log('Using fallback service with ID:', serviceId);
                    } else {
                        throw insertErr;
                    }
                }
            } else {
                serviceId = consultRows[0].id;
            }
        } catch (err) {
            console.error('Error finding/creating consultation service:', err);
            return res.status(500).json({ success: false, error: 'Failed to process consultation booking' });
        }

        const { rows: insertRows } = await db.query(`
      INSERT INTO bookings (
        booking_reference, service_id, staff_id, customer_name, customer_email, 
        customer_phone, booking_date, booking_time, duration_minutes, notes, amount, payment_status
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12) RETURNING id
    `, [
            uniqueReference,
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
            'paid'
        ]);

        const { rows: newBookingRows } = await db.query(`
      SELECT b.*, COALESCE(s.name, 'Bezpłatna konsultacja') as service_name, st.name as staff_name
      FROM bookings b
      LEFT JOIN services s ON b.service_id = s.id
      LEFT JOIN staff st ON b.staff_id = st.id
      WHERE b.id = $1
    `, [insertRows[0].id]);

        res.status(201).json({ success: true, data: newBookingRows[0] });
    } catch (error) {
        console.error('CRITICAL ERROR creating consultation booking:', error);
        res.status(500).json({ success: false, error: error.message || 'Failed to create consultation booking' });
    }
};

/**
 * Update booking status (admin only)
 * PUT /api/bookings/:id/status
 */
export const updateBookingStatus = async (req, res) => {
    try {
        const { status } = req.body;
        const validStatuses = ['pending', 'confirmed', 'completed', 'cancelled', 'no-show'];

        if (!validStatuses.includes(status)) {
            return res.status(400).json({ success: false, error: 'Invalid status' });
        }

        const { rows: existingRows } = await db.query('SELECT * FROM bookings WHERE id = $1', [req.params.id]);
        if (!existingRows[0]) {
            return res.status(404).json({ success: false, error: 'Booking not found' });
        }

        await db.query('UPDATE bookings SET status = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2', [status, req.params.id]);

        const { rows } = await db.query('SELECT * FROM bookings WHERE id = $1', [req.params.id]);
        res.json({ success: true, data: rows[0] });
    } catch (error) {
        console.error('Error updating booking status:', error);
        res.status(500).json({ success: false, error: 'Failed to update booking status' });
    }
};

/**
 * Cancel booking
 * DELETE /api/bookings/:id
 */
export const cancelBooking = async (req, res) => {
    try {
        const { email } = req.body;
        const { rows } = await db.query('SELECT * FROM bookings WHERE id = $1 OR booking_reference = $1', [req.params.id]);
        const existing = rows[0];

        if (!existing) {
            return res.status(404).json({ success: false, error: 'Booking not found' });
        }

        // Verify email matches (basic security for customer cancellation)
        if (email && existing.customer_email !== email) {
            return res.status(403).json({ success: false, error: 'Email does not match booking' });
        }

        await db.query('UPDATE bookings SET status = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2', ['cancelled', existing.id]);

        res.json({ success: true, message: 'Booking cancelled successfully' });
    } catch (error) {
        console.error('Error cancelling booking:', error);
        res.status(500).json({ success: false, error: 'Failed to cancel booking' });
    }
};

/**
 * Bulk delete bookings (admin only, password required)
 * POST /api/bookings/bulk-delete
 */
export const bulkDeleteBookings = async (req, res) => {
    try {
        const { ids, password } = req.body;
        const adminId = req.user.id;

        if (!ids || !Array.isArray(ids) || ids.length === 0) {
            return res.status(400).json({ success: false, error: 'No bookings selected' });
        }

        if (!password) {
            return res.status(401).json({ success: false, error: 'Admin password is required for deletion' });
        }

        // Verify password
        const { rows: adminRows } = await db.query('SELECT password_hash FROM admin_users WHERE id = $1', [adminId]);
        if (!adminRows[0]) {
            return res.status(404).json({ success: false, error: 'Admin user not found' });
        }

        const isValid = await bcrypt.compare(password, adminRows[0].password_hash);
        if (!isValid) {
            return res.status(403).json({ success: false, error: 'Invalid admin password' });
        }

        // Execute deletion in a transaction
        const client = await db.connect();
        try {
            await client.query('BEGIN');
            for (const id of ids) {
                await client.query('DELETE FROM bookings WHERE id = $1', [id]);
            }
            await client.query('COMMIT');
        } catch (txErr) {
            await client.query('ROLLBACK');
            throw txErr;
        } finally {
            client.release();
        }

        res.json({
            success: true,
            message: `Successfully deleted ${ids.length} booking records`
        });
    } catch (error) {
        console.error('Bulk delete error:', error);
        res.status(500).json({ success: false, error: 'Failed to delete bookings' });
    }
};
