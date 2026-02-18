import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth';
import { successResponse, errorResponse, handleApiError } from '@/lib/api-helpers';

export async function GET(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    try {
        const { id } = await params;
        const booking = await prisma.booking.findUnique({
            where: { id: parseInt(id) },
            include: {
                service: { select: { name: true } },
                staff: { select: { name: true } },
                payments: true,
            },
        });
        if (!booking) return errorResponse('Booking not found', 404);
        return successResponse(booking);
    } catch (error) {
        return handleApiError(error);
    }
}

export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    try {
        requireAdmin(request);
        const { id } = await params;
        const body = await request.json();

        const existing = await prisma.booking.findUnique({ where: { id: parseInt(id) } });
        if (!existing) return errorResponse('Booking not found', 404);

        const updated = await prisma.booking.update({
            where: { id: parseInt(id) },
            data: {
                status: body.status ?? existing.status,
                paymentStatus: body.payment_status ?? existing.paymentStatus,
                notes: body.notes !== undefined ? body.notes : existing.notes,
                staffId:
                    body.staff_id !== undefined
                        ? body.staff_id
                            ? parseInt(body.staff_id)
                            : null
                        : existing.staffId,
                updatedAt: new Date(),
            },
        });

        return successResponse(updated);
    } catch (error) {
        return handleApiError(error);
    }
}

export async function DELETE(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        requireAdmin(request);
        const { id } = await params;
        const existing = await prisma.booking.findUnique({ where: { id: parseInt(id) } });
        if (!existing) return errorResponse('Booking not found', 404);

        await prisma.booking.delete({ where: { id: parseInt(id) } });
        return successResponse({ message: 'Booking deleted' });
    } catch (error) {
        return handleApiError(error);
    }
}
