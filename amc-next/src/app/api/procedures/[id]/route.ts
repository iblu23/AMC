import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth';
import { successResponse, errorResponse, handleApiError, generateSlug } from '@/lib/api-helpers';
import { applyTranslationsToRow } from '@/lib/translations';

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    try {
        const { id } = await params;
        const lang = request.nextUrl.searchParams.get('lang');

        const procedure = await prisma.procedure.findFirst({
            where: {
                OR: [{ id: isNaN(parseInt(id)) ? undefined : parseInt(id) }, { slug: id }],
            },
            include: {
                service: { select: { name: true } },
                staffProcedures: { select: { staffId: true } },
                procedureSteps: {
                    include: { image: { select: { url: true, altText: true } } },
                    orderBy: { orderIndex: 'asc' },
                },
            },
        });

        if (!procedure) return errorResponse('Procedure not found', 404);

        const result = {
            ...procedure,
            service_name: procedure.service?.name || null,
            assigned_staff_ids: procedure.staffProcedures.map((sp) => sp.staffId).join(','),
            steps: procedure.procedureSteps.map((s) => ({
                ...s,
                image_url: s.image?.url || null,
                image_alt: s.image?.altText || null,
            })),
        };

        const translated = await applyTranslationsToRow(
            result as unknown as Record<string, unknown>,
            'procedures',
            lang
        );

        return successResponse(translated);
    } catch (error) {
        return handleApiError(error);
    }
}

export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    try {
        requireAdmin(request);
        const { id } = await params;
        const body = await request.json();

        const existing = await prisma.procedure.findUnique({ where: { id: parseInt(id) } });
        if (!existing) return errorResponse('Procedure not found', 404);

        const data: Record<string, unknown> = { updatedAt: new Date() };
        if (body.name !== undefined) {
            data.name = body.name;
            if (body.name !== existing.name) {
                let slug = generateSlug(body.name);
                const dup = await prisma.procedure.findFirst({
                    where: { slug, id: { not: parseInt(id) } },
                });
                if (dup) slug = `${slug}-${Date.now()}`;
                data.slug = slug;
            }
        }
        if (body.category !== undefined) data.category = body.category || null;
        if (body.subcategory !== undefined) data.subcategory = body.subcategory || null;
        if (body.description !== undefined) data.description = body.description || null;
        if (body.requirements !== undefined) data.requirements = body.requirements || null;
        if (body.price !== undefined) data.price = parseFloat(body.price) || 0;
        if (body.price_text !== undefined) data.priceText = body.price_text || null;
        if (body.duration_minutes !== undefined)
            data.durationMinutes = parseInt(body.duration_minutes) || 60;
        if (body.staff_ids !== undefined) data.staffIds = body.staff_ids || null;
        if (body.service_id !== undefined)
            data.serviceId = body.service_id ? parseInt(body.service_id) : null;
        if (body.is_active !== undefined) data.isActive = body.is_active ? 1 : 0;
        if (body.is_featured !== undefined) data.isFeatured = body.is_featured ? 1 : 0;
        if (body.image_url !== undefined) data.imageUrl = body.image_url || null;

        const updated = await prisma.procedure.update({
            where: { id: parseInt(id) },
            data,
        });

        return successResponse(updated);
    } catch (error) {
        return handleApiError(error);
    }
}

export async function DELETE(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        requireAdmin(request);
        const { id } = await params;

        const existing = await prisma.procedure.findUnique({ where: { id: parseInt(id) } });
        if (!existing) return errorResponse('Procedure not found', 404);

        await prisma.procedure.delete({ where: { id: parseInt(id) } });
        return successResponse({ message: 'Procedure deleted' });
    } catch (error) {
        return handleApiError(error);
    }
}
