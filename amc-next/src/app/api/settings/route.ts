import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth';
import { successResponse, errorResponse, handleApiError } from '@/lib/api-helpers';

export async function GET(request: NextRequest) {
    try {
        const { searchParams } = request.nextUrl;
        const key = searchParams.get('key');

        if (key) {
            const setting = await prisma.siteSetting.findUnique({
                where: { settingKey: key },
            });
            if (!setting) return errorResponse('Setting not found', 404);
            return successResponse(setting);
        }

        const settings = await prisma.siteSetting.findMany();
        return successResponse(settings);
    } catch (error) {
        return handleApiError(error);
    }
}

export async function PUT(request: NextRequest) {
    try {
        const user = requireAdmin(request);
        const { key, value } = await request.json();

        if (!key || value === undefined) {
            return errorResponse('Key and value are required', 400);
        }

        const setting = await prisma.siteSetting.upsert({
            where: { settingKey: key },
            update: {
                settingValue: typeof value === 'string' ? value : JSON.stringify(value),
                updatedBy: user.id,
                updatedAt: new Date(),
            },
            create: {
                settingKey: key,
                settingValue: typeof value === 'string' ? value : JSON.stringify(value),
                updatedBy: user.id,
            },
        });

        return successResponse(setting);
    } catch (error) {
        return handleApiError(error);
    }
}
