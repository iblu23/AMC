import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth';
import { successResponse, handleApiError } from '@/lib/api-helpers';

export async function GET(request: NextRequest) {
    try {
        requireAdmin(request);
        const row = await prisma.siteSetting.findUnique({
            where: { settingKey: 'chatbot_config' },
        });
        const config = row ? JSON.parse(row.settingValue) : { enabled: false };
        return successResponse(config);
    } catch (error) {
        return handleApiError(error);
    }
}

export async function PUT(request: NextRequest) {
    try {
        const user = requireAdmin(request);
        const body = await request.json();
        await prisma.siteSetting.upsert({
            where: { settingKey: 'chatbot_config' },
            update: {
                settingValue: JSON.stringify(body),
                updatedBy: user.id,
                updatedAt: new Date(),
            },
            create: {
                settingKey: 'chatbot_config',
                settingValue: JSON.stringify(body),
                updatedBy: user.id,
            },
        });
        return successResponse({ message: 'Config updated' });
    } catch (error) {
        return handleApiError(error);
    }
}
