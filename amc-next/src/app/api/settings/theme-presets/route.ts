import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth';
import { successResponse, errorResponse, handleApiError } from '@/lib/api-helpers';

export async function GET() {
    try {
        const presets = await prisma.themePreset.findMany({
            orderBy: [{ isBuiltin: 'desc' }, { orderIndex: 'asc' }],
        });
        return successResponse(presets);
    } catch (error) {
        return handleApiError(error);
    }
}

export async function POST(request: NextRequest) {
    try {
        requireAdmin(request);
        const body = await request.json();
        const { name, description, config_json } = body;

        if (!name || !config_json) {
            return errorResponse('name and config_json are required', 400);
        }

        const preset = await prisma.themePreset.create({
            data: {
                presetId: `custom-${Date.now()}`,
                name,
                description: description || null,
                configJson:
                    typeof config_json === 'string' ? config_json : JSON.stringify(config_json),
                isBuiltin: 0,
                orderIndex: 100,
            },
        });

        return successResponse(preset, 201);
    } catch (error) {
        return handleApiError(error);
    }
}
