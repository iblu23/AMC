import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { generateToken, comparePassword } from '@/lib/auth';
import { successResponse, errorResponse, handleApiError } from '@/lib/api-helpers';

export async function POST(request: NextRequest) {
    try {
        const { email, password } = await request.json();

        if (!email || !password) {
            return errorResponse('Email and password are required', 400);
        }

        const user = await prisma.adminUser.findFirst({
            where: { email, isActive: 1 },
        });

        if (!user) return errorResponse('Invalid credentials', 401);

        const isValid = await comparePassword(password, user.passwordHash);
        if (!isValid) return errorResponse('Invalid credentials', 401);

        // Update last login (non-critical)
        try {
            await prisma.adminUser.update({
                where: { id: user.id },
                data: { lastLogin: new Date() },
            });
        } catch {
            // Non-critical
        }

        const token = generateToken({ ...user, role: user.role ?? 'admin' });

        return successResponse({
            token,
            user: {
                id: user.id,
                email: user.email,
                name: user.name,
                role: user.role,
            },
        });
    } catch (error) {
        return handleApiError(error);
    }
}
