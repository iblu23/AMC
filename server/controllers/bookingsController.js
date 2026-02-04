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
export const getAvailableSlots = (req, res) => {
    try {
        const { date, service_id, staff_id } = req.query;

        if (!date) {
            return res.status(400).json({ success: false, error: 'Date is required' });
        }

        const dayOfWeek = new Date(date).getDay();

        // Get service duration
        let duration = 60;
        if (service_id) {
            const service = db.prepare('SELECT duration_minutes FROM services WHERE id = ?').get(service_id);
            if (service) duration = service.duration_minutes;
        }

        // Check if date is blocked
        let blockedQuery = 'SELECT * FROM blocked_dates WHERE blocked_date = ?';
        const blockedParams = [date];
        if (staff_id) {
            blockedQuery += ' AND (staff_id = ? OR staff_id IS NULL)';
            blockedParams.push(staff_id);
        }
        const blocked = db.prepare(blockedQuery).get(...blockedParams);
        if (blocked) {
            return res.json({ success: true, data: [], message: 'Date is not available' });
        }

        // Get available time slots for the day
        let slotsQuery = 'SELECT * FROM time_slots WHERE day_of_week = ? AND is_available = 1';
        const slotsParams = [dayOfWeek];
        if (staff_id) {
            slotsQuery += ' AND (staff_id = ? OR staff_id IS NULL)';
            slotsParams.push(staff_id);
        }
        const timeSlots = db.prepare(slotsQuery).all(...slotsParams);

        // If no time slots defined, use default 9:00-17:00
        const defaultSlots = timeSlots.length > 0 ? timeSlots : [
            { start_time: '09:00', end_time: '17:00' }
        ];

        // Get existing bookings for the date
        let bookingsQuery = 'SELECT booking_time, duration_minutes FROM bookings WHERE booking_date = ? AND status != ?';
        const bookingsParams = [date, 'cancelled'];
        if (staff_id) {
            bookingsQuery += ' AND staff_id = ?';
            bookingsParams.push(staff_id);
        }
        const existingBookings = db.prepare(bookingsQuery).all(...bookingsParams);

        // Generate available slots
        const availableSlots = [];
        const slotInterval = duration; // Use service duration as interval to prevent overlaps (e.g., 60m for consultations)

        for (const slot of defaultSlots) {
            const [startHour, startMin] = slot.start_time.split(':').map(Number);
            const [endHour, endMin] = slot.end_time.split(':').map(Number);

            let currentTime = startHour * 60 + startMin;
            const endTime = endHour * 60 + endMin;

            while (currentTime + duration <= endTime) {
                const slotStart = `${String(Math.floor(currentTime / 60)).padStart(2, '0')}:${String(currentTime % 60).padStart(2, '0')}`;
                const slotEnd = currentTime + duration;

                // Check if slot conflicts with existing bookings
                const hasConflict = existingBookings.some(booking => {
                    const [bookingHour, bookingMin] = booking.booking_time.split(':').map(Number);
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
export const getAllBookings = (req, res) => {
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

        if (status) {
            conditions.push('b.status = ?');
            params.push(status);
        }
        if (date_from) {
            conditions.push('b.booking_date >= ?');
            params.push(date_from);
        }
        if (date_to) {
            conditions.push('b.booking_date <= ?');
            params.push(date_to);
        }

        const whereClause = conditions.length > 0 ? 'WHERE ' + conditions.join(' AND ') : '';

        // Determine ORDER BY clause based on sort_by parameter
        let orderByClause = '';
        const validSortOrder = sort_order.toLowerCase() === 'asc' ? 'ASC' : 'DESC';
        
        switch (sort_by) {
            case 'date':
                // Sort by date and time together
                orderByClause = `ORDER BY b.booking_date ${validSortOrder}, b.booking_time ${validSortOrder}`;
                break;
            case 'specialist':
                // Sort by staff name, nulls last
                orderByClause = `ORDER BY CASE WHEN st.name IS NULL THEN 1 ELSE 0 END, st.name ${validSortOrder}, b.booking_date ${validSortOrder}`;
                break;
            case 'status':
                // Sort by status with custom order: pending, confirmed, completed, cancelled, no-show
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
                // Sort by payment status: unpaid, paid, refunded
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
                // Default: sort by creation order (newest first by default)
                orderByClause = `ORDER BY b.id ${validSortOrder}`;
                break;
        }

        const total = db.prepare(`SELECT COUNT(*) as count FROM bookings b ${whereClause}`).get(...params).count;

        const bookings = db.prepare(`
      SELECT b.*, s.name as service_name, st.name as staff_name
      FROM bookings b
      LEFT JOIN services s ON b.service_id = s.id
      LEFT JOIN staff st ON b.staff_id = st.id
      ${whereClause}
      ${orderByClause}
      LIMIT ? OFFSET ?
    `).all(...params, parseInt(limit), offset);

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
export const getBookingByReference = (req, res) => {
    try {
        const booking = db.prepare(`
      SELECT b.*, s.name as service_name, st.name as staff_name
      FROM bookings b
      LEFT JOIN services s ON b.service_id = s.id
      LEFT JOIN staff st ON b.staff_id = st.id
      WHERE b.booking_reference = ? OR b.id = ?
    `).get(req.params.reference, req.params.reference);

        if (!booking) {
            return res.status(404).json({ success: false, error: 'Booking not found' });
        }
        res.json({ success: true, data: booking });
    } catch (error) {
        console.error('Error fetching booking:', error);
        res.status(500).json({ success: false, error: 'Failed to fetch booking' });
    }
};

/**
 * Create new booking
 * POST /api/bookings
 */
export const createBooking = (req, res) => {
    try {
        const { service_id, staff_id, customer_name, customer_email, customer_phone, booking_date, booking_time, notes } = req.body;

        if (!service_id || !customer_name || !customer_email || !customer_phone || !booking_date || !booking_time) {
            return res.status(400).json({ success: false, error: 'Missing required fields' });
        }

        // Get service details
        const service = db.prepare('SELECT * FROM services WHERE id = ? AND is_active = 1').get(service_id);
        if (!service) {
            return res.status(400).json({ success: false, error: 'Invalid service' });
        }

        // Check slot availability
        const existingBooking = db.prepare(`
      SELECT * FROM bookings 
      WHERE booking_date = ? AND booking_time = ? AND status != 'cancelled'
      ${staff_id ? 'AND staff_id = ?' : ''}
    `).get(booking_date, booking_time, ...(staff_id ? [staff_id] : []));

        if (existingBooking) {
            return res.status(400).json({ success: false, error: 'Time slot is no longer available' });
        }

        const booking_reference = generateBookingReference();

        const result = db.prepare(`
      INSERT INTO bookings (
        booking_reference, service_id, staff_id, customer_name, customer_email, 
        customer_phone, booking_date, booking_time, duration_minutes, notes, amount
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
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
        );

        const newBooking = db.prepare(`
      SELECT b.*, s.name as service_name
      FROM bookings b
      LEFT JOIN services s ON b.service_id = s.id
      WHERE b.id = ?
    `).get(result.lastInsertRowid);

        res.status(201).json({ success: true, data: newBooking });
    } catch (error) {
        console.error('Error creating booking:', error);
        res.status(500).json({ success: false, error: 'Failed to create booking' });
    }
};

/**
 * Create consultation booking (no service required)
 * POST /api/bookings/consultation
 */
export const createConsultation = (req, res) => {
    try {
        const { customer_name, customer_email, customer_phone, booking_date, booking_time, notes, staff_id } = req.body;

        if (!customer_name || !customer_email || !customer_phone || !booking_date || !booking_time) {
            return res.status(400).json({ success: false, error: 'Missing required fields' });
        }

        // Validate staff_id if provided
        if (staff_id) {
            const staff = db.prepare('SELECT * FROM staff WHERE id = ? AND is_active = 1 AND consultation_status = ?').get(staff_id, 'available');
            if (!staff) {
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
      WHERE booking_date = ? AND booking_time = ? AND status != 'cancelled'
    `;
        const queryParams = [booking_date, booking_time];

        if (staff_id) {
            existingBookingQuery += ' AND staff_id = ?';
            queryParams.push(staff_id);
        }

        const existingBooking = db.prepare(existingBookingQuery).get(...queryParams);

        if (existingBooking) {
            return res.status(400).json({ success: false, error: 'Time slot is no longer available' });
        }

        const booking_reference = generateBookingReference();
        
        // Ensure booking reference is unique
        let attempts = 0;
        let uniqueReference = booking_reference;
        while (attempts < 10) {
            const existing = db.prepare('SELECT id FROM bookings WHERE booking_reference = ?').get(uniqueReference);
            if (!existing) break;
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
            let consultationService = db.prepare('SELECT id FROM services WHERE slug LIKE ? AND price = 0 LIMIT 1').get('%konsultacja%');

            if (!consultationService) {
                // Try any free service
                consultationService = db.prepare('SELECT id FROM services WHERE price = 0 LIMIT 1').get();
            }

            if (!consultationService) {
                // Create default free consultation service if none exists
                try {
                    const result = db.prepare(`
              INSERT INTO services (name, slug, description, duration_minutes, price, category, is_active)
              VALUES (?, ?, ?, ?, ?, ?, 1)
            `).run(
                        'Bezpłatna Konsultacja',
                        `bezplatna-konsultacja-${Date.now()}`, // Make slug unique
                        'Bezpłatna konsultacja online lub telefoniczna.',
                        60,
                        0,
                        'Konsultacje'
                    );
                    serviceId = result.lastInsertRowid;
                    console.log('Created default free consultation service with ID:', serviceId);
                } catch (insertErr) {
                    console.error('Failed to create consultation service:', insertErr);
                    // Try to get any existing service as fallback
                    const fallbackService = db.prepare('SELECT id FROM services LIMIT 1').get();
                    if (fallbackService) {
                        serviceId = fallbackService.id;
                        console.log('Using fallback service with ID:', serviceId);
                    } else {
                        throw insertErr;
                    }
                }
            } else {
                serviceId = consultationService.id;
            }
        } catch (err) {
            console.error('Error finding/creating consultation service:', err);
            return res.status(500).json({ success: false, error: 'Failed to process consultation booking' });
        }

        const result = db.prepare(`
      INSERT INTO bookings (
        booking_reference, service_id, staff_id, customer_name, customer_email, 
        customer_phone, booking_date, booking_time, duration_minutes, notes, amount, payment_status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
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
        );

        const newBooking = db.prepare(`
      SELECT b.*, COALESCE(s.name, 'Bezpłatna konsultacja') as service_name, st.name as staff_name
      FROM bookings b
      LEFT JOIN services s ON b.service_id = s.id
      LEFT JOIN staff st ON b.staff_id = st.id
      WHERE b.id = ?
    `).get(result.lastInsertRowid);

        res.status(201).json({ success: true, data: newBooking });
    } catch (error) {
        console.error('CRITICAL ERROR creating consultation booking:', error);
        res.status(500).json({ success: false, error: error.message || 'Failed to create consultation booking' });
    }
};

/**
 * Update booking status (admin only)
 * PUT /api/bookings/:id/status
 */
export const updateBookingStatus = (req, res) => {
    try {
        const { status } = req.body;
        const validStatuses = ['pending', 'confirmed', 'completed', 'cancelled', 'no-show'];

        if (!validStatuses.includes(status)) {
            return res.status(400).json({ success: false, error: 'Invalid status' });
        }

        const existing = db.prepare('SELECT * FROM bookings WHERE id = ?').get(req.params.id);
        if (!existing) {
            return res.status(404).json({ success: false, error: 'Booking not found' });
        }

        db.prepare('UPDATE bookings SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?')
            .run(status, req.params.id);

        const updated = db.prepare('SELECT * FROM bookings WHERE id = ?').get(req.params.id);
        res.json({ success: true, data: updated });
    } catch (error) {
        console.error('Error updating booking status:', error);
        res.status(500).json({ success: false, error: 'Failed to update booking status' });
    }
};

/**
 * Cancel booking
 * DELETE /api/bookings/:id
 */
export const cancelBooking = (req, res) => {
    try {
        const { email } = req.body;
        const existing = db.prepare('SELECT * FROM bookings WHERE id = ? OR booking_reference = ?')
            .get(req.params.id, req.params.id);

        if (!existing) {
            return res.status(404).json({ success: false, error: 'Booking not found' });
        }

        // Verify email matches (basic security for customer cancellation)
        if (email && existing.customer_email !== email) {
            return res.status(403).json({ success: false, error: 'Email does not match booking' });
        }

        db.prepare('UPDATE bookings SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?')
            .run('cancelled', existing.id);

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
        const admin = db.prepare('SELECT password_hash FROM admin_users WHERE id = ?').get(adminId);
        if (!admin) {
            return res.status(404).json({ success: false, error: 'Admin user not found' });
        }

        const isValid = await bcrypt.compare(password, admin.password_hash);
        if (!isValid) {
            return res.status(403).json({ success: false, error: 'Invalid admin password' });
        }

        // Execute deletion in a transaction
        const deleteStmt = db.prepare('DELETE FROM bookings WHERE id = ?');

        const deleteMany = db.transaction((bookingIds) => {
            for (const id of bookingIds) {
                deleteStmt.run(id);
            }
        });

        deleteMany(ids);

        res.json({
            success: true,
            message: `Successfully deleted ${ids.length} booking records`
        });
    } catch (error) {
        console.error('Bulk delete error:', error);
        res.status(500).json({ success: false, error: 'Failed to delete bookings' });
    }
};
