import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth';
import { successResponse, errorResponse, handleApiError, generateSlug } from '@/lib/api-helpers';
import { applyTranslationsToRows } from '@/lib/translations';

export async function GET(request: NextRequest) {
    try {
        const { searchParams } = request.nextUrl;
        const activeOnly = searchParams.get('active_only') !== 'false';
        const category = searchParams.get('category');
        const lang = searchParams.get('lang');

        const where: Record<string, unknown> = {};
        if (activeOnly) where.isActive = 1;
        if (category) where.category = category;

        const services = await prisma.service.findMany({
            where,
            orderBy: [{ category: 'asc' }, { name: 'asc' }],
        });

        const translated = await applyTranslationsToRows(
            services as unknown as Record<string, unknown>[],
            'services',
            lang
        );

        return successResponse(translated);
    } catch (error) {
        return handleApiError(error);
    }
}

export async function POST(request: NextRequest) {
    try {
        requireAdmin(request);
        const body = await request.json();
        const { name, description, duration_minutes, price, category } = body;

        if (!name || price === undefined) {
            return errorResponse('Name and price are required', 400);
        }

        let slug = generateSlug(name);
        const existing = await prisma.service.findUnique({ where: { slug } });
        if (existing) slug = `${slug}-${Date.now()}`;

        const service = await prisma.service.create({
            data: {
                name,
                slug,
                description: description || null,
                durationMinutes: parseInt(duration_minutes) || 60,
                price: parseFloat(price),
                category: category || null,
            },
        });

        return successResponse(service, 201);
    } catch (error) {
        return handleApiError(error);
    }
}
