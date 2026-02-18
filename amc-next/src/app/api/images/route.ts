import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { paginatedResponse, handleApiError } from '@/lib/api-helpers';

export async function GET(request: NextRequest) {
    try {
        const { searchParams } = request.nextUrl;
        const page = parseInt(searchParams.get('page') || '1');
        const limit = parseInt(searchParams.get('limit') || '20');
        const category = searchParams.get('category');
        const offset = (page - 1) * limit;

        const where = category ? { category } : {};

        const [total, images] = await Promise.all([
            prisma.image.count({ where }),
            prisma.image.findMany({
                where,
                orderBy: { createdAt: 'desc' },
                skip: offset,
                take: limit,
            }),
        ]);

        return paginatedResponse(images, { page, limit, total });
    } catch (error) {
        return handleApiError(error);
    }
}
