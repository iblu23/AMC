import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth';
import { successResponse, errorResponse, handleApiError } from '@/lib/api-helpers';
import { r2Upload, r2Delete, r2KeyFromUrl, generateR2Key } from '@/lib/r2';

const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/avif'];
const MAX_SIZE = 10 * 1024 * 1024;
const MAX_DESC_PHOTOS = 10;

export async function POST(
    request: NextRequest,
    { params }: { params: Promise<{ entityType: string; entityId: string }> }
) {
    try {
        requireAdmin(request);
        const { entityType, entityId } = await params;
        const entityIdInt = parseInt(entityId);

        const formData = await request.formData();
        const file = formData.get('file') as File | null;
        const mediaType = (formData.get('mediaType') as string) || 'profile';
        const altText = (formData.get('altText') as string) || '';

        if (!file) return errorResponse('No file provided', 400);
        if (!['profile', 'desc'].includes(mediaType)) {
            return errorResponse('mediaType must be "profile" or "desc"', 400);
        }
        if (!ALLOWED_TYPES.includes(file.type)) {
            return errorResponse(`Invalid file type. Allowed: ${ALLOWED_TYPES.join(', ')}`, 400);
        }
        if (file.size > MAX_SIZE) return errorResponse('File too large (max 10MB)', 400);

        if (mediaType === 'profile') {
            const existing = await prisma.profilesMedia.findFirst({
                where: { entityType, entityId: entityIdInt, mediaType: 'profile' },
            });
            if (existing) {
                const oldKey = r2KeyFromUrl(existing.url);
                if (oldKey) await r2Delete(oldKey).catch(() => null);
                await prisma.profilesMedia.delete({ where: { id: existing.id } });
            }
        } else {
            const count = await prisma.profilesMedia.count({
                where: { entityType, entityId: entityIdInt, mediaType: 'desc' },
            });
            if (count >= MAX_DESC_PHOTOS) {
                return errorResponse(`Maximum ${MAX_DESC_PHOTOS} description photos allowed`, 400);
            }
        }

        const lastPhoto = await prisma.profilesMedia.findFirst({
            where: { entityType, entityId: entityIdInt, mediaType },
            orderBy: { orderIndex: 'desc' },
        });
        const orderIndex = (lastPhoto?.orderIndex ?? -1) + 1;

        const key = generateR2Key(`profiles/${entityType}/${entityId}/${mediaType}`, file.name);
        const result = await r2Upload(key, file, file.type);

        const media = await prisma.profilesMedia.create({
            data: {
                entityType,
                entityId: entityIdInt,
                mediaType,
                url: result.url,
                altText: altText || null,
                orderIndex,
            },
        });

        return successResponse(media, 201);
    } catch (error) {
        return handleApiError(error);
    }
}

export async function DELETE(
    request: NextRequest,
    { params }: { params: Promise<{ entityType: string; entityId: string }> }
) {
    try {
        requireAdmin(request);
        const { entityType, entityId } = await params;
        const { searchParams } = request.nextUrl;
        const mediaId = searchParams.get('id');
        if (!mediaId) return errorResponse('Media id required', 400);

        const media = await prisma.profilesMedia.findUnique({
            where: { id: parseInt(mediaId) },
        });
        if (!media || media.entityType !== entityType || media.entityId !== parseInt(entityId)) {
            return errorResponse('Media not found', 404);
        }

        const oldKey = r2KeyFromUrl(media.url);
        if (oldKey) await r2Delete(oldKey).catch(() => null);

        await prisma.profilesMedia.delete({ where: { id: media.id } });
        return successResponse({ message: 'Media deleted' });
    } catch (error) {
        return handleApiError(error);
    }
}
