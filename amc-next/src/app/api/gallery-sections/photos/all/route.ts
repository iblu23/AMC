import { prisma } from '@/lib/prisma';
import { successResponse, handleApiError } from '@/lib/api-helpers';

export async function GET() {
    try {
        const photos = await prisma.gallerySectionPhoto.findMany({
            where: {
                section: { isActive: 1 },
            },
            orderBy: [{ orderIndex: 'asc' }, { createdAt: 'desc' }],
        });

        return successResponse(photos);
    } catch (error) {
        return handleApiError(error);
    }
}
