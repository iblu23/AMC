import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth';
import { successResponse, errorResponse, handleApiError } from '@/lib/api-helpers';

export async function GET(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    try {
        const { id } = await params;
        const preset = await prisma.themePreset.findUnique({ where: { id: parseInt(id) } });
        if (!preset) return errorResponse('Preset not found', 404);
        return successResponse(preset);
    } catch (error) {
        return handleApiError(error);
    }
}

export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    try {
        requireAdmin(request);
        const { id } = await params;
        const body = await request.json();

        const existing = await prisma.themePreset.findUnique({ where: { id: parseInt(id) } });
        if (!existing) return errorResponse('Preset not found', 404);

        const updated = await prisma.themePreset.update({
            where: { id: parseInt(id) },
            data: {
                name: body.name ?? existing.name,
                description:
                    body.description !== undefined ? body.description : existing.description,
                configJson: body.config_json
                    ? typeof body.config_json === 'string'
                        ? body.config_json
                        : JSON.stringify(body.config_json)
                    : existing.configJson,
                updatedAt: new Date(),
            },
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

        const existing = await prisma.themePreset.findUnique({ where: { id: parseInt(id) } });
        if (!existing) return errorResponse('Preset not found', 404);
        if (existing.isBuiltin === 1) return errorResponse('Cannot delete built-in presets', 403);

        await prisma.themePreset.delete({ where: { id: parseInt(id) } });
        return successResponse({ message: 'Preset deleted' });
    } catch (error) {
        return handleApiError(error);
    }
}
