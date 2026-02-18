import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth';
import { successResponse, errorResponse, handleApiError } from '@/lib/api-helpers';

export async function PATCH(
    request: NextRequest,
    { params }: { params: Promise<{ sectionKey: string }> }
) {
    try {
        requireAdmin(request);
        const { sectionKey } = await params;
        const body = await request.json();
        const photoIds: number[] = body.photo_ids;

        if (!Array.isArray(photoIds)) {
            return errorResponse('photo_ids must be an array', 400);
        }

        // Update order_index for each photo in a transaction
        await prisma.$transaction(
            photoIds.map((id, index) =>
                prisma.gallerySectionPhoto.updateMany({
                    where: { id, sectionKey },
                    data: { orderIndex: index },
                })
            )
        );

        const photos = await prisma.gallerySectionPhoto.findMany({
            where: { sectionKey },
            orderBy: { orderIndex: 'asc' },
        });

        return successResponse(photos);
    } catch (error) {
        return handleApiError(error);
    }
}
