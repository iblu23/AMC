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
        const subcategory = searchParams.get('subcategory');
        const search = searchParams.get('search');
        const lang = searchParams.get('lang');

        const where: Record<string, unknown> = {};
        if (activeOnly) where.isActive = 1;
        if (category) where.category = category;
        if (subcategory) where.subcategory = subcategory;
        if (search) {
            where.OR = [
                { name: { contains: search, mode: 'insensitive' } },
                { description: { contains: search, mode: 'insensitive' } },
            ];
        }

        const procedures = await prisma.procedure.findMany({
            where,
            include: {
                staffProcedures: { select: { staffId: true } },
            },
            orderBy: [{ category: 'asc' }, { name: 'asc' }],
        });

        const result = procedures.map((p) => ({
            ...p,
            assigned_staff_ids: p.staffProcedures.map((sp) => sp.staffId).join(','),
            staffProcedures: undefined,
        }));

        const translated = await applyTranslationsToRows(
            result as unknown as Record<string, unknown>[],
            'procedures',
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
        const {
            name,
            category,
            subcategory,
            description,
            requirements,
            price,
            price_text,
            duration_minutes,
            staff_ids,
            service_id,
            is_featured,
        } = body;

        if (!name) return errorResponse('Name is required', 400);

        let slug = generateSlug(name);
        const existing = await prisma.procedure.findUnique({ where: { slug } });
        if (existing) slug = `${slug}-${Date.now()}`;

        const procedure = await prisma.procedure.create({
            data: {
                name,
                slug,
                category: category || null,
                subcategory: subcategory || null,
                description: description || null,
                requirements: requirements || null,
                price: parseFloat(price) || 0,
                priceText: price_text || null,
                durationMinutes: parseInt(duration_minutes) || 60,
                staffIds: staff_ids || null,
                serviceId: service_id ? parseInt(service_id) : null,
                isFeatured: is_featured ? 1 : 0,
            },
        });

        return successResponse(procedure, 201);
    } catch (error) {
        return handleApiError(error);
    }
}
