import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth';
import { successResponse, errorResponse, handleApiError } from '@/lib/api-helpers';
import { applyTranslationsToRows } from '@/lib/translations';

export async function GET(request: NextRequest) {
    try {
        const { searchParams } = request.nextUrl;
        const activeOnly = searchParams.get('active_only') !== 'false';
        const lang = searchParams.get('lang');

        const staff = await prisma.staff.findMany({
            where: activeOnly ? { isActive: 1 } : undefined,
            orderBy: [{ orderIndex: 'asc' }, { name: 'asc' }],
        });

        const translated = await applyTranslationsToRows(
            staff as unknown as Record<string, unknown>[],
            'staff',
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
        const { name, title, specialization, bio, email, phone, order_index } = body;

        if (!name || !title) {
            return errorResponse('Name and title are required', 400);
        }

        const staff = await prisma.staff.create({
            data: {
                name,
                title,
                specialization: specialization || null,
                bio: bio || null,
                email: email || null,
                phone: phone || null,
                orderIndex: order_index || 0,
            },
        });

        return successResponse(staff, 201);
    } catch (error) {
        return handleApiError(error);
    }
}
