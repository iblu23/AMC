import { query } from '@/server/db/query';

export interface ServiceRecord {
    id: number;
    duration_minutes: number;
    price: number;
}

export async function findActiveServiceById(serviceId: number): Promise<ServiceRecord | null> {
    const { rows } = await query<ServiceRecord>(
        'SELECT id, duration_minutes, price FROM services WHERE id = $1 AND is_active = 1',
        [serviceId]
    );

    return rows[0] ?? null;
}

export async function hasBookingConflict(
    bookingDate: string,
    bookingTime: string,
    staffId?: number | null
): Promise<boolean> {
    let existsQuery =
        "SELECT 1 FROM bookings WHERE booking_date = $1 AND booking_time = $2 AND status != 'cancelled'";
    const params: unknown[] = [bookingDate, bookingTime];

    if (staffId) {
        existsQuery += ' AND staff_id = $3';
        params.push(staffId);
    }

    const { rows } = await query(existsQuery, params);
    return Boolean(rows[0]);
}

export interface InsertBookingParams {
    bookingReference: string;
    serviceId: number;
    staffId?: number | null;
    customerName: string;
    customerEmail: string;
    customerPhone: string;
    bookingDate: string;
    bookingTime: string;
    durationMinutes: number;
    notes?: string;
    amount: number;
}

export async function insertBooking(input: InsertBookingParams): Promise<number> {
    const { rows } = await query<{ id: number }>(
        `INSERT INTO bookings (
            booking_reference, service_id, staff_id, customer_name, customer_email,
            customer_phone, booking_date, booking_time, duration_minutes, notes, amount
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11) RETURNING id`,
        [
            input.bookingReference,
            input.serviceId,
            input.staffId || null,
            input.customerName,
            input.customerEmail,
            input.customerPhone,
            input.bookingDate,
            input.bookingTime,
            input.durationMinutes,
            input.notes || null,
            input.amount,
        ]
    );

    return rows[0].id;
}

export async function findBookingWithServiceById(bookingId: number) {
    const { rows } = await query(
        `SELECT b.*, s.name AS service_name
         FROM bookings b
         LEFT JOIN services s ON b.service_id = s.id
         WHERE b.id = $1`,
        [bookingId]
    );

    return rows[0] ?? null;
}
