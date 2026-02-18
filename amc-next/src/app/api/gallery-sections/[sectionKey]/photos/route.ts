import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth';
import { successResponse, errorResponse, handleApiError } from '@/lib/api-helpers';
import { r2Upload, r2Delete, r2KeyFromUrl, generateR2Key, isR2Configured } from '@/lib/r2';

const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/gif'];
const MAX_SIZE = 10 * 1024 * 1024;

export async function GET(
    _request: NextRequest,
    { params }: { params: Promise<{ sectionKey: string }> }
) {
    try {
        const { sectionKey } = await params;
        const photos = await prisma.gallerySectionPhoto.findMany({
            where: { sectionKey },
            orderBy: [{ orderIndex: 'asc' }, { createdAt: 'desc' }],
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

        if (!isR2Configured()) {
            return errorResponse(
                'R2 storage not configured. Set R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET in environment.',
                503
            );
        }

        const formData = await request.formData();
        const altText =
            (formData.get('alt_text') as string) || (formData.get('altText') as string) || '';

        // Accept files from both 'images' (legacy frontend) and 'file' (single) field names
        const files: File[] = [];
        const imagesEntries = formData.getAll('images');
        for (const entry of imagesEntries) {
            if (entry instanceof File) files.push(entry);
        }
        // Also check 'file' field for single-file uploads
        const singleFile = formData.get('file');
        if (singleFile instanceof File) files.push(singleFile);

        if (files.length === 0) return errorResponse('No image files provided', 400);

        // Validate all files before uploading
        for (const file of files) {
            if (!ALLOWED_TYPES.includes(file.type)) {
                return errorResponse(
                    `Invalid file type: ${file.type}. Allowed: ${ALLOWED_TYPES.join(', ')}`,
                    400
                );
            }
            if (file.size > MAX_SIZE) {
                return errorResponse(`File too large: ${file.name} (max 10MB)`, 400);
            }
        }

        const lastPhoto = await prisma.gallerySectionPhoto.findFirst({
            where: { sectionKey },
            orderBy: { orderIndex: 'desc' },
        });
        let orderIndex = (lastPhoto?.orderIndex ?? -1) + 1;

        const uploadedPhotos = [];

        for (const file of files) {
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

            uploadedPhotos.push(photo);
            orderIndex++;
        }

        return successResponse(uploadedPhotos, 201);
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

        // Support both ?id= query param and reading from request body
        const { searchParams } = request.nextUrl;
        const photoId = searchParams.get('id');
        if (!photoId) return errorResponse('Photo id required (?id=N)', 400);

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
        return successResponse({ message: 'Photo deleted' });
    } catch (error) {
        return handleApiError(error);
    }
}
