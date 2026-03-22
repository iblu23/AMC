import { db } from '@/db/drizzle';
import { bookings, services } from '@/db/schema';
import { and, eq, ne } from 'drizzle-orm';

export interface ServiceRecord {
    id: number;
    duration_minutes: number;
    price: number;
}

export async function findActiveServiceById(serviceId: number): Promise<ServiceRecord | null> {
    const rows = await db
        .select({
            id: services.id,
            duration_minutes: services.durationMinutes,
            price: services.price,
        })
        .from(services)
        .where(and(eq(services.id, serviceId), eq(services.isActive, 1)))
        .limit(1);

    const row = rows[0];
    if (!row) return null;

    return {
        id: row.id,
        duration_minutes: row.duration_minutes,
        price: Number(row.price),
    };
}

export async function hasBookingConflict(
    bookingDate: string,
    bookingTime: string,
    staffId?: number | null
): Promise<boolean> {
    const conditions = [
        eq(bookings.bookingDate, bookingDate),
        eq(bookings.bookingTime, bookingTime),
        ne(bookings.status, 'cancelled'),
    ];

    if (staffId) {
        conditions.push(eq(bookings.staffId, staffId));
    }

    const rows = await db
        .select({ id: bookings.id })
        .from(bookings)
        .where(and(...conditions))
        .limit(1);

    return rows.length > 0;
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
    const rows = await db
        .insert(bookings)
        .values({
            bookingReference: input.bookingReference,
            serviceId: input.serviceId,
            staffId: input.staffId || null,
            customerName: input.customerName,
            customerEmail: input.customerEmail,
            customerPhone: input.customerPhone,
            bookingDate: input.bookingDate,
            bookingTime: input.bookingTime,
            durationMinutes: input.durationMinutes,
            notes: input.notes || null,
            amount: String(input.amount),
        })
        .returning({ id: bookings.id });

    return rows[0].id;
}

export async function findBookingWithServiceById(bookingId: number) {
    const rows = await db
        .select({
            id: bookings.id,
            bookingReference: bookings.bookingReference,
            serviceId: bookings.serviceId,
            staffId: bookings.staffId,
            customerName: bookings.customerName,
            customerEmail: bookings.customerEmail,
            customerPhone: bookings.customerPhone,
            bookingDate: bookings.bookingDate,
            bookingTime: bookings.bookingTime,
            durationMinutes: bookings.durationMinutes,
            status: bookings.status,
            paymentStatus: bookings.paymentStatus,
            amount: bookings.amount,
            notes: bookings.notes,
            stripePaymentIntentId: bookings.stripePaymentIntentId,
            createdAt: bookings.createdAt,
            updatedAt: bookings.updatedAt,
            service_name: services.name,
        })
        .from(bookings)
        .leftJoin(services, eq(bookings.serviceId, services.id))
        .where(eq(bookings.id, bookingId))
        .limit(1);

    return rows[0] ?? null;
}
