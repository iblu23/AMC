import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth';
import { successResponse, handleApiError } from '@/lib/api-helpers';

export async function GET(request: NextRequest) {
    try {
        requireAdmin(request);

        const [
            staffCount,
            newsCount,
            servicesCount,
            proceduresCount,
            patientsCount,
            totalBookings,
            recentBookings,
        ] = await Promise.all([
            prisma.staff.count({ where: { isActive: 1 } }),
            prisma.news.count(),
            prisma.service.count({ where: { isActive: 1 } }),
            prisma.procedure.count({ where: { isActive: 1 } }),
            prisma.patient.count({ where: { isActive: 1 } }),
            prisma.booking.count(),
            prisma.booking.findMany({
                include: { service: { select: { name: true } }, staff: { select: { name: true } } },
                orderBy: { createdAt: 'desc' },
                take: 5,
            }),
        ]);

        return successResponse({
            staff: staffCount,
            news: newsCount,
            services: servicesCount,
            procedures: proceduresCount,
            patients: patientsCount,
            bookings: { total: totalBookings },
            recentBookings: recentBookings.map((b) => ({
                ...b,
                service_name: b.service?.name || null,
                staff_name: b.staff?.name || null,
            })),
        });
    } catch (error) {
        return handleApiError(error);
    }
}
