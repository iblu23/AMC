import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth';
import { successResponse, errorResponse, handleApiError } from '@/lib/api-helpers';
import { r2Upload, r2Delete, r2KeyFromUrl, generateR2Key } from '@/lib/r2';

const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/avif'];
const MAX_SIZE = 10 * 1024 * 1024;

export async function GET(
    _request: NextRequest,
    { params }: { params: Promise<{ pageKey: string }> }
) {
    try {
        const { pageKey } = await params;
        const bg = await prisma.sectionBackground.findUnique({ where: { pageKey } });
        return successResponse(bg);
    } catch (error) {
        return handleApiError(error);
    }
}

export async function POST(
    request: NextRequest,
    { params }: { params: Promise<{ pageKey: string }> }
) {
    try {
        requireAdmin(request);
        const { pageKey } = await params;

        const formData = await request.formData();
        const file = formData.get('file') as File | null;
        if (!file) return errorResponse('No file provided', 400);
        if (!ALLOWED_TYPES.includes(file.type)) {
            return errorResponse(`Invalid file type. Allowed: ${ALLOWED_TYPES.join(', ')}`, 400);
        }
        if (file.size > MAX_SIZE) return errorResponse('File too large (max 10MB)', 400);

        const existing = await prisma.sectionBackground.findUnique({ where: { pageKey } });
        if (existing) {
            const oldKey = r2KeyFromUrl(existing.url);
            if (oldKey) await r2Delete(oldKey).catch(() => null);
        }

        const key = generateR2Key(`section-backgrounds`, file.name);
        const result = await r2Upload(key, file, file.type);

        const bg = await prisma.sectionBackground.upsert({
            where: { pageKey },
            create: {
                pageKey,
                filename: key.split('/').pop()!,
                originalName: file.name,
                url: result.url,
                size: result.size,
                mimeType: file.type,
            },
            update: {
                filename: key.split('/').pop()!,
                originalName: file.name,
                url: result.url,
                size: result.size,
                mimeType: file.type,
            },
        });

        return successResponse(bg, 201);
    } catch (error) {
        return handleApiError(error);
    }
}

export async function DELETE(
    request: NextRequest,
    { params }: { params: Promise<{ pageKey: string }> }
) {
    try {
        requireAdmin(request);
        const { pageKey } = await params;
        const bg = await prisma.sectionBackground.findUnique({ where: { pageKey } });
        if (!bg) return errorResponse('Background not found', 404);

        const oldKey = r2KeyFromUrl(bg.url);
        if (oldKey) await r2Delete(oldKey).catch(() => null);

        await prisma.sectionBackground.delete({ where: { pageKey } });
        return successResponse({ message: 'Background deleted' });
    } catch (error) {
        return handleApiError(error);
    }
}
