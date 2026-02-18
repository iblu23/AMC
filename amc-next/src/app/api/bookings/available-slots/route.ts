import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { successResponse, errorResponse, handleApiError } from '@/lib/api-helpers';

export async function GET(request: NextRequest) {
    try {
        const { searchParams } = request.nextUrl;
        const date = searchParams.get('date');
        const serviceId = searchParams.get('service_id');
        const staffId = searchParams.get('staff_id');

        if (!date) return errorResponse('Date is required', 400);

        const dayOfWeek = new Date(date).getDay();

        let duration = 60;
        if (serviceId) {
            const service = await prisma.service.findUnique({ where: { id: parseInt(serviceId) } });
            if (service) duration = service.durationMinutes ?? 60;
        }

        // Check blocked dates
        const blockedWhere: Record<string, unknown> = { blockedDate: new Date(date) };
        if (staffId) blockedWhere.staffId = parseInt(staffId);
        const blocked = await prisma.blockedDate.findFirst({ where: blockedWhere });
        if (blocked) return successResponse([], 200);

        // Get time slots
        const slotWhere: Record<string, unknown> = { dayOfWeek, isAvailable: 1 };
        if (staffId) slotWhere.staffId = parseInt(staffId);
        const timeSlots = await prisma.timeSlot.findMany({ where: slotWhere });

        const defaultSlots =
            timeSlots.length > 0
                ? timeSlots.map((s) => ({ start: '09:00', end: '17:00', ...s }))
                : [{ start: '09:00', end: '17:00' }];

        // Get existing bookings
        const bookingWhere: Record<string, unknown> = {
            bookingDate: new Date(date),
            status: { not: 'cancelled' },
        };
        if (staffId) bookingWhere.staffId = parseInt(staffId);
        const existingBookings = await prisma.booking.findMany({ where: bookingWhere });

        const availableSlots: { time: string; end_time: string; available: boolean }[] = [];

        for (const slot of defaultSlots) {
            const startStr = (slot as Record<string, unknown>).startTime
                ? String((slot as Record<string, unknown>).startTime).substring(0, 5)
                : (slot as Record<string, string>).start;
            const endStr = (slot as Record<string, unknown>).endTime
                ? String((slot as Record<string, unknown>).endTime).substring(0, 5)
                : (slot as Record<string, string>).end;

            const [startH, startM] = startStr.split(':').map(Number);
            const [endH, endM] = endStr.split(':').map(Number);
            let current = startH * 60 + startM;
            const endTime = endH * 60 + endM;

            while (current + duration <= endTime) {
                const slotStart = `${String(Math.floor(current / 60)).padStart(2, '0')}:${String(current % 60).padStart(2, '0')}`;
                const slotEnd = current + duration;

                const hasConflict = existingBookings.some((b) => {
                    const bTime = String(b.bookingTime).substring(0, 5);
                    const [bH, bM] = bTime.split(':').map(Number);
                    const bStart = bH * 60 + bM;
                    const bEnd = bStart + b.durationMinutes;
                    return current < bEnd && slotEnd > bStart;
                });

                if (!hasConflict) {
                    availableSlots.push({
                        time: slotStart,
                        end_time: `${String(Math.floor(slotEnd / 60)).padStart(2, '0')}:${String(slotEnd % 60).padStart(2, '0')}`,
                        available: true,
                    });
                }
                current += duration;
            }
        }

        return successResponse(availableSlots);
    } catch (error) {
        return handleApiError(error);
    }
}
