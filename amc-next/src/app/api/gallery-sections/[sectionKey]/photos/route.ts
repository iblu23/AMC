import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth';
import { successResponse, errorResponse, handleApiError } from '@/lib/api-helpers';
import { r2Upload, r2Delete, r2KeyFromUrl, generateR2Key } from '@/lib/r2';

const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/avif'];
const MAX_SIZE = 10 * 1024 * 1024;

export async function GET(
    _request: NextRequest,
    { params }: { params: Promise<{ sectionKey: string }> }
) {
    try {
        const { sectionKey } = await params;
        const photos = await prisma.gallerySectionPhoto.findMany({
            where: { sectionKey },
            orderBy: { orderIndex: 'asc' },
        });
        return successResponse(photos);
    } catch (error) {
        return handleApiError(error);
    }
}

export async function POST(
    request: NextRequest,
    { params }: { params: Promise<{ sectionKey: string }> }
) {
    try {
        requireAdmin(request);
        const { sectionKey } = await params;

        const section = await prisma.gallerySection.findUnique({ where: { sectionKey } });
        if (!section) return errorResponse('Gallery section not found', 404);

        const formData = await request.formData();
        const file = formData.get('file') as File | null;
        const altText = (formData.get('altText') as string) || '';

        if (!file) return errorResponse('No file provided', 400);
        if (!ALLOWED_TYPES.includes(file.type)) {
            return errorResponse(`Invalid file type. Allowed: ${ALLOWED_TYPES.join(', ')}`, 400);
        }
        if (file.size > MAX_SIZE) return errorResponse('File too large (max 10MB)', 400);

        const lastPhoto = await prisma.gallerySectionPhoto.findFirst({
            where: { sectionKey },
            orderBy: { orderIndex: 'desc' },
        });
        const orderIndex = (lastPhoto?.orderIndex ?? -1) + 1;

        const key = generateR2Key(`gallery/${sectionKey}`, file.name);
        const result = await r2Upload(key, file, file.type);

        const photo = await prisma.gallerySectionPhoto.create({
            data: {
                sectionKey,
                filename: key.split('/').pop()!,
                originalName: file.name,
                url: result.url,
                altText: altText || null,
                orderIndex,
                size: result.size,
                mimeType: file.type,
            },
        });

        return successResponse(photo, 201);
    } catch (error) {
        return handleApiError(error);
    }
}

export async function DELETE(
    request: NextRequest,
    { params }: { params: Promise<{ sectionKey: string }> }
) {
    try {
        requireAdmin(request);
        const { sectionKey } = await params;
        const { searchParams } = request.nextUrl;
        const photoId = searchParams.get('id');
        if (!photoId) return errorResponse('Photo id required', 400);

        const photo = await prisma.gallerySectionPhoto.findUnique({
            where: { id: parseInt(photoId) },
        });
        if (!photo || photo.sectionKey !== sectionKey) {
            return errorResponse('Photo not found', 404);
        }

        const oldKey = r2KeyFromUrl(photo.url);
        if (oldKey) await r2Delete(oldKey).catch(() => null);

        await prisma.gallerySectionPhoto.delete({ where: { id: photo.id } });
        return successResponse({ message: 'Photo deleted' });
    } catch (error) {
        return handleApiError(error);
    }
}
