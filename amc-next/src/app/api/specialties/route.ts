import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth';
import { successResponse, handleApiError } from '@/lib/api-helpers';

export async function GET() {
    try {
        const specialties = await prisma.specialty.findMany({
            where: { isActive: 1 },
            orderBy: { orderIndex: 'asc' },
        });

        return successResponse(specialties);
    } catch (error) {
        return handleApiError(error);
    }
}

export async function POST(request: NextRequest) {
    try {
        requireAdmin(request);
        const body = await request.json();

        const specialty = await prisma.specialty.create({
            data: {
                labelKey: body.label_key,
                imageUrl: body.image_url || null,
                panelImageUrl: body.panel_image_url || null,
                orderIndex: body.order_index || 0,
                isActive: body.is_active ?? 1,
            },
        });

        return successResponse(specialty, 201);
    } catch (error) {
        return handleApiError(error);
    }
}
