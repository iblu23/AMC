import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth';
import { successResponse, errorResponse, handleApiError } from '@/lib/api-helpers';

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

export async function DELETE(
    request: NextRequest,
    { params }: { params: Promise<{ pageKey: string }> }
) {
    try {
        requireAdmin(request);
        const { pageKey } = await params;
        const bg = await prisma.sectionBackground.findUnique({ where: { pageKey } });
        if (!bg) return errorResponse('Background not found', 404);

        await prisma.sectionBackground.delete({ where: { pageKey } });
        return successResponse({ message: 'Background deleted' });
    } catch (error) {
        return handleApiError(error);
    }
}
