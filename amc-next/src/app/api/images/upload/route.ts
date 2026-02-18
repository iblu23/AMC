import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth';
import { successResponse, errorResponse, handleApiError } from '@/lib/api-helpers';
import { r2Upload, generateR2Key } from '@/lib/r2';

const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/gif'];
const MAX_SIZE = 10 * 1024 * 1024; // 10MB

export async function POST(request: NextRequest) {
    try {
        requireAdmin(request);

        const formData = await request.formData();
        const file = formData.get('file') as File | null;
        const category = (formData.get('category') as string) || 'general';
        const altText = (formData.get('altText') as string) || '';

        if (!file) return errorResponse('No file provided', 400);
        if (!ALLOWED_TYPES.includes(file.type)) {
            return errorResponse(`Invalid file type. Allowed: ${ALLOWED_TYPES.join(', ')}`, 400);
        }
        if (file.size > MAX_SIZE) return errorResponse('File too large (max 10MB)', 400);

        const key = generateR2Key(`images/${category}`, file.name);
        const result = await r2Upload(key, file, file.type);

        const image = await prisma.image.create({
            data: {
                filename: key.split('/').pop()!,
                originalName: file.name,
                url: result.url,
                altText: altText || null,
                category,
                size: result.size,
                mimeType: file.type,
            },
        });

        return successResponse(image, 201);
    } catch (error) {
        return handleApiError(error);
    }
}
