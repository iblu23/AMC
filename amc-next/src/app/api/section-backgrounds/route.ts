import { prisma } from '@/lib/prisma';
import { successResponse, handleApiError } from '@/lib/api-helpers';

export async function GET() {
    try {
        const backgrounds = await prisma.sectionBackground.findMany({
            orderBy: { pageKey: 'asc' },
        });
        return successResponse(backgrounds);
    } catch (error) {
        return handleApiError(error);
    }
}
