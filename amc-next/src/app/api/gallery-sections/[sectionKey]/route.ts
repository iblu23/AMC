import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth';
import { successResponse, errorResponse, handleApiError } from '@/lib/api-helpers';

export async function GET(
    _request: NextRequest,
    { params }: { params: Promise<{ sectionKey: string }> }
) {
    try {
        const { sectionKey } = await params;

        const section = await prisma.gallerySection.findUnique({
            where: { sectionKey },
            include: {
                photos: {
                    orderBy: [{ orderIndex: 'asc' }, { createdAt: 'desc' }],
                },
            },
        });

        if (!section) return errorResponse('Section not found', 404);
        return successResponse(section);
    } catch (error) {
        return handleApiError(error);
    }
}

export async function PUT(
    request: NextRequest,
    { params }: { params: Promise<{ sectionKey: string }> }
) {
    try {
        requireAdmin(request);
        const { sectionKey } = await params;
        const body = await request.json();
        const { title, description, is_active } = body;

        const existing = await prisma.gallerySection.findUnique({
            where: { sectionKey },
        });
        if (!existing) return errorResponse('Section not found', 404);

        const updated = await prisma.gallerySection.update({
            where: { sectionKey },
            data: {
                ...(title !== undefined ? { title } : {}),
                ...(description !== undefined ? { description } : {}),
                ...(is_active !== undefined ? { isActive: is_active ? 1 : 0 } : {}),
            },
        });

        return successResponse(updated);
    } catch (error) {
        return handleApiError(error);
    }
}
