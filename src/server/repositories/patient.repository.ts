import { query } from '@/db/drizzle';

export async function listPatients(
    whereClause: string,
    params: unknown[],
    limit: number,
    offset: number
) {
    const limitIndex = params.length + 1;
    const offsetIndex = params.length + 2;
    const { rows } = await query(
        `SELECT * FROM patients ${whereClause}
         ORDER BY last_name, first_name
         LIMIT $${limitIndex} OFFSET $${offsetIndex}`,
        [...params, limit, offset]
    );
    return rows;
}

export async function countPatients(whereClause: string, params: unknown[]) {
    const { rows } = await query<{ total: string }>(
        `SELECT COUNT(*) AS total FROM patients ${whereClause}`,
        params
    );
    return Number.parseInt(rows[0]?.total ?? '0', 10);
}

export async function listPatientsForFiltering(whereClause: string, params: unknown[]) {
    const { rows } = await query(
        `SELECT * FROM patients ${whereClause}
         ORDER BY last_name, first_name`,
        params
    );
    return rows;
}

export async function listPatientEmailRecords() {
    const { rows } = await query<{ id: number; email: string | null }>(
        `SELECT id, email
         FROM patients
         WHERE is_deleted = 0`
    );
    return rows;
}

export async function findPatientById(patientId: string | number) {
    const { rows } = await query('SELECT * FROM patients WHERE id = $1 AND is_deleted = 0', [
        patientId,
    ]);
    return rows[0] ?? null;
}

export async function findPatientByEmail(email: string) {
    const { rows } = await query('SELECT id FROM patients WHERE email = $1 AND is_deleted = 0', [
        email,
    ]);
    return rows[0] ?? null;
}

export async function findPatientByEmailExcludingId(email: string, patientId: string | number) {
    const { rows } = await query(
        'SELECT id FROM patients WHERE email = $1 AND id != $2 AND is_deleted = 0',
        [email, patientId]
    );
    return rows[0] ?? null;
}

export async function insertPatient(input: {
    first_name: string;
    last_name: string;
    email: string | null;
    phone: string | null;
    date_of_birth: string | null;
    pesel: string | null;
    address: string | null;
    medical_history: string | null;
    notes: string | null;
}) {
    const { rows } = await query(
        `INSERT INTO patients (first_name, last_name, email, phone, date_of_birth, pesel, address, medical_history, notes)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
         RETURNING *`,
        [
            input.first_name,
            input.last_name,
            input.email,
            input.phone,
            input.date_of_birth,
            input.pesel,
            input.address,
            input.medical_history,
            input.notes,
        ]
    );
    return rows[0] ?? null;
}

export async function updatePatient(input: {
    patientId: string | number;
    first_name: string;
    last_name: string;
    email: string | null;
    phone: string | null;
    date_of_birth: string | null;
    pesel: string | null;
    address: string | null;
    medical_history: string | null;
    notes: string | null;
    is_active: number;
}) {
    await query(
        `UPDATE patients
         SET first_name = $1,
             last_name = $2,
             email = $3,
             phone = $4,
             date_of_birth = $5,
             pesel = $6,
             address = $7,
             medical_history = $8,
             notes = $9,
             is_active = $10,
             updated_at = CURRENT_TIMESTAMP
         WHERE id = $11`,
        [
            input.first_name,
            input.last_name,
            input.email,
            input.phone,
            input.date_of_birth,
            input.pesel,
            input.address,
            input.medical_history,
            input.notes,
            input.is_active,
            input.patientId,
        ]
    );
}

export async function deletePatient(patientId: string | number) {
    await query(
        `UPDATE patients
         SET is_deleted = 1,
             deleted_at = CURRENT_TIMESTAMP,
             retention_until = COALESCE(retention_until, CURRENT_TIMESTAMP + INTERVAL '20 years'),
             is_active = 0,
             updated_at = CURRENT_TIMESTAMP
         WHERE id = $1
           AND is_deleted = 0`,
        [patientId]
    );
}

export async function listPatientCommunications(patientId: string | number) {
    const { rows } = await query(
        `SELECT pc.*, au.name AS sent_by_name
         FROM patient_communications pc
         LEFT JOIN admin_users au ON pc.sent_by = au.id
         WHERE pc.patient_id = $1
         ORDER BY pc.sent_at DESC`,
        [patientId]
    );
    return rows;
}

export async function insertPatientCommunication(input: {
    patientId: string | number;
    type: string;
    subject: string | null;
    content: string;
    sentBy: number;
}) {
    const { rows } = await query<{ id: number }>(
        `INSERT INTO patient_communications (patient_id, type, subject, content, sent_by)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING id`,
        [input.patientId, input.type, input.subject, input.content, input.sentBy]
    );
    return rows[0]?.id ?? null;
}

export async function findPatientCommunicationById(communicationId: number) {
    const { rows } = await query(
        `SELECT pc.*, au.name AS sent_by_name
         FROM patient_communications pc
         LEFT JOIN admin_users au ON pc.sent_by = au.id
         WHERE pc.id = $1`,
        [communicationId]
    );
    return rows[0] ?? null;
}

export async function listPatientBookings(patientId: string | number) {
    const { rows } = await query(
        `SELECT pb.*,
                s.name AS staff_name,
                s.title AS staff_title,
                p.name AS procedure_name,
                p.category AS procedure_category
         FROM patient_bookings pb
         LEFT JOIN staff s ON pb.staff_id = s.id
         LEFT JOIN procedures p ON pb.procedure_id = p.id
         WHERE pb.patient_id = $1
         ORDER BY pb.booking_date DESC`,
        [patientId]
    );
    return rows;
}

export async function insertPatientBooking(input: {
    patientId: string | number;
    staffId: number | null;
    procedureId: number | null;
    bookingDate: string;
    notes: string | null;
}) {
    const { rows } = await query<{ id: number }>(
        `INSERT INTO patient_bookings (patient_id, staff_id, procedure_id, booking_date, notes)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING id`,
        [input.patientId, input.staffId, input.procedureId, input.bookingDate, input.notes]
    );
    return rows[0]?.id ?? null;
}

export async function findPatientBookingById(
    patientId: string | number,
    bookingId: string | number
) {
    const { rows } = await query(
        'SELECT * FROM patient_bookings WHERE id = $1 AND patient_id = $2',
        [bookingId, patientId]
    );
    return rows[0] ?? null;
}

export async function findPatientBookingWithRelations(bookingId: number) {
    const { rows } = await query(
        `SELECT pb.*, s.name AS staff_name, s.title AS staff_title, p.name AS procedure_name
         FROM patient_bookings pb
         LEFT JOIN staff s ON pb.staff_id = s.id
         LEFT JOIN procedures p ON pb.procedure_id = p.id
         WHERE pb.id = $1`,
        [bookingId]
    );
    return rows[0] ?? null;
}

export async function updatePatientBooking(input: {
    bookingId: string | number;
    status: string;
    notes: string | null;
}) {
    await query(
        `UPDATE patient_bookings
         SET status = $1,
             notes = $2,
             updated_at = CURRENT_TIMESTAMP
         WHERE id = $3`,
        [input.status, input.notes, input.bookingId]
    );
}
