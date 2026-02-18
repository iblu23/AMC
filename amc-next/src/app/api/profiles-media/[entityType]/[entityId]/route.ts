import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { successResponse, handleApiError } from '@/lib/api-helpers';

export async function GET(
    _request: NextRequest,
    { params }: { params: Promise<{ entityType: string; entityId: string }> }
) {
    try {
        const { entityType, entityId } = await params;
        const media = await prisma.profilesMedia.findMany({
            where: { entityType, entityId: parseInt(entityId) },
            orderBy: [{ mediaType: 'asc' }, { orderIndex: 'asc' }],
        });

        const profile = media.find((m) => m.mediaType === 'profile') || null;
        const descPhotos = media.filter((m) => m.mediaType === 'desc');

        return successResponse({ profile, descPhotos });
    } catch (error) {
        return handleApiError(error);
    }
}
