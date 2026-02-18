import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth';
import { successResponse, errorResponse, handleApiError } from '@/lib/api-helpers';
import { applyTranslationsToRow } from '@/lib/translations';

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    try {
        const { id } = await params;
        const lang = request.nextUrl.searchParams.get('lang');

        const staff = await prisma.staff.findUnique({
            where: { id: parseInt(id) },
        });

        if (!staff) return errorResponse('Staff member not found', 404);

        const translated = await applyTranslationsToRow(
            staff as unknown as Record<string, unknown>,
            'staff',
            lang
        );
        return successResponse(translated);
    } catch (error) {
        return handleApiError(error);
    }
}

export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    try {
        requireAdmin(request);
        const { id } = await params;
        const body = await request.json();

        const existing = await prisma.staff.findUnique({
            where: { id: parseInt(id) },
        });
        if (!existing) return errorResponse('Staff member not found', 404);

        const updated = await prisma.staff.update({
            where: { id: parseInt(id) },
            data: {
                name: body.name ?? existing.name,
                title: body.title ?? existing.title,
                specialization:
                    body.specialization !== undefined
                        ? body.specialization
                        : existing.specialization,
                bio: body.bio !== undefined ? body.bio : existing.bio,
                email: body.email !== undefined ? body.email : existing.email,
                phone: body.phone !== undefined ? body.phone : existing.phone,
                orderIndex: body.order_index !== undefined ? body.order_index : existing.orderIndex,
                isActive: body.is_active !== undefined ? body.is_active : existing.isActive,
                consultationStatus: body.consultation_status ?? existing.consultationStatus,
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

        const existing = await prisma.staff.findUnique({
            where: { id: parseInt(id) },
        });
        if (!existing) return errorResponse('Staff member not found', 404);

        await prisma.staff.delete({ where: { id: parseInt(id) } });
        return successResponse({ message: 'Staff member deleted successfully' });
    } catch (error) {
        return handleApiError(error);
    }
}
