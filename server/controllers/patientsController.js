import db from '../config/database.js';

/**
 * Get all patients
 * GET /api/patients
 */
export const getAllPatients = async (req, res) => {
  try {
    const { search, active_only = 'true', page = 1, limit = 50 } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(limit);

    let whereClause = '';
    const conditions = [];
    const params = [];
    let paramIdx = 1;

    if (active_only === 'true') {
      conditions.push('is_active = 1');
    }
    if (search) {
      conditions.push(`(first_name ILIKE $${paramIdx} OR last_name ILIKE $${paramIdx} OR email ILIKE $${paramIdx} OR phone ILIKE $${paramIdx})`);
      params.push(`%${search}%`);
      paramIdx++;
    }

    if (conditions.length > 0) {
      whereClause = 'WHERE ' + conditions.join(' AND ');
    }

    const { rows: patients } = await db.query(`
      SELECT * FROM patients ${whereClause}
      ORDER BY last_name, first_name
      LIMIT $${paramIdx++} OFFSET $${paramIdx++}
    `, [...params, parseInt(limit), offset]);

    const countResult = await db.query(`SELECT COUNT(*) as total FROM patients ${whereClause}`, params);
    const total = parseInt(countResult.rows[0].total);

    res.json({ 
      success: true, 
      data: patients,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        totalPages: Math.ceil(total / parseInt(limit))
      }
    });
  } catch (error) {
    console.error('Error fetching patients:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch patients' });
  }
};

/**
 * Get single patient by ID
 * GET /api/patients/:id
 */
export const getPatient = async (req, res) => {
  try {
    const { rows } = await db.query('SELECT * FROM patients WHERE id = $1', [req.params.id]);
    const patient = rows[0];

    if (!patient) {
      return res.status(404).json({ success: false, error: 'Patient not found' });
    }

    // Parse medical history JSON
    if (patient.medical_history) {
      try {
        patient.medical_history = JSON.parse(patient.medical_history);
      } catch {
        // Keep as string if not valid JSON
      }
    }

    res.json({ success: true, data: patient });
  } catch (error) {
    console.error('Error fetching patient:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch patient' });
  }
};

/**
 * Get patient bookings
 * GET /api/patients/:id/bookings
 */
export const getPatientBookings = async (req, res) => {
  try {
    const { rows } = await db.query(`
      SELECT pb.*, 
        s.name as staff_name, s.title as staff_title,
        p.name as procedure_name, p.category as procedure_category
      FROM patient_bookings pb
      LEFT JOIN staff s ON pb.staff_id = s.id
      LEFT JOIN procedures p ON pb.procedure_id = p.id
      WHERE pb.patient_id = $1
      ORDER BY pb.booking_date DESC
    `, [req.params.id]);

    res.json({ success: true, data: rows });
  } catch (error) {
    console.error('Error fetching patient bookings:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch patient bookings' });
  }
};

/**
 * Get patient communication history
 * GET /api/patients/:id/communications
 */
export const getPatientCommunications = async (req, res) => {
  try {
    const { rows } = await db.query(`
      SELECT pc.*, au.name as sent_by_name
      FROM patient_communications pc
      LEFT JOIN admin_users au ON pc.sent_by = au.id
      WHERE pc.patient_id = $1
      ORDER BY pc.sent_at DESC
    `, [req.params.id]);

    res.json({ success: true, data: rows });
  } catch (error) {
    console.error('Error fetching communications:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch communications' });
  }
};

/**
 * Create patient (admin only)
 * POST /api/patients
 */
export const createPatient = async (req, res) => {
  try {
    const { first_name, last_name, email, phone, date_of_birth, pesel, address, medical_history, notes } = req.body;

    if (!first_name || !last_name) {
      return res.status(400).json({ success: false, error: 'First name and last name are required' });
    }

    // Check for duplicate email
    if (email) {
      const { rows: emailRows } = await db.query('SELECT id FROM patients WHERE email = $1', [email]);
      if (emailRows[0]) {
        return res.status(400).json({ success: false, error: 'A patient with this email already exists' });
      }
    }

    const { rows } = await db.query(`
      INSERT INTO patients (first_name, last_name, email, phone, date_of_birth, pesel, address, medical_history, notes)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING *
    `, [
      first_name,
      last_name,
      email || null,
      phone || null,
      date_of_birth || null,
      pesel || null,
      address || null,
      medical_history ? (typeof medical_history === 'string' ? medical_history : JSON.stringify(medical_history)) : null,
      notes || null
    ]);

    res.status(201).json({ success: true, data: rows[0] });
  } catch (error) {
    console.error('Error creating patient:', error);
    res.status(500).json({ success: false, error: 'Failed to create patient' });
  }
};

/**
 * Update patient (admin only)
 * PUT /api/patients/:id
 */
export const updatePatient = async (req, res) => {
  try {
    const { rows: existingRows } = await db.query('SELECT * FROM patients WHERE id = $1', [req.params.id]);
    const existing = existingRows[0];
    if (!existing) {
      return res.status(404).json({ success: false, error: 'Patient not found' });
    }

    const { first_name, last_name, email, phone, date_of_birth, pesel, address, medical_history, notes, is_active } = req.body;

    // Check for duplicate email (if changing)
    if (email && email !== existing.email) {
      const { rows: emailRows } = await db.query('SELECT id FROM patients WHERE email = $1 AND id != $2', [email, req.params.id]);
      if (emailRows[0]) {
        return res.status(400).json({ success: false, error: 'A patient with this email already exists' });
      }
    }

    await db.query(`
      UPDATE patients SET 
        first_name = $1, last_name = $2, email = $3, phone = $4, date_of_birth = $5,
        pesel = $6, address = $7, medical_history = $8, notes = $9, is_active = $10,
        updated_at = CURRENT_TIMESTAMP
      WHERE id = $11
    `, [
      first_name || existing.first_name,
      last_name || existing.last_name,
      email !== undefined ? email : existing.email,
      phone !== undefined ? phone : existing.phone,
      date_of_birth !== undefined ? date_of_birth : existing.date_of_birth,
      pesel !== undefined ? pesel : existing.pesel,
      address !== undefined ? address : existing.address,
      medical_history !== undefined ? (typeof medical_history === 'string' ? medical_history : JSON.stringify(medical_history)) : existing.medical_history,
      notes !== undefined ? notes : existing.notes,
      is_active !== undefined ? (is_active ? 1 : 0) : existing.is_active,
      req.params.id
    ]);

    const { rows } = await db.query('SELECT * FROM patients WHERE id = $1', [req.params.id]);
    res.json({ success: true, data: rows[0] });
  } catch (error) {
    console.error('Error updating patient:', error);
    res.status(500).json({ success: false, error: 'Failed to update patient' });
  }
};

/**
 * Create patient booking
 * POST /api/patients/:id/bookings
 */
export const createPatientBooking = async (req, res) => {
  try {
    const { staff_id, procedure_id, booking_date, notes } = req.body;

    if (!booking_date) {
      return res.status(400).json({ success: false, error: 'Booking date is required' });
    }

    const { rows: patientRows } = await db.query('SELECT id FROM patients WHERE id = $1', [req.params.id]);
    if (!patientRows[0]) {
      return res.status(404).json({ success: false, error: 'Patient not found' });
    }

    const { rows: insertRows } = await db.query(`
      INSERT INTO patient_bookings (patient_id, staff_id, procedure_id, booking_date, notes)
      VALUES ($1, $2, $3, $4, $5) RETURNING id
    `, [
      req.params.id,
      staff_id || null,
      procedure_id || null,
      booking_date,
      notes || null
    ]);

    const { rows } = await db.query(`
      SELECT pb.*, 
        s.name as staff_name, s.title as staff_title,
        p.name as procedure_name
      FROM patient_bookings pb
      LEFT JOIN staff s ON pb.staff_id = s.id
      LEFT JOIN procedures p ON pb.procedure_id = p.id
      WHERE pb.id = $1
    `, [insertRows[0].id]);

    res.status(201).json({ success: true, data: rows[0] });
  } catch (error) {
    console.error('Error creating patient booking:', error);
    res.status(500).json({ success: false, error: 'Failed to create booking' });
  }
};

/**
 * Update patient booking status
 * PATCH /api/patients/:patientId/bookings/:bookingId
 */
export const updatePatientBooking = async (req, res) => {
  try {
    const { status, notes } = req.body;
    const { patientId, bookingId } = req.params;

    const { rows: existingRows } = await db.query('SELECT * FROM patient_bookings WHERE id = $1 AND patient_id = $2', [bookingId, patientId]);
    const existing = existingRows[0];
    if (!existing) {
      return res.status(404).json({ success: false, error: 'Booking not found' });
    }

    await db.query(`
      UPDATE patient_bookings SET 
        status = $1, notes = $2, updated_at = CURRENT_TIMESTAMP
      WHERE id = $3
    `, [
      status || existing.status,
      notes !== undefined ? notes : existing.notes,
      bookingId
    ]);

    const { rows } = await db.query('SELECT * FROM patient_bookings WHERE id = $1', [bookingId]);
    res.json({ success: true, data: rows[0] });
  } catch (error) {
    console.error('Error updating booking:', error);
    res.status(500).json({ success: false, error: 'Failed to update booking' });
  }
};

/**
 * Add patient communication log
 * POST /api/patients/:id/communications
 */
export const addCommunication = async (req, res) => {
  try {
    const { type, subject, content } = req.body;

    if (!type || !content) {
      return res.status(400).json({ success: false, error: 'Type and content are required' });
    }

    const { rows: patientRows } = await db.query('SELECT id FROM patients WHERE id = $1', [req.params.id]);
    if (!patientRows[0]) {
      return res.status(404).json({ success: false, error: 'Patient not found' });
    }

    const { rows: insertRows } = await db.query(`
      INSERT INTO patient_communications (patient_id, type, subject, content, sent_by)
      VALUES ($1, $2, $3, $4, $5) RETURNING id
    `, [
      req.params.id,
      type,
      subject || null,
      content,
      req.user?.id || null
    ]);

    const { rows } = await db.query(`
      SELECT pc.*, au.name as sent_by_name
      FROM patient_communications pc
      LEFT JOIN admin_users au ON pc.sent_by = au.id
      WHERE pc.id = $1
    `, [insertRows[0].id]);

    res.status(201).json({ success: true, data: rows[0] });
  } catch (error) {
    console.error('Error adding communication:', error);
    res.status(500).json({ success: false, error: 'Failed to add communication' });
  }
};

/**
 * Send SMS to patient (placeholder - would integrate with SMS provider)
 * POST /api/patients/:id/send-sms
 */
export const sendSms = async (req, res) => {
  try {
    const { message } = req.body;

    if (!message) {
      return res.status(400).json({ success: false, error: 'Message is required' });
    }

    const { rows } = await db.query('SELECT * FROM patients WHERE id = $1', [req.params.id]);
    const patient = rows[0];
    if (!patient) {
      return res.status(404).json({ success: false, error: 'Patient not found' });
    }

    if (!patient.phone) {
      return res.status(400).json({ success: false, error: 'Patient has no phone number' });
    }

    // TODO: Integrate with SMS provider (e.g., Twilio, SMSAPI)
    // For now, just log the communication
    await db.query(`
      INSERT INTO patient_communications (patient_id, type, content, sent_by)
      VALUES ($1, 'sms', $2, $3)
    `, [req.params.id, message, req.user?.id || null]);

    res.json({ success: true, message: 'SMS logged (integration pending)' });
  } catch (error) {
    console.error('Error sending SMS:', error);
    res.status(500).json({ success: false, error: 'Failed to send SMS' });
  }
};

/**
 * Send Email to patient (placeholder - would integrate with email provider)
 * POST /api/patients/:id/send-email
 */
export const sendEmail = async (req, res) => {
  try {
    const { subject, message } = req.body;

    if (!message) {
      return res.status(400).json({ success: false, error: 'Message is required' });
    }

    const { rows } = await db.query('SELECT * FROM patients WHERE id = $1', [req.params.id]);
    const patient = rows[0];
    if (!patient) {
      return res.status(404).json({ success: false, error: 'Patient not found' });
    }

    if (!patient.email) {
      return res.status(400).json({ success: false, error: 'Patient has no email address' });
    }

    // TODO: Integrate with email provider (e.g., SendGrid, Mailgun)
    // For now, just log the communication
    await db.query(`
      INSERT INTO patient_communications (patient_id, type, subject, content, sent_by)
      VALUES ($1, 'email', $2, $3, $4)
    `, [req.params.id, subject || 'No subject', message, req.user?.id || null]);

    res.json({ success: true, message: 'Email logged (integration pending)' });
  } catch (error) {
    console.error('Error sending email:', error);
    res.status(500).json({ success: false, error: 'Failed to send email' });
  }
};

/**
 * Delete patient (admin only)
 * DELETE /api/patients/:id
 */
export const deletePatient = async (req, res) => {
  try {
    const { rows } = await db.query('SELECT id FROM patients WHERE id = $1', [req.params.id]);
    if (!rows[0]) {
      return res.status(404).json({ success: false, error: 'Patient not found' });
    }

    await db.query('DELETE FROM patients WHERE id = $1', [req.params.id]);
    res.json({ success: true, message: 'Patient deleted successfully' });
  } catch (error) {
    console.error('Error deleting patient:', error);
    res.status(500).json({ success: false, error: 'Failed to delete patient' });
  }
};
