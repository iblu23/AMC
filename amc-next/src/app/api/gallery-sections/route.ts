import { prisma } from '@/lib/prisma';
import { successResponse, handleApiError } from '@/lib/api-helpers';

export async function GET() {
    try {
        const sections = await prisma.gallerySection.findMany({
            where: { isActive: 1 },
            include: {
                photos: {
                    orderBy: { orderIndex: 'asc' },
                },
            },
            orderBy: { orderIndex: 'asc' },
        });

        return successResponse(sections);
    } catch (error) {
        return handleApiError(error);
    }
}
