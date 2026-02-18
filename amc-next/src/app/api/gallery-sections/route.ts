import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth';
import { successResponse, errorResponse, handleApiError } from '@/lib/api-helpers';

export async function GET() {
    try {
        const sections = await prisma.gallerySection.findMany({
            orderBy: { orderIndex: 'asc' },
            include: {
                _count: { select: { photos: true } },
            },
        });

        // Map to include photo_count for frontend compatibility
        const mapped = sections.map((s) => ({
            ...s,
            photo_count: s._count.photos,
            _count: undefined,
        }));

        return successResponse(mapped);
    } catch (error) {
        return handleApiError(error);
    }
}

export async function POST(request: NextRequest) {
    try {
        requireAdmin(request);
        const body = await request.json();
        const { section_key, title, description, order_index } = body;

        if (!section_key || !title) {
            return errorResponse('section_key and title are required', 400);
        }

        const existing = await prisma.gallerySection.findUnique({
            where: { sectionKey: section_key },
        });
        if (existing) {
            return errorResponse('Section already exists', 409);
        }

        const section = await prisma.gallerySection.create({
            data: {
                sectionKey: section_key,
                title,
                description: description || null,
                orderIndex: order_index ?? 0,
                isActive: 1,
            },
        });

        return successResponse(section, 201);
    } catch (error) {
        return handleApiError(error);
    }
}
