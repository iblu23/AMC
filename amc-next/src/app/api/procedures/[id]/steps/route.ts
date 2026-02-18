import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth';
import { successResponse, errorResponse, handleApiError } from '@/lib/api-helpers';

export async function GET(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    try {
        const { id } = await params;
        const steps = await prisma.procedureStep.findMany({
            where: { procedureId: parseInt(id) },
            include: { image: { select: { url: true, filename: true, altText: true } } },
            orderBy: { orderIndex: 'asc' },
        });

        const data = steps.map((s) => ({
            ...s,
            image_url: s.image?.url || null,
            image_filename: s.image?.filename || null,
            image_alt: s.image?.altText || null,
        }));

        return successResponse(data);
    } catch (error) {
        return handleApiError(error);
    }
}

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    try {
        requireAdmin(request);
        const { id } = await params;
        const body = await request.json();

        const procedure = await prisma.procedure.findUnique({ where: { id: parseInt(id) } });
        if (!procedure) return errorResponse('Procedure not found', 404);

        const maxOrder = await prisma.procedureStep.aggregate({
            where: { procedureId: parseInt(id) },
            _max: { orderIndex: true },
        });
        const orderIndex = body.order_index ?? (maxOrder._max.orderIndex ?? -1) + 1;

        const step = await prisma.procedureStep.create({
            data: {
                procedureId: parseInt(id),
                orderIndex,
                title: body.title || null,
                instructions: body.instructions || null,
                imageId: body.image_id ? parseInt(body.image_id) : null,
            },
        });

        return successResponse(step, 201);
    } catch (error) {
        return handleApiError(error);
    }
}
