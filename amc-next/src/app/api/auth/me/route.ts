import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAuth } from '@/lib/auth';
import { successResponse, errorResponse, handleApiError } from '@/lib/api-helpers';

export async function GET(request: NextRequest) {
    try {
        const authUser = requireAuth(request);

        const user = await prisma.adminUser.findUnique({
            where: { id: authUser.id },
            select: { id: true, email: true, name: true, role: true, lastLogin: true },
        });

        if (!user) return errorResponse('User not found', 404);

        return successResponse(user);
    } catch (error) {
        return handleApiError(error);
    }
}
