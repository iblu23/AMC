import db from '../config/database.js';

/**
 * Get all patients
 * GET /api/patients
 */
export const getAllPatients = (req, res) => {
  try {
    const { search, active_only = 'true', page = 1, limit = 50 } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(limit);

    let whereClause = '';
    const conditions = [];
    const params = [];

    if (active_only === 'true') {
      conditions.push('is_active = 1');
    }
    if (search) {
      conditions.push('(first_name LIKE ? OR last_name LIKE ? OR email LIKE ? OR phone LIKE ?)');
      params.push(`%${search}%`, `%${search}%`, `%${search}%`, `%${search}%`);
    }

    if (conditions.length > 0) {
      whereClause = 'WHERE ' + conditions.join(' AND ');
    }

    const patients = db.prepare(`
      SELECT * FROM patients ${whereClause}
      ORDER BY last_name, first_name
      LIMIT ? OFFSET ?
    `).all(...params, parseInt(limit), offset);

    const countResult = db.prepare(`SELECT COUNT(*) as total FROM patients ${whereClause}`).get(...params);

    res.json({ 
      success: true, 
      data: patients,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: countResult.total,
        totalPages: Math.ceil(countResult.total / parseInt(limit))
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
export const getPatient = (req, res) => {
  try {
    const patient = db.prepare('SELECT * FROM patients WHERE id = ?').get(req.params.id);

    if (!patient) {
      return res.status(404).json({ success: false, error: 'Patient not found' });
    }

    // Parse medical history JSON
    if (patient.medical_history) {
      try {
        patient.medical_history = JSON.parse(patient.medical_history);
      } catch (e) {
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
export const getPatientBookings = (req, res) => {
  try {
    const bookings = db.prepare(`
      SELECT pb.*, 
        s.name as staff_name, s.title as staff_title,
        p.name as procedure_name, p.category as procedure_category
      FROM patient_bookings pb
      LEFT JOIN staff s ON pb.staff_id = s.id
      LEFT JOIN procedures p ON pb.procedure_id = p.id
      WHERE pb.patient_id = ?
      ORDER BY pb.booking_date DESC
    `).all(req.params.id);

    res.json({ success: true, data: bookings });
  } catch (error) {
    console.error('Error fetching patient bookings:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch patient bookings' });
  }
};

/**
 * Get patient communication history
 * GET /api/patients/:id/communications
 */
export const getPatientCommunications = (req, res) => {
  try {
    const communications = db.prepare(`
      SELECT pc.*, au.name as sent_by_name
      FROM patient_communications pc
      LEFT JOIN admin_users au ON pc.sent_by = au.id
      WHERE pc.patient_id = ?
      ORDER BY pc.sent_at DESC
    `).all(req.params.id);

    res.json({ success: true, data: communications });
  } catch (error) {
    console.error('Error fetching communications:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch communications' });
  }
};

/**
 * Create patient (admin only)
 * POST /api/patients
 */
export const createPatient = (req, res) => {
  try {
    const { first_name, last_name, email, phone, date_of_birth, pesel, address, medical_history, notes } = req.body;

    if (!first_name || !last_name) {
      return res.status(400).json({ success: false, error: 'First name and last name are required' });
    }

    // Check for duplicate email
    if (email) {
      const existingEmail = db.prepare('SELECT id FROM patients WHERE email = ?').get(email);
      if (existingEmail) {
        return res.status(400).json({ success: false, error: 'A patient with this email already exists' });
      }
    }

    const result = db.prepare(`
      INSERT INTO patients (first_name, last_name, email, phone, date_of_birth, pesel, address, medical_history, notes)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      first_name,
      last_name,
      email || null,
      phone || null,
      date_of_birth || null,
      pesel || null,
      address || null,
      medical_history ? (typeof medical_history === 'string' ? medical_history : JSON.stringify(medical_history)) : null,
      notes || null
    );

    const newPatient = db.prepare('SELECT * FROM patients WHERE id = ?').get(result.lastInsertRowid);
    res.status(201).json({ success: true, data: newPatient });
  } catch (error) {
    console.error('Error creating patient:', error);
    res.status(500).json({ success: false, error: 'Failed to create patient' });
  }
};

/**
 * Update patient (admin only)
 * PUT /api/patients/:id
 */
export const updatePatient = (req, res) => {
  try {
    const existing = db.prepare('SELECT * FROM patients WHERE id = ?').get(req.params.id);
    if (!existing) {
      return res.status(404).json({ success: false, error: 'Patient not found' });
    }

    const { first_name, last_name, email, phone, date_of_birth, pesel, address, medical_history, notes, is_active } = req.body;

    // Check for duplicate email (if changing)
    if (email && email !== existing.email) {
      const existingEmail = db.prepare('SELECT id FROM patients WHERE email = ? AND id != ?').get(email, req.params.id);
      if (existingEmail) {
        return res.status(400).json({ success: false, error: 'A patient with this email already exists' });
      }
    }

    db.prepare(`
      UPDATE patients SET 
        first_name = ?, last_name = ?, email = ?, phone = ?, date_of_birth = ?,
        pesel = ?, address = ?, medical_history = ?, notes = ?, is_active = ?,
        updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(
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
    );

    const updated = db.prepare('SELECT * FROM patients WHERE id = ?').get(req.params.id);
    res.json({ success: true, data: updated });
  } catch (error) {
    console.error('Error updating patient:', error);
    res.status(500).json({ success: false, error: 'Failed to update patient' });
  }
};

/**
 * Create patient booking
 * POST /api/patients/:id/bookings
 */
export const createPatientBooking = (req, res) => {
  try {
    const { staff_id, procedure_id, booking_date, notes } = req.body;

    if (!booking_date) {
      return res.status(400).json({ success: false, error: 'Booking date is required' });
    }

    const patient = db.prepare('SELECT id FROM patients WHERE id = ?').get(req.params.id);
    if (!patient) {
      return res.status(404).json({ success: false, error: 'Patient not found' });
    }

    const result = db.prepare(`
      INSERT INTO patient_bookings (patient_id, staff_id, procedure_id, booking_date, notes)
      VALUES (?, ?, ?, ?, ?)
    `).run(
      req.params.id,
      staff_id || null,
      procedure_id || null,
      booking_date,
      notes || null
    );

    const newBooking = db.prepare(`
      SELECT pb.*, 
        s.name as staff_name, s.title as staff_title,
        p.name as procedure_name
      FROM patient_bookings pb
      LEFT JOIN staff s ON pb.staff_id = s.id
      LEFT JOIN procedures p ON pb.procedure_id = p.id
      WHERE pb.id = ?
    `).get(result.lastInsertRowid);

    res.status(201).json({ success: true, data: newBooking });
  } catch (error) {
    console.error('Error creating patient booking:', error);
    res.status(500).json({ success: false, error: 'Failed to create booking' });
  }
};

/**
 * Update patient booking status
 * PATCH /api/patients/:patientId/bookings/:bookingId
 */
export const updatePatientBooking = (req, res) => {
  try {
    const { status, notes } = req.body;
    const { patientId, bookingId } = req.params;

    const existing = db.prepare('SELECT * FROM patient_bookings WHERE id = ? AND patient_id = ?').get(bookingId, patientId);
    if (!existing) {
      return res.status(404).json({ success: false, error: 'Booking not found' });
    }

    db.prepare(`
      UPDATE patient_bookings SET 
        status = ?, notes = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(
      status || existing.status,
      notes !== undefined ? notes : existing.notes,
      bookingId
    );

    const updated = db.prepare('SELECT * FROM patient_bookings WHERE id = ?').get(bookingId);
    res.json({ success: true, data: updated });
  } catch (error) {
    console.error('Error updating booking:', error);
    res.status(500).json({ success: false, error: 'Failed to update booking' });
  }
};

/**
 * Add patient communication log
 * POST /api/patients/:id/communications
 */
export const addCommunication = (req, res) => {
  try {
    const { type, subject, content } = req.body;

    if (!type || !content) {
      return res.status(400).json({ success: false, error: 'Type and content are required' });
    }

    const patient = db.prepare('SELECT id FROM patients WHERE id = ?').get(req.params.id);
    if (!patient) {
      return res.status(404).json({ success: false, error: 'Patient not found' });
    }

    const result = db.prepare(`
      INSERT INTO patient_communications (patient_id, type, subject, content, sent_by)
      VALUES (?, ?, ?, ?, ?)
    `).run(
      req.params.id,
      type,
      subject || null,
      content,
      req.user?.id || null
    );

    const newCommunication = db.prepare(`
      SELECT pc.*, au.name as sent_by_name
      FROM patient_communications pc
      LEFT JOIN admin_users au ON pc.sent_by = au.id
      WHERE pc.id = ?
    `).get(result.lastInsertRowid);

    res.status(201).json({ success: true, data: newCommunication });
  } catch (error) {
    console.error('Error adding communication:', error);
    res.status(500).json({ success: false, error: 'Failed to add communication' });
  }
};

/**
 * Send SMS to patient (placeholder - would integrate with SMS provider)
 * POST /api/patients/:id/send-sms
 */
export const sendSms = (req, res) => {
  try {
    const { message } = req.body;

    if (!message) {
      return res.status(400).json({ success: false, error: 'Message is required' });
    }

    const patient = db.prepare('SELECT * FROM patients WHERE id = ?').get(req.params.id);
    if (!patient) {
      return res.status(404).json({ success: false, error: 'Patient not found' });
    }

    if (!patient.phone) {
      return res.status(400).json({ success: false, error: 'Patient has no phone number' });
    }

    // TODO: Integrate with SMS provider (e.g., Twilio, SMSAPI)
    // For now, just log the communication
    db.prepare(`
      INSERT INTO patient_communications (patient_id, type, content, sent_by)
      VALUES (?, 'sms', ?, ?)
    `).run(req.params.id, message, req.user?.id || null);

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
export const sendEmail = (req, res) => {
  try {
    const { subject, message } = req.body;

    if (!message) {
      return res.status(400).json({ success: false, error: 'Message is required' });
    }

    const patient = db.prepare('SELECT * FROM patients WHERE id = ?').get(req.params.id);
    if (!patient) {
      return res.status(404).json({ success: false, error: 'Patient not found' });
    }

    if (!patient.email) {
      return res.status(400).json({ success: false, error: 'Patient has no email address' });
    }

    // TODO: Integrate with email provider (e.g., SendGrid, Mailgun)
    // For now, just log the communication
    db.prepare(`
      INSERT INTO patient_communications (patient_id, type, subject, content, sent_by)
      VALUES (?, 'email', ?, ?, ?)
    `).run(req.params.id, subject || 'No subject', message, req.user?.id || null);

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
export const deletePatient = (req, res) => {
  try {
    const existing = db.prepare('SELECT id FROM patients WHERE id = ?').get(req.params.id);
    if (!existing) {
      return res.status(404).json({ success: false, error: 'Patient not found' });
    }

    db.prepare('DELETE FROM patients WHERE id = ?').run(req.params.id);
    res.json({ success: true, message: 'Patient deleted successfully' });
  } catch (error) {
    console.error('Error deleting patient:', error);
    res.status(500).json({ success: false, error: 'Failed to delete patient' });
  }
};
