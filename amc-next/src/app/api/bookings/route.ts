import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import {
    successResponse,
    errorResponse,
    paginatedResponse,
    handleApiError,
} from '@/lib/api-helpers';
import crypto from 'crypto';

function generateBookingReference() {
    const timestamp = Date.now().toString(36).toUpperCase();
    const random = crypto.randomBytes(4).toString('hex').toUpperCase();
    return `AMC-${timestamp}-${random}`;
}

export async function GET(request: NextRequest) {
    try {
        const { searchParams } = request.nextUrl;
        const page = parseInt(searchParams.get('page') || '1');
        const limit = parseInt(searchParams.get('limit') || '20');
        const status = searchParams.get('status');
        const date = searchParams.get('date');
        const offset = (page - 1) * limit;

        const where: Record<string, unknown> = {};
        if (status) where.status = status;
        if (date) where.bookingDate = new Date(date);

        const [total, bookings] = await Promise.all([
            prisma.booking.count({ where }),
            prisma.booking.findMany({
                where,
                include: {
                    service: { select: { name: true } },
                    staff: { select: { name: true } },
                },
                orderBy: [{ bookingDate: 'desc' }, { bookingTime: 'desc' }],
                skip: offset,
                take: limit,
            }),
        ]);

        const data = bookings.map((b) => ({
            ...b,
            service_name: b.service?.name || null,
            staff_name: b.staff?.name || null,
        }));

        return paginatedResponse(data, { page, limit, total });
    } catch (error) {
        return handleApiError(error);
    }
}

export async function POST(request: NextRequest) {
    try {
        const body = await request.json();
        const {
            service_id,
            staff_id,
            customer_name,
            customer_email,
            customer_phone,
            booking_date,
            booking_time,
            notes,
        } = body;

        if (
            !customer_name ||
            !customer_email ||
            !customer_phone ||
            !booking_date ||
            !booking_time
        ) {
            return errorResponse('Customer name, email, phone, date and time are required', 400);
        }

        let duration = 60;
        let amount = 0;
        if (service_id) {
            const service = await prisma.service.findUnique({
                where: { id: parseInt(service_id) },
            });
            if (service) {
                duration = service.durationMinutes ?? 60;
                amount = service.price;
            }
        }

        const booking = await prisma.booking.create({
            data: {
                bookingReference: generateBookingReference(),
                serviceId: service_id ? parseInt(service_id) : null,
                staffId: staff_id ? parseInt(staff_id) : null,
                customerName: customer_name,
                customerEmail: customer_email,
                customerPhone: customer_phone,
                bookingDate: new Date(booking_date),
                bookingTime: new Date(`1970-01-01T${booking_time}:00`),
                durationMinutes: duration,
                notes: notes || null,
                amount,
            },
        });

        return successResponse(booking, 201);
    } catch (error) {
        return handleApiError(error);
    }
}
