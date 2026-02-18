import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth';
import { successResponse, errorResponse, handleApiError } from '@/lib/api-helpers';

export async function GET() {
    try {
        const setting = await prisma.siteSetting.findUnique({
            where: { settingKey: 'active_theme_preset' },
        });
        if (!setting) return successResponse(null);

        const presetId = parseInt(setting.settingValue);
        if (isNaN(presetId)) return successResponse({ preset_id: setting.settingValue });

        const preset = await prisma.themePreset.findUnique({ where: { id: presetId } });
        return successResponse(preset);
    } catch (error) {
        return handleApiError(error);
    }
}

export async function PUT(request: NextRequest) {
    try {
        const user = requireAdmin(request);
        const { preset_id } = await request.json();

        if (!preset_id) return errorResponse('preset_id is required', 400);

        const preset = await prisma.themePreset.findUnique({
            where: { id: parseInt(preset_id) },
        });
        if (!preset) return errorResponse('Preset not found', 404);

        await prisma.siteSetting.upsert({
            where: { settingKey: 'active_theme_preset' },
            update: {
                settingValue: String(preset_id),
                updatedBy: user.id,
                updatedAt: new Date(),
            },
            create: {
                settingKey: 'active_theme_preset',
                settingValue: String(preset_id),
                updatedBy: user.id,
            },
        });

        return successResponse(preset);
    } catch (error) {
        return handleApiError(error);
    }
}
