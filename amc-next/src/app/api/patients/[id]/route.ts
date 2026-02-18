import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth';
import { successResponse, errorResponse, handleApiError } from '@/lib/api-helpers';

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    try {
        requireAdmin(request);
        const { id } = await params;
        const patient = await prisma.patient.findUnique({
            where: { id: parseInt(id) },
            include: {
                patientBookings: {
                    include: {
                        staff: { select: { name: true } },
                        procedure: { select: { name: true } },
                    },
                    orderBy: { bookingDate: 'desc' },
                },
                communications: { orderBy: { sentAt: 'desc' }, take: 20 },
            },
        });
        if (!patient) return errorResponse('Patient not found', 404);
        return successResponse(patient);
    } catch (error) {
        return handleApiError(error);
    }
}

export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    try {
        requireAdmin(request);
        const { id } = await params;
        const body = await request.json();
        const existing = await prisma.patient.findUnique({ where: { id: parseInt(id) } });
        if (!existing) return errorResponse('Patient not found', 404);

        const updated = await prisma.patient.update({
            where: { id: parseInt(id) },
            data: {
                firstName: body.first_name ?? existing.firstName,
                lastName: body.last_name ?? existing.lastName,
                email: body.email !== undefined ? body.email : existing.email,
                phone: body.phone !== undefined ? body.phone : existing.phone,
                dateOfBirth: body.date_of_birth
                    ? new Date(body.date_of_birth)
                    : existing.dateOfBirth,
                address: body.address !== undefined ? body.address : existing.address,
                medicalHistory:
                    body.medical_history !== undefined
                        ? typeof body.medical_history === 'string'
                            ? body.medical_history
                            : JSON.stringify(body.medical_history)
                        : existing.medicalHistory,
                notes: body.notes !== undefined ? body.notes : existing.notes,
                isActive: body.is_active !== undefined ? body.is_active : existing.isActive,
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
        await prisma.patient.delete({ where: { id: parseInt(id) } });
        return successResponse({ message: 'Patient deleted' });
    } catch (error) {
        return handleApiError(error);
    }
}
