import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth';
import { successResponse, errorResponse, handleApiError } from '@/lib/api-helpers';
import { r2Delete, r2KeyFromUrl, isR2Configured } from '@/lib/r2';

interface RouteParams {
    params: Promise<{ sectionKey: string; photoId: string }>;
}

export async function PUT(request: NextRequest, { params }: RouteParams) {
    try {
        requireAdmin(request);
        const { sectionKey, photoId } = await params;
        const body = await request.json();
        const { alt_text, altText, order_index, orderIndex } = body;

        const photo = await prisma.gallerySectionPhoto.findUnique({
            where: { id: parseInt(photoId) },
        });
        if (!photo || photo.sectionKey !== sectionKey) {
            return errorResponse('Photo not found', 404);
        }

        const updated = await prisma.gallerySectionPhoto.update({
            where: { id: photo.id },
            data: {
                ...(alt_text !== undefined || altText !== undefined
                    ? { altText: alt_text ?? altText }
                    : {}),
                ...(order_index !== undefined || orderIndex !== undefined
                    ? { orderIndex: order_index ?? orderIndex }
                    : {}),
            },
        });

        return successResponse(updated);
    } catch (error) {
        return handleApiError(error);
    }
}

export async function DELETE(request: NextRequest, { params }: RouteParams) {
    try {
        requireAdmin(request);
        const { sectionKey, photoId } = await params;

        const photo = await prisma.gallerySectionPhoto.findUnique({
            where: { id: parseInt(photoId) },
        });
        if (!photo || photo.sectionKey !== sectionKey) {
            return errorResponse('Photo not found', 404);
        }

        if (isR2Configured()) {
            const oldKey = r2KeyFromUrl(photo.url);
            if (oldKey) await r2Delete(oldKey).catch(() => null);
        }

        await prisma.gallerySectionPhoto.delete({ where: { id: photo.id } });
        return successResponse({ message: 'Photo deleted successfully' });
    } catch (error) {
        return handleApiError(error);
    }
}
